# FastAPI Backend API Reference

Base URL: `NEXT_PUBLIC_API_URL` (local default: `http://localhost:8000`)

All authenticated routes require `Authorization: Bearer <Firebase_ID_Token>`.
Device routes accept either the user's `Authorization` header (Android BLE gateway) or `X-Device-Key: <uid>:<hmac>` (ESP32-C3 Wi-Fi fallback).

- `GET /health` — Service health & Firestore readiness
- `POST /auth/verify` — Verify Firebase ID token
- `POST /devices/register` — Register an ESP32-C3 module and issue `device_key`
- `GET /devices` — List user's registered devices
- `POST /devices/{device_id}/heartbeat` — Device heartbeat & sensor status
- `POST /devices/{device_id}/data` — Wi-Fi fallback 5-second ECG chunk upload
- `POST /recordings` — Create a recording session
- `POST /recordings/{recording_id}/chunks` — Idempotent 5-second ECG chunk upload + incremental DSP
- `GET /recordings` / `GET /recordings/{recording_id}` / `GET /recordings/{recording_id}/ecg`
- `POST /analysis/ecg` / `GET /analysis/{recording_id}`
- `GET /alerts` / `GET /alerts/thresholds` / `PUT /alerts/thresholds`
- `POST /caretakers` / `GET /caretakers` / `POST /caretakers/verify` / `DELETE /caretakers/{caretaker_id}`
- `POST /sos/trigger` / `POST /sos/cancel` / `POST /sos/escalate` / `GET /sos/history`
- `GET /reports` / `GET /reports/{report_id}/pdf` / `GET /reports/{report_id}/csv`
- `POST /privacy/consent` / `GET /privacy/export` / `DELETE /privacy/delete`
