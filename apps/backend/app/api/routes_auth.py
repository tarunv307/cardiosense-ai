from __future__ import annotations

from fastapi import APIRouter

from app.auth.dependencies import verify_firebase_token_string
from app.config import get_settings
from app.firebase.client import firebase_bridge
from app.models.schemas import AuthUserOut, AuthVerifyRequest, utc_now_iso

router = APIRouter(tags=["auth"])


@router.get("/")
def root_info():
    settings = get_settings()
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "ok",
        "health_endpoint": "/health",
        "docs_endpoint": "/docs",
    }


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "env": settings.app_env,
        "demo_mode": settings.demo_mode,
        "firestore_ready": firebase_bridge.firestore_ready,
        "timestamp_utc": utc_now_iso(),
    }


@router.post("/auth/verify", response_model=AuthUserOut)
def verify_auth(payload: AuthVerifyRequest):
    return verify_firebase_token_string(payload.id_token)
