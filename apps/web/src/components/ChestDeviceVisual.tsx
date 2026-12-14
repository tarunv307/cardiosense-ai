import React from 'react';

export function ChestDeviceVisual({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative rounded-2xl border border-cs-border bg-cs-surface p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-cs-border pb-3 mb-4">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-cs-muted">
            Hardware Architecture
          </span>
          <p className="font-display text-sm font-semibold text-cs-ink">
            Chest-Worn 3-Electrode Module
          </p>
        </div>
        <span className="rounded-full border border-cs-border bg-cs-bg px-2.5 py-1 text-xs font-medium text-cs-ink">
          ESP32-C3 + AD8232 + MPU6050
        </span>
      </div>

      <svg
        viewBox="0 0 420 260"
        className={`w-full ${compact ? 'max-h-48' : 'max-h-64'}`}
        role="img"
        aria-label="Chest-worn three-electrode CardioSense AI ECG sensor placement"
      >
        {/* Subtle torso outline */}
        <path
          d="M115,35 C140,22 280,22 305,35 L345,88 L322,120 L306,104 L306,240 L114,240 L114,104 L98,120 L75,88 Z"
          fill="var(--cs-bg)"
          stroke="var(--cs-border)"
          strokeWidth="2"
        />

        {/* Electrode lead cables */}
        <path d="M210,122 C185,112 168,94 150,82" fill="none" stroke="#4A5568" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M210,122 C235,112 252,94 270,82" fill="none" stroke="#4A5568" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M210,144 C228,162 248,180 266,196" fill="none" stroke="#C4122F" strokeWidth="2.5" strokeLinecap="round" />

        {/* RA Electrode */}
        <circle cx="150" cy="82" r="14" fill="#FFFFFF" stroke="#0E1A2B" strokeWidth="2" />
        <circle cx="150" cy="82" r="5" fill="#0E1A2B" />
        <text x="112" y="64" fontSize="11" fontWeight="600" fill="currentColor">RA</text>

        {/* LA Electrode */}
        <circle cx="270" cy="82" r="14" fill="#FFFFFF" stroke="#0E1A2B" strokeWidth="2" />
        <circle cx="270" cy="82" r="5" fill="#0E1A2B" />
        <text x="288" y="64" fontSize="11" fontWeight="600" fill="currentColor">LA</text>

        {/* RL Reference Electrode */}
        <circle cx="266" cy="196" r="14" fill="#FFFFFF" stroke="#C4122F" strokeWidth="2" />
        <circle cx="266" cy="196" r="5" fill="#C4122F" />
        <text x="286" y="201" fontSize="11" fontWeight="600" fill="#C4122F">RL</text>

        {/* Central chest electronic module */}
        <rect x="176" y="106" width="68" height="44" rx="10" fill="#0E1A2B" />
        <rect x="182" y="112" width="56" height="32" rx="6" fill="#16263D" />
        {/* ECG waveform trace on central module */}
        <polyline
          points="188,128 197,128 201,122 205,134 210,117 215,137 219,128 232,128"
          fill="none"
          stroke="#C4122F"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-cs-muted">
        <div className="rounded-lg border border-cs-border bg-cs-bg px-3 py-2">
          <span className="block font-semibold text-cs-ink">AD8232 ECG</span>
          250 Hz single-lead + LO+/LO-
        </div>
        <div className="rounded-lg border border-cs-border bg-cs-bg px-3 py-2">
          <span className="block font-semibold text-cs-ink">MPU6050 IMU</span>
          50 Hz motion & fall telemetry
        </div>
      </div>
    </div>
  );
}
