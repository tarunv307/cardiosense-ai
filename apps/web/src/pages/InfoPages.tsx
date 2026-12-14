import React from 'react';
import { Navbar, Footer } from '@/components/Navbar';
import { ChestDeviceVisual } from '@/components/ChestDeviceVisual';
import { DisclaimerBanner } from '@/components/SourceBadge';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">About CardioSense AI</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-2">Monitor. Analyze. Care.</h1>
          <p className="mt-3 text-base text-cs-muted leading-relaxed">
            CardioSense AI was engineered as a transparent chest-worn ECG and movement monitoring platform capturing
            genuine single-lead cardiac electrical potentials with three chest electrodes and inertial fall telemetry.
          </p>
        </div>
        <ChestDeviceVisual />
        <DisclaimerBanner />
      </main>
      <Footer />
    </div>
  );
}

export function HowItWorksPage() {
  const stages = [
    {
      title: '1. Three-Electrode Chest Acquisition (AD8232)',
      detail: 'RA, LA, and RL Ag/AgCl chest electrodes feed the AD8232 analog front-end sampled at 250 Hz on ESP32-C3 ADC1 (GPIO0) with LO+/LO- lead-off checks.',
    },
    {
      title: '2. Motion & Fall Telemetry (MPU6050)',
      detail: 'An I2C MPU6050 samples acceleration and angular velocity at 50 Hz. Impact + immobility patterns flag possible falls.',
    },
    {
      title: '3. BLE Gateway & Wi-Fi Fallback',
      detail: '25-sample BLE batches stream to the Android app, which uploads 5-second UTC chunks to FastAPI & Firestore. Wi-Fi HTTPS fallback handles disconnected periods.',
    },
    {
      title: '4. Filtering, BPM & Caretaker Escalation',
      detail: 'FastAPI applies 0.5–40 Hz bandpass + 50 Hz notch filters, SQI gating, Pan-Tompkins R-peak detection, and 15-second server-backed SOS escalation.',
    },
  ];
  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">How CardioSense AI Works</h1>
        {stages.map((s) => (
          <div key={s.title} className="rounded-2xl border border-cs-border bg-cs-surface p-6">
            <h2 className="font-display text-lg font-bold">{s.title}</h2>
            <p className="mt-2 text-sm text-cs-muted leading-relaxed">{s.detail}</p>
          </div>
        ))}
        <DisclaimerBanner />
      </main>
      <Footer />
    </div>
  );
}

export function SafetyPage() {
  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Safety & Limitations</h1>
        <DisclaimerBanner />
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 space-y-4 text-sm text-cs-muted leading-relaxed">
          <p><strong className="text-cs-ink">Not a medical diagnostic device:</strong> Does not diagnose heart disease or detect heart attacks.</p>
          <p><strong className="text-cs-ink">Battery isolation:</strong> Operate only on the 2000 mAh LiPo battery when electrodes contact skin—never while connected to unisolated mains USB.</p>
          <p><strong className="text-cs-ink">Emergency services:</strong> In any medical emergency in India, dial <strong className="text-cs-ink">112</strong> directly.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Privacy Policy & DPDP Compliance</h1>
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 space-y-3 text-sm text-cs-muted leading-relaxed">
          <p>Aligned with India&apos;s DPDP Act: explicit consent, per-user Firestore isolation, revocable caretaker access, full JSON data export, and permanent account erasure.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Terms of Use</h1>
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 space-y-3 text-sm text-cs-muted leading-relaxed">
          <p>CardioSense AI is a monitoring and wellness-support aid and does not replace professional medical advice or emergency response.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
