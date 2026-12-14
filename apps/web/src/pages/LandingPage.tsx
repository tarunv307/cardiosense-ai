import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, BellRing, Cpu, ShieldCheck } from 'lucide-react';
import { Navbar, Footer } from '@/components/Navbar';
import { ChestDeviceVisual } from '@/components/ChestDeviceVisual';
import { DisclaimerBanner } from '@/components/SourceBadge';

export function LandingPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleEarlyAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-10 sm:py-16 grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center rounded-full border border-cs-border bg-cs-surface px-3 py-1 text-xs font-semibold text-cs-muted">
              Monitor. Analyze. Care.
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-cs-ink leading-[1.1]">
              Your heart activity, understood.
            </h1>
            <p className="text-base sm:text-lg text-cs-muted max-w-xl leading-relaxed">
              CardioSense AI is a chest-worn, three-electrode, single-lead ECG and movement monitoring system powered by
              an ESP32-C3, AD8232 front-end, and MPU6050 IMU—streaming real waveforms to your Android app and web
              dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/product"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-cs-ink px-6 text-sm font-semibold text-white hover:opacity-90 w-full sm:w-auto"
              >
                Explore Device
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-cs-border bg-cs-surface px-6 text-sm font-semibold text-cs-ink hover:bg-cs-bg w-full sm:w-auto"
              >
                How It Works
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ChestDeviceVisual />
          </div>
        </section>

        <section className="py-10 border-t border-cs-border">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">From Skin to Screen</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Four synchronized stages</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Chest Electrodes',
                body: 'Three Ag/AgCl electrodes (RA, LA, RL) capture single-lead electrical potentials via AD8232.',
              },
              {
                step: '02',
                title: 'ESP32-C3 Edge',
                body: '250 Hz hardware-timed ECG + 50 Hz MPU6050 motion with LO+/LO- lead-off detection.',
              },
              {
                step: '03',
                title: 'Android BLE Gateway',
                body: '25-sample BLE notifications buffered into 5-second UTC chunks, with Wi-Fi fallback.',
              },
              {
                step: '04',
                title: 'Cloud DSP & Care',
                body: '0.5–40 Hz bandpass + 50 Hz notch + Pan-Tompkins BPM, Firebase sync, and caretaker SOS.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-cs-border bg-cs-surface p-5">
                <span className="font-display text-xs font-bold text-cs-muted">{item.step}</span>
                <h3 className="font-display text-lg font-bold mt-1">{item.title}</h3>
                <p className="mt-2 text-sm text-cs-muted leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="product" className="py-10 border-t border-cs-border grid gap-6 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">Hardware Specifications</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Built around real chest sensors—no imaginary metrics
            </h2>
            <p className="text-sm sm:text-base text-cs-muted leading-relaxed">
              The central chest module combines an ESP32-C3 DevKit, AD8232 ECG front-end, MPU6050 6-axis IMU, HT7333
              3.3V low-noise regulator, and a 2000 mAh LiPo battery with protection and charging circuitry.
            </p>
            <ul className="space-y-2 text-sm text-cs-ink">
              <li className="flex items-start gap-2">
                <Cpu className="h-4 w-4 mt-0.5 text-cs-muted shrink-0" />
                <span>AD8232 measures single-lead ECG and electrode contact (LO+ / LO-).</span>
              </li>
              <li className="flex items-start gap-2">
                <Activity className="h-4 w-4 mt-0.5 text-cs-muted shrink-0" />
                <span>MPU6050 measures 3-axis acceleration & angular velocity for activity and fall detection.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 mt-0.5 text-cs-muted shrink-0" />
                <span>No SpO₂ or body-temperature sensors exist on the hardware—never fabricated in software.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-cs-muted">
                  Dashboard Preview (Illustration)
                </span>
                <p className="font-display text-lg font-bold">Single-Lead ECG Grid</p>
              </div>
              <Link
                to="/dashboard/live-ecg"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-cs-border px-3 text-xs font-semibold hover:bg-cs-bg"
              >
                Open Live View
              </Link>
            </div>
            <div
              className="rounded-xl border border-cs-border p-4 bg-white"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #F6D5D5 1px, transparent 1px), linear-gradient(to bottom, #F6D5D5 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            >
              <svg viewBox="0 0 400 90" className="w-full h-24" aria-label="Sample medical ECG waveform preview">
                <polyline
                  points="0,52 35,52 45,46 55,52 72,52 78,58 84,16 90,74 96,52 118,52 132,42 146,52 195,52 205,46 215,52 232,52 238,58 244,16 250,74 256,52 278,52 292,42 306,52 360,52 370,46 380,52 400,52"
                  fill="none"
                  stroke="#C4122F"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-xs text-cs-muted">
              Real-time dashboard distinguishes Direct BLE Live, Firebase Cloud Sync, Historical Record, and Demo Mode.
            </p>
          </div>
        </section>

        <section className="py-10 border-t border-cs-border grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 space-y-3">
            <Activity className="h-6 w-6 text-cs-ink" />
            <h3 className="font-display text-xl font-bold">Transparent DSP & AI-Assisted Observations</h3>
            <p className="text-sm text-cs-muted leading-relaxed">
              Every 5-second chunk passes through a 0.5–40 Hz bandpass filter, 50 Hz mains notch filter, Signal Quality
              Index scoring, and Pan-Tompkins R-peak detection. Poor-quality or lead-off segments are flagged as uncertain
              rather than guessing BPM.
            </p>
          </div>

          <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 space-y-3">
            <BellRing className="h-6 w-6 text-cs-red" />
            <h3 className="font-display text-xl font-bold">Fall Detection & 15-Second Server SOS</h3>
            <p className="text-sm text-cs-muted leading-relaxed">
              When MPU6050 impact-plus-immobility patterns occur, CardioSense shows &ldquo;Are you okay?&rdquo; with a
              15-second server-backed countdown. If not cancelled, verified caretakers are notified via FCM and SMS, with
              quick access to India&apos;s 112 emergency number.
            </p>
          </div>
        </section>

        <section className="py-10 border-t border-cs-border space-y-6">
          <DisclaimerBanner />

          <div className="rounded-2xl border border-cs-border bg-cs-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-lg">
              <h2 className="font-display text-2xl font-bold">Early-Access Updates</h2>
              <p className="text-sm text-cs-muted mt-1">
                Receive firmware releases, Android APK updates, and hardware kit assembly guides.
              </p>
            </div>
            {submitted ? (
              <p className="rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                Registered {email} for CardioSense AI updates.
              </p>
            ) : (
              <form onSubmit={handleEarlyAccess} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-4 text-sm text-cs-ink min-w-[240px]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-cs-ink px-5 text-sm font-semibold text-white hover:opacity-90"
                >
                  Register
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
