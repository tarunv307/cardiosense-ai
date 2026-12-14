import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';
import type { AlertItem } from '@/lib/types';

export function AlertsPage() {
  const { idToken } = useCardio();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [highBpm, setHighBpm] = useState(110);
  const [lowBpm, setLowBpm] = useState(45);
  const [minSq, setMinSq] = useState(50);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!idToken || !isApiConfigured()) return;
    apiFetch<{ alerts: AlertItem[] }>('/alerts', { token: idToken })
      .then((r) => setAlerts(r.alerts || []))
      .catch(() => null);
    apiFetch<{ high_resting_bpm: number; low_resting_bpm: number; min_signal_quality_score: number }>(
      '/alerts/thresholds',
      { token: idToken }
    )
      .then((t) => {
        setHighBpm(t.high_resting_bpm);
        setLowBpm(t.low_resting_bpm);
        setMinSq(t.min_signal_quality_score);
      })
      .catch(() => null);
  }, [idToken]);

  const saveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken || !isApiConfigured()) {
      setFeedback('Sign in and connect backend API to save thresholds.');
      return;
    }
    try {
      await apiFetch('/alerts/thresholds', {
        method: 'PUT',
        token: idToken,
        body: JSON.stringify({
          high_resting_bpm: highBpm,
          low_resting_bpm: lowBpm,
          min_signal_quality_score: minSq,
          fall_detection_enabled: true,
        }),
      });
      setFeedback('Alert thresholds updated.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update thresholds');
    }
  };

  return (
    <DashboardShell title="Alerts & Thresholds">
      <div className="flex justify-end">
        <Link to="/dashboard/sos" className="inline-flex min-h-[44px] items-center rounded-xl bg-cs-red px-4 text-xs font-semibold text-white">
          Open SOS Management
        </Link>
      </div>

      <form onSubmit={saveThresholds} className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-4">
        <h2 className="font-display text-lg font-bold">Configurable Thresholds</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs space-y-1">
            <span className="font-medium text-cs-muted">High Resting BPM</span>
            <input type="number" min={70} max={200} value={highBpm} onChange={(e) => setHighBpm(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm font-numeric" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium text-cs-muted">Low Resting BPM</span>
            <input type="number" min={30} max={80} value={lowBpm} onChange={(e) => setLowBpm(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm font-numeric" />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium text-cs-muted">Min Signal Quality (%)</span>
            <input type="number" min={10} max={95} value={minSq} onChange={(e) => setMinSq(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-cs-border bg-cs-bg px-3 text-sm font-numeric" />
          </label>
        </div>
        <button type="submit" className="min-h-[44px] rounded-xl bg-cs-ink px-5 text-xs font-semibold text-white">
          Save Thresholds
        </button>
        {feedback && <p className="text-xs text-cs-muted">{feedback}</p>}
      </form>

      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
        <h2 className="font-display text-lg font-bold">Alert Log</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-cs-muted">No alerts recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div key={a.id} className="rounded-xl border border-cs-border bg-cs-bg p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-cs-ink">{a.title}</span>
                  <span className="font-numeric text-cs-muted">{new Date(a.created_at_utc).toLocaleString()}</span>
                </div>
                <p className="text-cs-muted mt-1">{a.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
