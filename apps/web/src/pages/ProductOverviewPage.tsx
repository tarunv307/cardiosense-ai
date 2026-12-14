import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar, Footer } from '@/components/Navbar';
import { ChestDeviceVisual } from '@/components/ChestDeviceVisual';
import { DisclaimerBanner } from '@/components/SourceBadge';

export function ProductOverviewPage() {
  const specs = [
    ['MCU & Wireless', 'ESP32-C3 DevKit (RISC-V, BLE 5.0 + Wi-Fi 802.11n fallback)'],
    ['ECG Front-End', 'AD8232 single-lead analog front-end @ 250 Hz (ADC1 GPIO0) + LO+/LO-'],
    ['Electrodes', '3 Ag/AgCl chest electrodes (RA, LA, RL reference)'],
    ['Motion / Fall IMU', 'MPU6050 3-axis accelerometer + 3-axis gyroscope @ 50 Hz (I2C)'],
    ['Power Regulation', 'HT7333 3.3V low-noise LDO + 2000 mAh LiPo battery with protection & charger'],
    ['Excluded Sensors', 'No SpO₂ optical pulse oximeter, no body temperature sensor, no wrist watch form factor'],
  ];

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">Product Overview</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">Chest-Worn Single-Lead ECG Hardware</h1>
            <p className="text-sm sm:text-base text-cs-muted leading-relaxed">
              CardioSense AI uses a compact chest module connected to three chest electrodes. Real cardiac potentials
              and inertial motion flow over BLE to the Android app and onward to FastAPI & Firebase.
            </p>
            <div className="flex gap-3">
              <Link to="/dashboard/device" className="inline-flex min-h-[44px] items-center rounded-xl bg-cs-ink px-5 text-sm font-semibold text-white">
                Pair Hardware
              </Link>
              <Link to="/how-it-works" className="inline-flex min-h-[44px] items-center rounded-xl border border-cs-border bg-cs-surface px-5 text-sm font-semibold">
                Signal Pipeline
              </Link>
            </div>
          </div>
          <ChestDeviceVisual />
        </div>

        <section className="rounded-2xl border border-cs-border bg-cs-surface p-6">
          <h2 className="font-display text-xl font-bold mb-4">Verified Hardware Bill of Materials</h2>
          <div className="divide-y divide-cs-border">
            {specs.map(([k, v]) => (
              <div key={k} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 text-sm">
                <span className="font-semibold text-cs-ink">{k}</span>
                <span className="text-cs-muted">{v}</span>
              </div>
            ))}
          </div>
        </section>

        <DisclaimerBanner />
      </main>
      <Footer />
    </div>
  );
}
