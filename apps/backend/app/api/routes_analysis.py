from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.analysis.ecg_processor import analyze_ecg_samples
from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import (
    AlertThresholdsUpdate,
    AuthUserOut,
    EcgAnalysisRequest,
    EcgAnalysisResultOut,
)

router = APIRouter(tags=["analysis"])


@router.post("/analysis/ecg", response_model=EcgAnalysisResultOut)
def run_ecg_analysis(payload: EcgAnalysisRequest, user: AuthUserOut = Depends(get_current_user)):
    samples = payload.samples_raw_adc
    sample_rate = payload.sample_rate_hz

    if samples is None and payload.recording_id:
        rec = firebase_bridge.memory.get_doc(user.uid, "recordings", payload.recording_id)
        if not rec:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recording not found")
        chunks = firebase_bridge.memory.get_chunks(user.uid, payload.recording_id)
        samples = []
        for ch in chunks:
            samples.extend(ch["samples_raw_adc"])
        sample_rate = rec.get("sample_rate_hz", sample_rate)

    if not samples:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide samples_raw_adc or a valid recording_id with ECG chunks",
        )

    thresholds = firebase_bridge.memory.get_thresholds(user.uid)
    result = analyze_ecg_samples(
        samples,
        sample_rate_hz=sample_rate,
        lead_off_active=payload.lead_off_active,
        motion_state=payload.motion_state,
        recording_id=payload.recording_id,
        high_resting_bpm=thresholds["high_resting_bpm"],
        low_resting_bpm=thresholds["low_resting_bpm"],
    )
    if payload.recording_id:
        firebase_bridge.memory.set_doc(user.uid, "analyses", payload.recording_id, result.model_dump())
    return result


@router.get("/analysis/{recording_id}")
def get_recording_analysis(recording_id: str, user: AuthUserOut = Depends(get_current_user)):
    analysis = firebase_bridge.memory.get_doc(user.uid, "analyses", recording_id)
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return analysis


@router.get("/alerts")
def list_alerts(user: AuthUserOut = Depends(get_current_user)):
    alerts = list(firebase_bridge.memory.get_collection(user.uid, "alerts").values())
    alerts.sort(key=lambda a: a.get("created_at_utc", ""), reverse=True)
    return {"alerts": alerts}


@router.get("/alerts/thresholds")
def get_alert_thresholds(user: AuthUserOut = Depends(get_current_user)):
    return firebase_bridge.memory.get_thresholds(user.uid)


@router.put("/alerts/thresholds")
def update_alert_thresholds(payload: AlertThresholdsUpdate, user: AuthUserOut = Depends(get_current_user)):
    if payload.low_resting_bpm >= payload.high_resting_bpm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="low_resting_bpm must be less than high_resting_bpm",
        )
    data = payload.model_dump()
    firebase_bridge.memory.set_thresholds(user.uid, data)
    return data
