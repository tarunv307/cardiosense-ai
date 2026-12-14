# CardioSense AI — Monitor. Analyze. Care.

Chest-worn, three-electrode, single-lead ECG & movement monitoring platform built with **React 18 + Vite (Vercel)**, **React Native (Android + BLE)**, **FastAPI + PostgreSQL + Firebase**, and **ESP32-C3 + AD8232 + MPU6050**.

> **Important:** CardioSense AI is a monitoring aid, not a medical diagnostic device. It never claims to diagnose heart disease or detect a heart attack.

## Monorepo Structure
- `apps/web` — Responsive React 18 + Vite + TypeScript + Tailwind + Recharts web app & live ECG dashboard
- `apps/mobile` — React Native (Expo dev/release build) Android app with `react-native-ble-plx`
- `apps/backend` — Python FastAPI API, ECG DSP (0.5–40 Hz + 50 Hz notch + Pan-Tompkins), server-side SOS countdown, PDF/CSV reports
- `firmware/CardioSense` — ESP32-C3 FreeRTOS firmware for AD8232 (250 Hz) + MPU6050 (50 Hz) + BLE + Wi-Fi fallback
- `shared/` — Synchronized TypeScript contracts & BLE GATT JSON protocol specification
- `firebase/` — Firestore Security Rules & composite indexes
- `docs/` — Architecture, hardware pinout, BLE protocol, API, Firebase, deployment, and testing guides
