from __future__ import annotations

import uuid
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status

from app.analysis.ecg_processor import analyze_ecg_samples
from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import (
    AuthUserOut,
    EcgChunkUploadRequest,
    RecordingCreateRequest,
    SignalQualityLevel,
    utc_now_iso,
)

router = APIRouter(prefix="/recordings", tags=["recordings"])


def _record_alert(uid: str, severity: str, category: str, title: str, detail: str, recording_id: str) -> None:
    alert_id = f"alt_{uuid.uuid4().hex[:10]}"
    doc = {
        "id": alert_id,
        "user_id": uid,
        "recording_id": recording_id,
        "severity": severity,
        "category": category,
        "title": title,
        "detail": detail,
        "created_at_utc": utc_now_iso(),
        "acknowledged": False,
    }
    firebase_bridge.memory.set_doc(uid, "alerts", alert_id, doc)
    firebase_bridge.sync_doc_best_effort(uid, "alerts", alert_id, doc)


def ingest_chunk_for_recording(uid: str, recording_id: str, payload: EcgChunkUploadRequest) -> Dict[str, Any]:
    rec = firebase_bridge.memory.get_doc(uid, "recordings", recording_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recording not found")

    chunk_doc = {
        "recording_id": recording_id,
        "device_id": payload.device_id,
        "sequence_number": payload.sequence_number,
        "start_timestamp_utc": payload.start_timestamp_utc,
        "sample_rate_hz": payload.sample_rate_hz,
        "samples_raw_adc": payload.samples_raw_adc,
        "lead_off_events": payload.lead_off_events,
        "lead_off_active": payload.lead_off_active,
        "battery_pct": payload.battery_pct,
        "motion_summary": payload.motion_summary.model_dump(),
        "source": payload.source,
        "received_at_utc": utc_now_iso(),
    }

    inserted = firebase_bridge.memory.append_chunk_idempotent(
        uid, recording_id, payload.sequence_number, chunk_doc
    )
    if not inserted:
        return {
            "status": "duplicate_ignored",
            "duplicate": True,
            "recording_id": recording_id,
            "sequence_number": payload.sequence_number,
        }

    # Missing packet tracking
    prev_high = rec.get("highest_sequence", -1)
    missing: List[int] = list(rec.get("missing_sequences", []))
    if payload.sequence_number > prev_high + 1 and prev_high >= 0:
        for missed in range(prev_high + 1, payload.sequence_number):
            if missed not in missing:
                missing.append(missed)
    if payload.sequence_number in missing:
        missing.remove(payload.sequence_number)

    rec["highest_sequence"] = max(prev_high, payload.sequence_number)
    rec["missing_sequences"] = sorted(missing)
    rec["chunk_count"] = rec.get("chunk_count", 0) + 1
    rec["total_samples"] = rec.get("total_samples", 0) + len(payload.samples_raw_adc)
    rec["updated_at_utc"] = utc_now_iso()
    rec["source"] = payload.source

    # Update device telemetry state
    device = firebase_bridge.memory.get_doc(uid, "devices", payload.device_id)
    if device:
        device["last_seen_utc"] = utc_now_iso()
        device["battery_pct"] = payload.battery_pct
        device["lead_off_active"] = payload.lead_off_active
        device["motion_state"] = payload.motion_summary.dominant_state.value
        device["source"] = payload.source
        firebase_bridge.memory.set_doc(uid, "devices", payload.device_id, device)
        firebase_bridge.sync_doc_best_effort(uid, "devices", payload.device_id, device)

    # Run incremental DSP analysis on latest chunks (up to 30 seconds)
    all_chunks = firebase_bridge.memory.get_chunks(uid, recording_id)
    recent_samples: List[int] = []
    for ch in all_chunks[-6:]:
        recent_samples.extend(ch["samples_raw_adc"])

    thresholds = firebase_bridge.memory.get_thresholds(uid)
    analysis = analyze_ecg_samples(
        recent_samples,
        sample_rate_hz=payload.sample_rate_hz,
        lead_off_active=payload.lead_off_active,
        motion_state=payload.motion_summary.dominant_state,
        recording_id=recording_id,
        high_resting_bpm=thresholds["high_resting_bpm"],
        low_resting_bpm=thresholds["low_resting_bpm"],
    )
    analysis_dict = analysis.model_dump()
    firebase_bridge.memory.set_doc(uid, "analyses", recording_id, analysis_dict)
    rec["latest_bpm"] = analysis.bpm
    rec["latest_signal_quality"] = analysis.signal_quality.value
    rec["latest_signal_quality_score"] = analysis.signal_quality_score

    firebase_bridge.memory.set_doc(uid, "recordings", recording_id, rec)
    firebase_bridge.sync_doc_best_effort(uid, "recordings", recording_id, rec)
    firebase_bridge.sync_chunk_best_effort(uid, recording_id, payload.sequence_number, chunk_doc)

    # Threshold & signal alerts
    if payload.lead_off_active:
        _record_alert(
            uid,
            "WARNING",
            "ELECTRODE_LEAD_OFF",
            "Electrode disconnection detected",
            "AD8232 reported lead-off on chest electrodes. Check skin contact.",
            recording_id,
        )
    elif analysis.signal_quality == SignalQualityLevel.POOR:
        _record_alert(
            uid,
            "WARNING",
            "POOR_SIGNAL_QUALITY",
            "Poor ECG signal quality",
            f"Signal quality score {analysis.signal_quality_score}/100; waveform excluded from reliable BPM.",
            recording_id,
        )
    elif analysis.bpm is not None and payload.motion_summary.dominant_state.value == "RESTING":
        if analysis.bpm > thresholds["high_resting_bpm"]:
            _record_alert(
                uid,
                "HIGH",
                "HIGH_RESTING_BPM",
                f"High resting BPM observation ({analysis.bpm} BPM)",
                f"Exceeded configured threshold of {thresholds['high_resting_bpm']} BPM while resting.",
                recording_id,
            )
        elif analysis.bpm < thresholds["low_resting_bpm"]:
            _record_alert(
                uid,
                "HIGH",
                "LOW_RESTING_BPM",
                f"Low resting BPM observation ({analysis.bpm} BPM)",
                f"Below configured threshold of {thresholds['low_resting_bpm']} BPM while resting.",
                recording_id,
            )

    if payload.motion_summary.fall_suspected:
        _record_alert(
            uid,
            "CRITICAL",
            "POSSIBLE_FALL",
            "Possible fall event detected by MPU6050",
            f"Peak acceleration magnitude {payload.motion_summary.peak_svm_mg} mg. Check 'Are you okay?' prompt.",
            recording_id,
        )

    return {
        "status": "accepted",
        "duplicate": False,
        "recording_id": recording_id,
        "sequence_number": payload.sequence_number,
        "missing_sequences": rec["missing_sequences"],
        "analysis": analysis_dict,
    }


@router.post("")
def create_recording(payload: RecordingCreateRequest, user: AuthUserOut = Depends(get_current_user)):
    device = firebase_bridge.memory.get_doc(user.uid, "devices", payload.device_id)
    if not device:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Register device before starting a recording",
        )
    rec_id = f"rec_{uuid.uuid4().hex[:12]}"
    now = utc_now_iso()
    rec = {
        "id": rec_id,
        "user_id": user.uid,
        "device_id": payload.device_id,
        "label": payload.label,
        "source": payload.source,
        "started_at_utc": now,
        "updated_at_utc": now,
        "sample_rate_hz": 250,
        "total_samples": 0,
        "chunk_count": 0,
        "missing_sequences": [],
        "highest_sequence": -1,
        "latest_bpm": None,
        "latest_signal_quality": "UNAVAILABLE",
        "latest_signal_quality_score": 0,
    }
    firebase_bridge.memory.set_doc(user.uid, "recordings", rec_id, rec)
    firebase_bridge.sync_doc_best_effort(user.uid, "recordings", rec_id, rec)
    return rec


@router.post("/{recording_id}/chunks")
def upload_recording_chunk(
    recording_id: str,
    payload: EcgChunkUploadRequest,
    user: AuthUserOut = Depends(get_current_user),
):
    return ingest_chunk_for_recording(user.uid, recording_id, payload)


@router.get("")
def list_recordings(user: AuthUserOut = Depends(get_current_user)):
    recs = list(firebase_bridge.memory.get_collection(user.uid, "recordings").values())
    recs.sort(key=lambda r: r.get("started_at_utc", ""), reverse=True)
    return {"recordings": recs}


@router.get("/{recording_id}")
def get_recording(recording_id: str, user: AuthUserOut = Depends(get_current_user)):
    rec = firebase_bridge.memory.get_doc(user.uid, "recordings", recording_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recording not found")
    analysis = firebase_bridge.memory.get_doc(user.uid, "analyses", recording_id)
    return {"recording": rec, "analysis": analysis}


@router.get("/{recording_id}/ecg")
def get_recording_ecg(recording_id: str, user: AuthUserOut = Depends(get_current_user)):
    rec = firebase_bridge.memory.get_doc(user.uid, "recordings", recording_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recording not found")
    chunks = firebase_bridge.memory.get_chunks(user.uid, recording_id)
    samples: List[int] = []
    for ch in chunks:
        samples.extend(ch["samples_raw_adc"])
    return {
        "recording_id": recording_id,
        "sample_rate_hz": rec.get("sample_rate_hz", 250),
        "chunk_count": len(chunks),
        "samples_raw_adc": samples,
        "missing_sequences": rec.get("missing_sequences", []),
    }
