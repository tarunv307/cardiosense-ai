import React, { useEffect, useState } from 'react';
import { PhoneCall, ShieldAlert } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';
import type { SosEventItem } from '@/lib/types';

export function SosManagementPage() {
  const { idToken } = useCardio();
  const [activeSos, setActiveSos] = useState<SosEventItem | null>(null);
  const [history, setHistory] = useState<SosEventItem[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadHistory = async () => {
    if (!idToken || !isApiConfigured()) return;
    apiFetch<{ events: SosEventItem[] }>('/sos/history', { token: idToken })
      .then((r) => setHistory(r.events || []))
      .catch(() => null);
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idToken]);

  useEffect(() => {
    if (!activeSos || activeSos.status !== 'COUNTDOWN') return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeSos]);

  const triggerSos = async (type: 'MANUAL_SOS' | 'FALL_DETECTED') => {
    if (!idToken || !isApiConfigured()) {
      setFeedback('Backend SOS requires Firebase auth & VITE_API_URL. In an emergency, dial 112 immediately.');
      return;
    }
    try {
      const ev = await apiFetch<SosEventItem>('/sos/trigger', {
        method: 'POST',
        token: idToken,
        body: JSON.stringify({
          trigger_type: type,
          reason: type === 'FALL_DETECTED' ? 'Fall alert countdown initiated' : 'Manual SOS from web dashboard',
          countdown_seconds: 15,
        }),
      });
      setActiveSos(ev);
      setSecondsLeft(15);
      await loadHistory();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'SOS trigger failed');
    }
  };

  const cancelSos = async () => {
    if (!activeSos || !idToken) return;
    const updated = await apiFetch<SosEventItem>('/sos/cancel', {
      method: 'POST',
      token: idToken,
      body: JSON.stringify({ event_id: activeSos.id }),
    });
    setActiveSos(updated);
    setFeedback('SOS escalation cancelled.');
    await loadHistory();
  };

  return (
    <DashboardShell title="SOS & Fall Escalation">
      <section className="rounded-2xl border border-cs-red/30 bg-cs-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-cs-ink">15-Second Server-Backed SOS</h2>
            <p className="text-xs text-cs-muted">
              Escalates automatically after 15s even if the phone loses connection, notifying verified caretakers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => triggerSos('MANUAL_SOS')} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cs-red px-4 text-xs font-semibold text-white">
              <ShieldAlert className="h-4 w-4" /> Trigger Manual SOS
            </button>
            <button onClick={() => triggerSos('FALL_DETECTED')} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cs-border px-4 text-xs font-semibold">
              Simulate Fall Prompt
            </button>
            <a href="tel:112" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cs-border px-4 text-xs font-semibold">
              <PhoneCall className="h-4 w-4" /> Call 112 (India)
            </a>
          </div>
        </div>

        {activeSos && activeSos.status === 'COUNTDOWN' && (
          <div className="rounded-xl border border-cs-red bg-cs-warn p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-display text-lg font-bold">Are you okay?</p>
              <p className="text-sm text-cs-ink">
                Escalating to verified caretakers in <strong className="font-numeric">{secondsLeft}s</strong>...
              </p>
            </div>
            <button onClick={cancelSos} className="min-h-[48px] w-full sm:w-auto rounded-xl bg-cs-ink px-6 text-sm font-bold text-white">
              I AM OKAY — CANCEL SOS
            </button>
          </div>
        )}

        {feedback && <p className="text-xs text-cs-muted">{feedback}</p>}
      </section>

      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-3">
        <h2 className="font-display text-lg font-bold">SOS History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-cs-muted">No SOS events recorded.</p>
        ) : (
          <div className="space-y-3 text-xs">
            {history.map((ev) => (
              <div key={ev.id} className="rounded-xl border border-cs-border bg-cs-bg p-3 space-y-1">
                <p className="font-semibold">
                  {ev.trigger_type} — {ev.status} ({new Date(ev.triggered_at_utc).toLocaleString()})
                </p>
                {ev.delivery_log.map((d, idx) => (
                  <p key={idx} className="text-cs-muted">
                    {d.caretaker_name} via {d.channel}: <strong>{d.status}</strong> ({d.detail})
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
