from __future__ import annotations

import secrets
import uuid
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import AuthUserOut, CaretakerCreateRequest, CaretakerVerifyRequest, utc_now_iso

router = APIRouter(prefix="/caretakers", tags=["caretakers"])


@router.get("")
def list_caretakers(user: AuthUserOut = Depends(get_current_user)):
    items = list(firebase_bridge.memory.get_collection(user.uid, "caretakers").values())
    sanitized = [{k: v for k, v in item.items() if k != "verification_code"} for item in items]
    return {"caretakers": sanitized}


@router.post("")
def invite_caretaker(payload: CaretakerCreateRequest, user: AuthUserOut = Depends(get_current_user)):
    ct_id = f"ct_{uuid.uuid4().hex[:10]}"
    code = f"{secrets.randbelow(900000) + 100000}"
    now = utc_now_iso()
    doc = {
        "id": ct_id,
        "user_id": user.uid,
        "name": payload.name,
        "phone": payload.phone,
        "email": payload.email,
        "relationship": payload.relationship,
        "fcm_token": payload.fcm_token,
        "verified": False,
        "revoked": False,
        "verification_code": code,
        "created_at_utc": now,
    }
    firebase_bridge.memory.set_doc(user.uid, "caretakers", ct_id, doc)
    firebase_bridge.sync_doc_best_effort(user.uid, "caretakers", ct_id, doc)
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "CARETAKER_INVITED", "caretaker_id": ct_id, "at_utc": now}
    )
    return {
        "caretaker": {k: v for k, v in doc.items() if k != "verification_code"},
        "verification_code_preview": code,
    }


@router.post("/verify")
def verify_caretaker(payload: CaretakerVerifyRequest, user: AuthUserOut = Depends(get_current_user)):
    doc = firebase_bridge.memory.get_doc(user.uid, "caretakers", payload.caretaker_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caretaker not found")
    if doc.get("revoked"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Caretaker access was revoked")
    if doc.get("verification_code") != payload.verification_code:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification code")

    doc["verified"] = True
    doc["verified_at_utc"] = utc_now_iso()
    firebase_bridge.memory.set_doc(user.uid, "caretakers", payload.caretaker_id, doc)
    firebase_bridge.sync_doc_best_effort(user.uid, "caretakers", payload.caretaker_id, doc)
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "CARETAKER_VERIFIED", "caretaker_id": payload.caretaker_id, "at_utc": utc_now_iso()}
    )
    return {"caretaker": {k: v for k, v in doc.items() if k != "verification_code"}}


@router.delete("/{caretaker_id}")
def revoke_caretaker(caretaker_id: str, user: AuthUserOut = Depends(get_current_user)):
    doc = firebase_bridge.memory.get_doc(user.uid, "caretakers", caretaker_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caretaker not found")
    doc["revoked"] = True
    doc["verified"] = False
    doc["revoked_at_utc"] = utc_now_iso()
    firebase_bridge.memory.set_doc(user.uid, "caretakers", caretaker_id, doc)
    firebase_bridge.sync_doc_best_effort(user.uid, "caretakers", caretaker_id, doc)
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "CARETAKER_REVOKED", "caretaker_id": caretaker_id, "at_utc": utc_now_iso()}
    )
    return {"status": "revoked", "caretaker_id": caretaker_id}
