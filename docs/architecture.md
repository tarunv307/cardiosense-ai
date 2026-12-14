# CardioSense AI — System Architecture

> **Disclaimer:** CardioSense AI is a monitoring aid, not a medical diagnostic device. It never claims to diagnose heart disease or detect a heart attack.

## End-to-End Pipeline

```
[3 Chest Electrodes (RA/LA/RL)]
        │
        ▼
[AD8232 Single-Lead ECG AFE] ──(ADC1 GPIO0 @ 250 Hz, LO+/LO-)──┐
                                                                ├──▶ [ESP32-C3 DevKit]
[MPU6050 6-Axis IMU] ─────────(I2C GPIO8/9 @ 50 Hz)─────────────┘         │
                                                                          ├── Primary: BLE GATT (25-sample batches @ 100ms)
                                                                          │         ▼
                                                                          │   [Android App (react-native-ble-plx)]
                                                                          │         │ (5s chunks: 1250 samples)
                                                                          │         ▼
                                                                          └── Fallback: Wi-Fi HTTPS ──▶ [FastAPI Backend]
                                                                                                              │
                                                      ┌───────────────────────────────────────────────────────┼────────────────────────────┐
                                                      ▼                                                       ▼                            ▼
                                            [0.5–40Hz + 50Hz Notch + Pan-Tompkins]                 [Cloud Firestore]            [FCM + SMS / 112 SOS]
                                                      │                                                       │
                                                      └───────────────────────▶ [Next.js Web Dashboard (Vercel)] ◀─────────────────────────┘
```

## Sensor Integrity Rules
- **Actual sensors only:** AD8232 (single-lead ECG + lead-off) and MPU6050 (3-axis accelerometer + 3-axis gyroscope).
- **No SpO2 or temperature sensors:** Never generated or displayed.
- **Battery telemetry:** Reported only when `ENABLE_BATTERY_ADC` voltage divider is populated (`0..100`); otherwise firmware transmits `255` (`UNAVAILABLE`) and UI displays `Unavailable`.
- **Source attribution:** Every reading explicitly carries its origin (`DIRECT_BLE_LIVE`, `FIREBASE_CLOUD_SYNC`, `HISTORICAL_RECORD`, `DEMO_DATA`, `DEVICE_OFFLINE`, or `UNAVAILABLE`).
