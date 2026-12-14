# Testing Report & Guide

## Backend Automated Tests (`pytest`)
Run:
```bash
python3 -m pytest -v apps/backend/tests
```
Covers:
- Firebase token rejection & production dev-bypass lockdown
- Per-user data isolation & device HMAC authentication
- 0.5–40 Hz bandpass + 50 Hz notch + Pan-Tompkins R-peak & BPM accuracy
- Lead-off & flatline rejection (no fabricated BPM)
- 5-second chunk idempotent duplicate rejection & out-of-order reassembly
- Fall detection server-side countdown escalation, cancellation, and revoked caretaker exclusion
- PDF/CSV export and DPDP consent/export/deletion

## Firmware & Hardware-in-the-Loop Tests
Physical ESP32-C3 + AD8232 + MPU6050 hardware validation requires flashing `firmware/CardioSense/CardioSense.ino` via PlatformIO (`pio run -t upload`) or Arduino IDE and pairing with the native Android APK.
