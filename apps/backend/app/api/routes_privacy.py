from __future__ import annotations

from fastapi import APIRouter, Depends

from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import AuthUserOut, PrivacyConsentRequest, utc_now_iso

router = APIRouter(prefix="/privacy", tags=["privacy"])


@router.post("/consent")
def record_consent(payload: PrivacyConsentRequest, user: AuthUserOut = Depends(get_current_user)):
    record = {
        "user_id": user.uid,
        "accepted_dpdp_notice": payload.accepted_dpdp_notice,
        "share_location_on_sos": payload.share_location_on_sos,
        "allow_caretaker_alerts": payload.allow_caretaker_alerts,
        "recorded_at_utc": utc_now_iso(),
    }
    firebase_bridge.memory.set_doc(user.uid, "profile", "consent", record)
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "CONSENT_UPDATED", "at_utc": utc_now_iso()}
    )
    return record


@router.get("/export")
def export_my_data(user: AuthUserOut = Depends(get_current_user)):
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "DATA_EXPORTED", "at_utc": utc_now_iso()}
    )
    data = firebase_bridge.memory.export_user_data(user.uid)
    return {
        "exported_at_utc": utc_now_iso(),
        "uid": user.uid,
        "data": data,
    }


@router.delete("/delete")
def delete_my_data(user: AuthUserOut = Depends(get_current_user)):
    firebase_bridge.memory.delete_user_data(user.uid)
    return {
        "status": "deleted",
        "uid": user.uid,
        "deleted_at_utc": utc_now_iso(),
    }
