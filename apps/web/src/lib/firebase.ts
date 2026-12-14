import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseClient(): { app: FirebaseApp | null; auth: Auth | null; db: Firestore | null } {
  if (typeof window === 'undefined' || !isFirebaseConfigured()) {
    return { app: null, auth: null, db: null };
  }
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    cachedAuth = getAuth(cachedApp);
    cachedDb = getFirestore(cachedApp);
  }
  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export async function signInWithGoogle() {
  const { auth } = getFirebaseClient();
  if (!auth) throw new Error('Firebase Authentication is not configured in environment variables.');
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

export async function signInEmail(email: string, password: string) {
  const { auth } = getFirebaseClient();
  if (!auth) throw new Error('Firebase Authentication is not configured in environment variables.');
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signUpEmail(email: string, password: string) {
  const { auth } = getFirebaseClient();
  if (!auth) throw new Error('Firebase Authentication is not configured in environment variables.');
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function logoutFirebase() {
  const { auth } = getFirebaseClient();
  if (auth) await signOut(auth);
}
