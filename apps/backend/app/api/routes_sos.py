from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import AuthUserOut, SosActionRequest, SosTriggerRequest
from app.notifications.sos_service import sos_service

router = APIRouter(prefix="/sos", tags=["sos"])


@router.post("/trigger")
async def trigger_sos(payload: SosTriggerRequest, user: AuthUserOut = Depends(get_current_user)):
    event = await sos_service.trigger_sos(
        uid=user.uid,
        trigger_type=payload.trigger_type,
        reason=payload.reason,
        device_id=payload.device_id,
        location_shared=payload.location_shared,
        latitude=payload.latitude,
        longitude=payload.longitude,
        countdown_seconds=payload.countdown_seconds,
    )
    return event


@router.post("/cancel")
def cancel_sos(payload: SosActionRequest, user: AuthUserOut = Depends(get_current_user)):
    event = sos_service.cancel_sos(user.uid, payload.event_id)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SOS event not found")
    return event


@router.post("/escalate")
async def escalate_sos(payload: SosActionRequest, user: AuthUserOut = Depends(get_current_user)):
    event = await sos_service.escalate_sos(user.uid, payload.event_id)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SOS event not found")
    return event


@router.get("/history")
def sos_history(user: AuthUserOut = Depends(get_current_user)):
    events = list(firebase_bridge.memory.get_collection(user.uid, "sos_events").values())
    events.sort(key=lambda e: e.get("triggered_at_utc", ""), reverse=True)
    return {"events": events}
