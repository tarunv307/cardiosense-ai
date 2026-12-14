from __future__ import annotations

import hashlib
import hmac
from typing import Optional

from fastapi import Depends, Header, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from app.config import get_settings
from app.firebase.client import fb_auth, firebase_bridge
from app.models.schemas import AuthUserOut


def verify_firebase_token_string(token: str) -> AuthUserOut:
    settings = get_settings()

    if settings.allow_dev_auth_bypass and not settings.is_production and token.startswith("dev:"):
        uid = token.split(":", 1)[1].strip()
        if not uid:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid dev token")
        return AuthUserOut(uid=uid, email=f"{uid}@dev.cardiosense.local", name="Dev User", auth_mode="dev_bypass")

    if firebase_bridge.init_if_configured() and fb_auth is not None:
        try:
            decoded = fb_auth.verify_id_token(token)
            return AuthUserOut(
                uid=decoded["uid"],
                email=decoded.get("email"),
                name=decoded.get("name"),
                auth_mode="firebase_admin",
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Firebase token verification failed: {exc}",
            ) from exc

    if settings.firebase_project_id:
        try:
            decoded = google_id_token.verify_firebase_token(
                token,
                google_requests.Request(),
                audience=settings.firebase_project_id,
            )
            uid = decoded.get("user_id") or decoded.get("sub")
            if not uid:
                raise ValueError("Token missing subject")
            return AuthUserOut(
                uid=uid,
                email=decoded.get("email"),
                name=decoded.get("name"),
                auth_mode="google_jwks",
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Firebase JWT verification failed: {exc}",
            ) from exc

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication is not configured on backend (missing Firebase project configuration).",
    )


def get_current_user(authorization: Optional[str] = Header(default=None)) -> AuthUserOut:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or malformed Authorization Bearer token",
        )
    token = authorization.removeprefix("Bearer ").strip()
    return verify_firebase_token_string(token)


def compute_device_secret(device_id: str, owner_uid: str) -> str:
    secret = get_settings().device_hmac_secret.encode("utf-8")
    msg = f"{owner_uid}:{device_id}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def verify_device_credential(
    device_id: str,
    x_device_key: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
) -> tuple[str, str]:
    """Authenticate either a device credential (X-Device-Key + X-Device-Owner) or a user gateway token."""
    if authorization and authorization.startswith("Bearer "):
        user = get_current_user(authorization)
        device = firebase_bridge.memory.get_doc(user.uid, "devices", device_id)
        if not device:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Device is not registered to the authenticated user",
            )
        return user.uid, "user_gateway"

    if x_device_key and ":" in x_device_key:
        owner_uid, provided_sig = x_device_key.split(":", 1)
        expected = compute_device_secret(device_id, owner_uid)
        if hmac.compare_digest(provided_sig, expected):
            device = firebase_bridge.memory.get_doc(owner_uid, "devices", device_id)
            if device:
                return owner_uid, "device_hmac"

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Valid user Authorization or device X-Device-Key required",
    )
