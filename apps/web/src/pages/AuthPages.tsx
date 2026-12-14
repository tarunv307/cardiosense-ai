import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { isFirebaseConfigured, signInEmail, signInWithGoogle, signUpEmail } from '@/lib/firebase';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isFirebaseConfigured();

  const onGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  };

  const onEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInEmail(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 sm:p-8 space-y-5 shadow-sm">
          <div>
            <h1 className="font-display text-2xl font-bold">Sign in to CardioSense AI</h1>
            <p className="text-sm text-cs-muted mt-1">Access your chest ECG stream, reports, and caretaker controls.</p>
          </div>

          {!configured && (
            <div className="rounded-xl border border-amber-500/40 bg-cs-warn p-3 text-xs text-cs-ink">
              Firebase client keys (<code>VITE_FIREBASE_*</code>) are not configured on this deployment yet. You can
              still inspect the{' '}
              <Link to="/dashboard" className="underline font-semibold">
                Dashboard UI
              </Link>
              .
            </div>
          )}

          {error && <div className="rounded-xl border border-red-400/50 bg-red-50 p-3 text-xs text-red-900">{error}</div>}

          <button
            type="button"
            disabled={loading || !configured}
            onClick={onGoogle}
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-cs-border bg-cs-bg px-4 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            Continue with Google
          </button>

          <form onSubmit={onEmailSubmit} className="space-y-3 pt-2 border-t border-cs-border">
            <div>
              <label className="block text-xs font-medium text-cs-muted mb-1">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-cs-muted mb-1">Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
            </div>
            <button type="submit" disabled={loading || !configured} className="min-h-[44px] w-full rounded-xl bg-cs-ink text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In with Email'}
            </button>
          </form>

          <p className="text-center text-xs text-cs-muted">
            New to CardioSense AI? <Link to="/signup" className="font-semibold text-cs-ink underline">Create account</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isFirebaseConfigured();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setError('Please accept the monitoring disclaimer and DPDP privacy notice.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signUpEmail(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 sm:p-8 space-y-5 shadow-sm">
          <div>
            <h1 className="font-display text-2xl font-bold">Create CardioSense Account</h1>
            <p className="text-sm text-cs-muted mt-1">Register to pair your ESP32-C3 chest monitor and caretakers.</p>
          </div>
          {error && <div className="rounded-xl border border-red-400/50 bg-red-50 p-3 text-xs text-red-900">{error}</div>}
          <button
            type="button"
            disabled={loading || !configured}
            onClick={async () => {
              setError(null);
              try {
                await signInWithGoogle();
                navigate('/dashboard');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Google Sign-Up failed');
              }
            }}
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-cs-border bg-cs-bg px-4 text-sm font-semibold disabled:opacity-50"
          >
            Continue with Google
          </button>

          <form onSubmit={onSubmit} className="space-y-3 pt-2 border-t border-cs-border">
            <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
            <input type="password" required minLength={6} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
            <label className="flex items-start gap-2 text-xs text-cs-muted cursor-pointer">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4" />
              <span>I understand CardioSense AI is a monitoring aid (not a diagnostic device) and accept the <Link to="/privacy" className="underline">Privacy Policy</Link>.</span>
            </label>
            <button type="submit" disabled={loading || !configured} className="min-h-[44px] w-full rounded-xl bg-cs-ink text-sm font-semibold text-white disabled:opacity-50">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
          <p className="text-center text-xs text-cs-muted">
            Already have an account? <Link to="/login" className="font-semibold text-cs-ink underline">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
