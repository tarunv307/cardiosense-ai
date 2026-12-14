#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "=== CardioSense AI Android APK Build ==="
echo "1. Ensure JDK 17+ and Android SDK (or Expo EAS CLI) are installed."
echo "2. Place google-services.json in apps/mobile/ (never commit)."

if command -v eas >/dev/null 2>&1; then
  echo "Running EAS cloud APK build (production-apk profile)..."
  eas build --platform android --profile production-apk
else
  echo "EAS CLI not found. Falling back to local Expo prebuild + Gradle release..."
  npx expo prebuild --platform android
  cd android
  ./gradlew assembleRelease
  APK_PATH="app/build/outputs/apk/release/app-release.apk"
  echo "APK generated: $APK_PATH"
  shasum -a 256 "$APK_PATH"
fi
