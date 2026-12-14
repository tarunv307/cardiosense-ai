from __future__ import annotations

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.auth.dependencies import get_current_user
from app.firebase.client import firebase_bridge
from app.models.schemas import AuthUserOut
from app.reports.pdf_generator import generate_recording_csv, generate_recording_pdf

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("")
def list_reports(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    user: AuthUserOut = Depends(get_current_user),
):
    recs = list(firebase_bridge.memory.get_collection(user.uid, "recordings").values())
    alerts = list(firebase_bridge.memory.get_collection(user.uid, "alerts").values())
    reports = []
    for rec in recs:
        started = rec.get("started_at_utc", "")
        if start_date and started < start_date:
            continue
        if end_date and started[:10] > end_date:
            continue
        rec_alerts = [a for a in alerts if a.get("recording_id") == rec["id"]]
        reports.append(
            {
                "report_id": rec["id"],
                "device_id": rec.get("device_id"),
                "label": rec.get("label"),
                "started_at_utc": started,
                "source": rec.get("source"),
                "total_samples": rec.get("total_samples", 0),
                "bpm": rec.get("latest_bpm"),
                "signal_quality": rec.get("latest_signal_quality", "UNAVAILABLE"),
                "signal_quality_score": rec.get("latest_signal_quality_score", 0),
                "alert_count": len(rec_alerts),
            }
        )
    reports.sort(key=lambda r: r.get("started_at_utc", ""), reverse=True)
    return {"reports": reports}


@router.get("/{report_id}/pdf")
def export_report_pdf(report_id: str, user: AuthUserOut = Depends(get_current_user)):
    rec = firebase_bridge.memory.get_doc(user.uid, "recordings", report_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report recording not found")
    analysis = firebase_bridge.memory.get_doc(user.uid, "analyses", report_id)
    chunks = firebase_bridge.memory.get_chunks(user.uid, report_id)
    samples: List[int] = []
    for ch in chunks:
        samples.extend(ch["samples_raw_adc"])
    alerts = [
        a for a in firebase_bridge.memory.get_collection(user.uid, "alerts").values()
        if a.get("recording_id") == report_id
    ]
    pdf_bytes = generate_recording_pdf(rec, analysis, samples, alerts)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="cardiosense-{report_id}.pdf"'},
    )


@router.get("/{report_id}/csv")
def export_report_csv(report_id: str, user: AuthUserOut = Depends(get_current_user)):
    rec = firebase_bridge.memory.get_doc(user.uid, "recordings", report_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report recording not found")
    chunks = firebase_bridge.memory.get_chunks(user.uid, report_id)
    samples: List[int] = []
    for ch in chunks:
        samples.extend(ch["samples_raw_adc"])
    csv_text = generate_recording_csv(report_id, rec.get("sample_rate_hz", 250), samples)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="cardiosense-{report_id}.csv"'},
    )
