import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';
import type { RecordingSummary } from '@/lib/types';

export function HealthInsightsPage() {
  const { idToken } = useCardio();
  const [recordings, setRecordings] = useState<RecordingSummary[]>([]);
  const [windowFilter, setWindowFilter] = useState<'24H' | '7D' | 'ALL'>('ALL');

  useEffect(() => {
    if (!idToken || !isApiConfigured()) return;
    apiFetch<{ recordings: RecordingSummary[] }>('/recordings', { token: idToken })
      .then((res) => setRecordings(res.recordings || []))
      .catch(() => setRecordings([]));
  }, [idToken]);

  const filtered = recordings.filter((r) => {
    if (windowFilter === 'ALL') return true;
    const ageH = (Date.now() - Date.parse(r.started_at_utc)) / 3600000;
    return windowFilter === '24H' ? ageH <= 24 : ageH <= 24 * 7;
  });

  const validBpms = filtered.map((r) => r.latest_bpm).filter((b): b is number => b !== null);
  const avgBpm = validBpms.length ? Math.round(validBpms.reduce((a, b) => a + b, 0) / validBpms.length) : null;
  const avgQuality = filtered.length
    ? Math.round(filtered.reduce((a, r) => a + (r.latest_signal_quality_score || 0), 0) / filtered.length)
    : null;

  const chartData = filtered
    .slice(0, 10)
    .reverse()
    .map((r) => ({
      session: new Date(r.started_at_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sqi: r.latest_signal_quality_score || 0,
      bpm: r.latest_bpm || 0,
    }));

  return (
    <DashboardShell title="Health Insights & Observations">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm text-cs-muted">
          Rule-based signal observations only. Uncertain or noisy recordings are never presented as clinical conclusions.
        </p>
        <div className="flex gap-2">
          {(['24H', '7D', 'ALL'] as const).map((w) => (
            <button
              key={w}
              onClick={() => setWindowFilter(w)}
              className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold border ${
                windowFilter === w ? 'bg-cs-ink text-white border-cs-ink' : 'bg-cs-surface border-cs-border text-cs-ink'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5">
          <p className="text-xs text-cs-muted">Average Observed BPM</p>
          <p className="font-numeric text-3xl font-bold mt-1">{avgBpm !== null ? `${avgBpm} BPM` : '—'}</p>
        </div>
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5">
          <p className="text-xs text-cs-muted">Mean Signal Quality</p>
          <p className="font-numeric text-3xl font-bold mt-1">{avgQuality !== null ? `${avgQuality}%` : '—'}</p>
        </div>
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5">
          <p className="text-xs text-cs-muted">Recorded Sessions</p>
          <p className="font-numeric text-3xl font-bold mt-1">{filtered.length}</p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
          <h2 className="font-display text-lg font-bold">Signal Quality & Observed BPM Across Sessions</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--cs-border)" />
                <XAxis dataKey="session" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="sqi" name="Signal Quality (%)" fill="#0E1A2B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="bpm" name="Observed BPM" fill="#C4122F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
        <h2 className="font-display text-lg font-bold">Session History</h2>
        {filtered.length === 0 ? (
          <p className="text-sm text-cs-muted">No recorded ECG sessions available for this time range.</p>
        ) : (
          <div className="divide-y divide-cs-border">
            {filtered.map((rec) => (
              <div key={rec.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-cs-ink">{rec.label}</p>
                  <p className="text-xs text-cs-muted">
                    {new Date(rec.started_at_utc).toLocaleString()} · Source: {rec.source}
                  </p>
                </div>
                <div className="flex items-center gap-4 font-numeric">
                  <span>{rec.latest_bpm !== null ? `${rec.latest_bpm} BPM` : 'BPM Unavailable'}</span>
                  <span className="text-xs rounded-full border border-cs-border px-2.5 py-1">
                    {rec.latest_signal_quality} ({rec.latest_signal_quality_score}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
