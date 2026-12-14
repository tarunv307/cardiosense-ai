# Deployment Guide

## 1. Website (Vercel)
- Framework: Vite + React 18 (`apps/web`).
- Set `VITE_DEMO_MODE=false`, `VITE_API_URL`, and `VITE_FIREBASE_*` environment variables in Vercel Project Settings.
- Deploy via `vercel --prod` or Vercel GitHub integration (`tarunv307/cardiosense-ai`, root directory `apps/web`).

## 2. FastAPI Backend (Render / Railway / Cloud Run)
- Use `apps/backend/Dockerfile` or `apps/backend/render.yaml`.
- Set `APP_ENV=production`, `ALLOW_DEV_AUTH_BYPASS=false`, `DEMO_MODE=false`, `DATABASE_URL` (PostgreSQL), `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `DEVICE_HMAC_SECRET`, and `CORS_ORIGINS`.
- Verify `GET /health` returns `{"status": "ok"}`.

## 3. Android Release APK (`apps/mobile`)
- Requires Expo EAS (`eas build -p android --profile production-apk`) or local JDK 17 + Android SDK Gradle build (`cd apps/mobile/android && ./gradlew assembleRelease`).
- Never commit `.jks` / `.keystore` signing keys or `google-services.json`.
- Generate SHA-256 checksum via `shasum -a 256 <apk-path>`.
