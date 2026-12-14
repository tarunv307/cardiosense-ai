"""PDF and CSV report generation for CardioSense AI ECG sessions."""
from __future__ import annotations

import csv
import io
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from app.analysis.ecg_processor import MONITORING_DISCLAIMER


def generate_recording_pdf(
    recording: Dict[str, Any],
    analysis: Optional[Dict[str, Any]],
    samples: List[int],
    alerts: List[Dict[str, Any]],
) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    # Header bar
    c.setFillColor(colors.HexColor("#0E1A2B"))
    c.setFont("Helvetica-Bold", 18)
    c.drawString(20 * mm, height - 22 * mm, "CardioSense AI — ECG Monitoring Summary")

    c.setFillColor(colors.HexColor("#C4122F"))
    c.setLineWidth(1.5)
    c.line(20 * mm, height - 25 * mm, width - 20 * mm, height - 25 * mm)

    c.setFillColor(colors.HexColor("#4A5568"))
    c.setFont("Helvetica", 9.5)
    c.drawString(20 * mm, height - 31 * mm, f"Recording ID: {recording.get('id', 'N/A')}   |   Device: {recording.get('device_id', 'N/A')}   |   Source: {recording.get('source', 'UNKNOWN')}")
    c.drawString(20 * mm, height - 37 * mm, f"Started (UTC): {recording.get('started_at_utc', 'N/A')}   |   Samples: {len(samples)}")

    # Summary boxes
    y = height - 52 * mm
    c.setFillColor(colors.HexColor("#0E1A2B"))
    c.setFont("Helvetica-Bold", 12)
    c.drawString(20 * mm, y, "Signal & Rhythm Observations")
    y -= 7 * mm

    c.setFont("Helvetica", 10)
    bpm_str = f"{analysis['bpm']} BPM" if analysis and analysis.get("bpm") is not None else "Unavailable (insufficient quality or length)"
    sq_str = f"{analysis.get('signal_quality', 'UNAVAILABLE')} ({analysis.get('signal_quality_score', 0)}/100)" if analysis else "Not analyzed"
    c.drawString(20 * mm, y, f"Calculated BPM: {bpm_str}      |      Signal Quality: {sq_str}")
    y -= 6 * mm
    if analysis:
        for obs in analysis.get("observations", [])[:4]:
            c.drawString(22 * mm, y, f"- {obs[:105]}")
            y -= 5.5 * mm

    # Mini ECG strip on medical grid
    y -= 6 * mm
    strip_x = 20 * mm
    strip_w = width - 40 * mm
    strip_h = 42 * mm
    strip_y = y - strip_h

    c.setFillColor(colors.HexColor("#FFFFFF"))
    c.rect(strip_x, strip_y, strip_w, strip_h, fill=1, stroke=0)
    c.setStrokeColor(colors.HexColor("#F6D5D5"))
    c.setLineWidth(0.5)
    step = 4 * mm
    gx = strip_x
    while gx <= strip_x + strip_w:
        c.line(gx, strip_y, gx, strip_y + strip_h)
        gx += step
    gy = strip_y
    while gy <= strip_y + strip_h:
        c.line(strip_x, gy, strip_x + strip_w, gy)
        gy += step

    c.setStrokeColor(colors.HexColor("#0E1A2B"))
    c.setLineWidth(0.8)
    c.rect(strip_x, strip_y, strip_w, strip_h, fill=0, stroke=1)

    if samples:
        preview = samples[:1250]  # up to 5 seconds @ 250 Hz
        s_min = min(preview)
        s_max = max(preview)
        span = max(1, s_max - s_min)
        c.setStrokeColor(colors.HexColor("#C4122F"))
        c.setLineWidth(1.1)
        path = c.beginPath()
        for idx, val in enumerate(preview):
            px = strip_x + (idx / max(1, len(preview) - 1)) * strip_w
            py = strip_y + 4 * mm + ((val - s_min) / span) * (strip_h - 8 * mm)
            if idx == 0:
                path.moveTo(px, py)
            else:
                path.lineTo(px, py)
        c.drawPath(path, stroke=1, fill=0)
    else:
        c.setFillColor(colors.HexColor("#4A5568"))
        c.drawString(strip_x + 10 * mm, strip_y + strip_h / 2, "No ECG waveform samples available.")

    y = strip_y - 12 * mm
    c.setFillColor(colors.HexColor("#0E1A2B"))
    c.setFont("Helvetica-Bold", 11)
    c.drawString(20 * mm, y, f"Recent Alerts ({len(alerts)})")
    y -= 6 * mm
    c.setFont("Helvetica", 9.5)
    for alert in alerts[:6]:
        c.drawString(22 * mm, y, f"[{alert.get('severity', 'INFO')}] {alert.get('title', 'Alert')} - {alert.get('created_at_utc', '')}")
        y -= 5 * mm

    # Disclaimer footer
    c.setFillColor(colors.HexColor("#FDF0DC"))
    c.rect(20 * mm, 16 * mm, width - 40 * mm, 16 * mm, fill=1, stroke=0)
    c.setFillColor(colors.HexColor("#0E1A2B"))
    c.setFont("Helvetica-Bold", 8.5)
    c.drawString(23 * mm, 27 * mm, "Important Notice")
    c.setFont("Helvetica", 8)
    c.drawString(23 * mm, 21 * mm, MONITORING_DISCLAIMER)

    c.showPage()
    c.save()
    return buf.getvalue()


def generate_recording_csv(recording_id: str, sample_rate_hz: int, samples: List[int]) -> str:
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["recording_id", "sample_index", "time_offset_sec", "raw_adc", "centered_mv"])
    for idx, adc in enumerate(samples):
        mv = round((adc - 2048.0) * (3300.0 / 4095.0), 3) if adc >= 0 else ""
        writer.writerow([recording_id, idx, round(idx / float(sample_rate_hz), 4), adc, mv])
    return out.getvalue()
