# Firebase Setup Guide

1. Create or open your CardioSense project in the [Firebase Console](https://console.firebase.google.com).
2. Enable **Authentication → Sign-in method → Google** and **Email/Password**.
3. Add your production Vercel domain (`<your-app>.vercel.app`) to **Authentication → Settings → Authorized domains**.
4. Enable **Cloud Firestore** and deploy [`firebase/firestore.rules`](../firebase/firestore.rules) and [`firebase/firestore.indexes.json`](../firebase/firestore.indexes.json).
5. Enable **Firebase Cloud Messaging (FCM)** and register the Android app (`com.cardiosense.ai`), downloading `google-services.json` into `apps/mobile/` (ignored by `.gitignore`).
6. Generate a Service Account private key JSON for the FastAPI backend and supply it via `FIREBASE_SERVICE_ACCOUNT_JSON` (never commit it).
