import React from 'react';
import type { DataSourceType } from '@/lib/types';

const LABEL_MAP: Record<DataSourceType, { label: string; tone: string; dot?: string }> = {
  DIRECT_BLE_LIVE: {
    label: 'Direct BLE Live',
    tone: 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    dot: 'bg-emerald-600 animate-pulse',
  },
  FIREBASE_CLOUD_SYNC: {
    label: 'Firebase Cloud Sync',
    tone: 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    dot: 'bg-emerald-600',
  },
  HISTORICAL_RECORD: {
    label: 'Historical Record',
    tone: 'border-cs-border bg-cs-bg text-cs-ink',
  },
  DEMO_DATA: {
    label: 'DEMO DATA — SIMULATED DEVICE',
    tone: 'border-amber-500/40 bg-cs-warn text-amber-900 dark:text-amber-200',
  },
  DEVICE_OFFLINE: {
    label: 'Device Offline',
    tone: 'border-cs-border bg-cs-bg text-cs-muted',
  },
  UNAVAILABLE: {
    label: 'Unavailable',
    tone: 'border-cs-border bg-cs-bg text-cs-muted',
  },
};

export function SourceBadge({ source }: { source: DataSourceType }) {
  const cfg = LABEL_MAP[source];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${cfg.tone}`}>
      {cfg.dot && <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />}
      {cfg.label}
    </span>
  );
}

export function DisclaimerBanner() {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-cs-warn px-4 py-3 text-xs sm:text-sm text-cs-ink">
      <strong className="font-semibold">Monitoring Aid Only:</strong> CardioSense AI is a single-lead ECG and movement
      monitoring system. It is not a medical diagnostic device and never diagnoses heart disease or detects a heart attack.
    </div>
  );
}
