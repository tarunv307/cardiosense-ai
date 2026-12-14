import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardShell } from '@/components/DashboardShell';
import { EcgCanvasChart } from '@/components/EcgCanvasChart';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';
import type { AlertItem, CaretakerItem, RecordingSummary } from '@/lib/types';

const DashboardHeart3D = lazy(() =>
  import('@/components/three/DashboardHeart3D').then((m) => ({ default: m.DashboardHeart3D }))
);

export function DashboardOverviewPage() {
  const { telemetry, ecgBufferRef, idToken } = useCardio();
  const [recordings, setRecordings] = useState<RecordingSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [caretakers, setCaretakers] = useState<CaretakerItem[]>([]);

  useEffect(() => {
    if (!idToken || !isApiConfigured()) return;
    Promise.all([
      apiFetch<{ recordings: RecordingSummary[] }>('/recordings', { token: idToken }).catch(() => ({ recordings: [] })),
      apiFetch<{ alerts: AlertItem[] }>('/alerts', { token: idToken }).catch(() => ({ alerts: [] })),
      apiFetch<{ caretakers: CaretakerItem[] }>('/caretakers', { token: idToken }).catch(() => ({ caretakers: [] })),
    ]).then(([r, a, c]) => {
      setRecordings(r.recordings || []);
      setAlerts(a.alerts || []);
      setCaretakers(c.caretakers || []);
    });
  }, [idToken]);

  const metrics = [
    {
      label: 'Heart Rate',
      value: telemetry.bpm !== null ? `${telemetry.bpm} BPM` : '—',
      sub: telemetry.connected ? 'From ECG R-peaks' : 'Waiting for valid ECG',
    },
    {
      label: 'Signal Quality',
      value:
        telemetry.signalQualityScore !== null
          ? `${telemetry.signalQuality} (${telemetry.signalQualityScore}%)`
          : telemetry.signalQuality,
      sub: telemetry.leadOffActive ? 'Electrode lead-off' : 'AD8232 LO+/LO- monitored',
    },
    {
      label: 'Movement State',
      value: telemetry.motionState.replace(/_/g, ' '),
      sub: 'MPU6050 50 Hz IMU',
    },
    {
      label: 'Battery',
      value: telemetry.batteryPct !== null ? `${telemetry.batteryPct}%` : 'Unavailable',
      sub: telemetry.batteryPct !== null ? 'Reported by firmware' : 'Not reported by firmware',
    },
  ];

  const trendData = recordings
    .filter((r) => r.latest_bpm !== null)
    .slice(0, 12)
    .reverse()
    .map((r) => ({
      time: new Date(r.started_at_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      bpm: r.latest_bpm,
    }));

  const activeCaretakers = caretakers.filter((c) => c.verified && !c.revoked);

  return (
    <DashboardShell title="Monitoring Overview">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl border border-cs-border bg-cs-surface p-4">
            <p className="text-xs font-medium text-cs-muted">{m.label}</p>
            <p className="font-numeric text-xl sm:text-2xl font-bold mt-1 text-cs-ink">{m.value}</p>
            <p className="text-xs text-cs-muted mt-1">{m.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-cs-border bg-cs-surface p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Single-Lead Chest ECG</h2>
              <p className="text-xs text-cs-muted">
                Device: {telemetry.deviceId || 'None'} · Last packet:{' '}
                {telemetry.lastReceivedUtc ? new Date(telemetry.lastReceivedUtc).toLocaleTimeString() : 'Never'} ·
                Duration: {telemetry.recordingDurationSec}s
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/dashboard/device"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-cs-border px-4 text-xs font-semibold hover:bg-cs-bg"
              >
                Device Setup
              </Link>
              <Link
                to="/dashboard/live-ecg"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-cs-ink px-4 text-xs font-semibold text-white hover:opacity-90"
              >
                Full Live View
              </Link>
            </div>
          </div>

          <EcgCanvasChart
            bufferRef={ecgBufferRef}
            leadOffActive={telemetry.leadOffActive}
            source={telemetry.source}
            height={240}
          />
        </div>

        <div className="lg:col-span-4">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 h-full flex items-center justify-center text-xs text-cs-muted">
                Loading 3D heart illustration...
              </div>
            }
          >
            <DashboardHeart3D bpm={telemetry.bpm} source={telemetry.source} connected={telemetry.connected} />
          </Suspense>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Historical BPM Trend</h3>
            <Link to="/dashboard/health-insights" className="text-xs font-semibold underline">
              Details
            </Link>
          </div>
          {trendData.length === 0 ? (
            <p className="text-xs text-cs-muted">No synced recordings yet. Connect hardware or sync from Android.</p>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--cs-border)" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} width={32} />
                  <Tooltip />
                  <Area type="monotone" dataKey="bpm" stroke="#C4122F" fill="#F6D5D5" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Recent Alerts</h3>
            <Link to="/dashboard/alerts" className="text-xs font-semibold underline">
              All Alerts
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-cs-muted">No threshold, lead-off, or fall alerts recorded.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {alerts.slice(0, 4).map((a) => (
                <li key={a.id} className="rounded-lg border border-cs-border bg-cs-bg p-2.5">
                  <p className="font-semibold text-cs-ink">{a.title}</p>
                  <p className="text-cs-muted mt-0.5">{a.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Authorized Caretakers</h3>
            <Link to="/dashboard/caretakers" className="text-xs font-semibold underline">
              Manage
            </Link>
          </div>
          <p className="font-numeric text-2xl font-bold">{activeCaretakers.length} Active</p>
          <p className="text-xs text-cs-muted">
            {activeCaretakers.length > 0
              ? `Verified contacts: ${activeCaretakers.map((c) => c.name).join(', ')}`
              : 'No verified caretakers registered yet. Add one for SOS escalation.'}
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
