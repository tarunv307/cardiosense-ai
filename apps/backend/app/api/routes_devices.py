from __future__ import annotations

import uuid
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.dependencies import compute_device_secret, get_current_user, verify_device_credential
from app.firebase.client import firebase_bridge
from app.models.schemas import (
    AuthUserOut,
    DeviceDataUploadRequest,
    DeviceHeartbeatRequest,
    DeviceRegisterRequest,
    EcgChunkUploadRequest,
    utc_now_iso,
)
from app.api.routes_recordings import ingest_chunk_for_recording

router = APIRouter(prefix="/devices", tags=["devices"])


@router.post("/register")
def register_device(payload: DeviceRegisterRequest, user: AuthUserOut = Depends(get_current_user)):
    now = utc_now_iso()
    existing = firebase_bridge.memory.get_doc(user.uid, "devices", payload.device_id)
    device_doc = {
        "device_id": payload.device_id,
        "user_id": user.uid,
        "name": payload.name,
        "hardware_revision": payload.hardware_revision,
        "firmware_version": payload.firmware_version,
        "ble_mac": payload.ble_mac,
        "registered_at_utc": existing["registered_at_utc"] if existing else now,
        "last_seen_utc": None if not existing else existing.get("last_seen_utc"),
        "battery_pct": None if not existing else existing.get("battery_pct"),
        "lead_off_active": False,
        "motion_state": "UNAVAILABLE",
        "source": "DEVICE_OFFLINE",
    }
    firebase_bridge.memory.set_doc(user.uid, "devices", payload.device_id, device_doc)
    firebase_bridge.sync_doc_best_effort(user.uid, "devices", payload.device_id, device_doc)
    firebase_bridge.memory.append_audit(
        user.uid, {"action": "DEVICE_REGISTERED", "device_id": payload.device_id, "at_utc": now}
    )

    device_key = f"{user.uid}:{compute_device_secret(payload.device_id, user.uid)}"
    return {"device": device_doc, "device_key": device_key}


@router.get("")
def list_devices(user: AuthUserOut = Depends(get_current_user)):
    devices = firebase_bridge.memory.get_collection(user.uid, "devices")
    return {"devices": list(devices.values())}


@router.post("/{device_id}/heartbeat")
def device_heartbeat(
    device_id: str,
    payload: DeviceHeartbeatRequest,
    auth_info: tuple[str, str] = Depends(verify_device_credential),
):
    uid, auth_mode = auth_info
    device = firebase_bridge.memory.get_doc(uid, "devices", device_id)
    if not device:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")

    now = utc_now_iso()
    if payload.firmware_version:
        device["firmware_version"] = payload.firmware_version
    device["battery_pct"] = payload.battery_pct
    device["rssi_dbm"] = payload.rssi_dbm
    device["lead_off_active"] = payload.lead_off_active
    device["motion_state"] = payload.motion_state.value
    device["source"] = payload.source
    device["last_seen_utc"] = now
    device["last_auth_mode"] = auth_mode

    firebase_bridge.memory.set_doc(uid, "devices", device_id, device)
    firebase_bridge.sync_doc_best_effort(uid, "devices", device_id, device)
    return {"status": "ok", "device": device}


@router.post("/{device_id}/data")
def upload_device_data(
    device_id: str,
    payload: DeviceDataUploadRequest,
    auth_info: tuple[str, str] = Depends(verify_device_credential),
):
    uid, _ = auth_info
    if payload.device_id != device_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="device_id mismatch")

    rec_id = payload.recording_id or f"rec_{device_id}_{payload.start_timestamp_utc[:10].replace('-', '')}"
    existing_rec = firebase_bridge.memory.get_doc(uid, "recordings", rec_id)
    if not existing_rec:
        rec_doc = {
            "id": rec_id,
            "user_id": uid,
            "device_id": device_id,
            "label": "Wi-Fi Fallback ECG Session" if "WIFI" in payload.source.upper() else "Live Chest ECG Session",
            "source": payload.source,
            "started_at_utc": payload.start_timestamp_utc,
            "updated_at_utc": utc_now_iso(),
            "sample_rate_hz": payload.sample_rate_hz,
            "total_samples": 0,
            "chunk_count": 0,
            "missing_sequences": [],
            "highest_sequence": -1,
        }
        firebase_bridge.memory.set_doc(uid, "recordings", rec_id, rec_doc)

    chunk_req = EcgChunkUploadRequest(**payload.model_dump(exclude={"recording_id"}))
    return ingest_chunk_for_recording(uid, rec_id, chunk_req)
