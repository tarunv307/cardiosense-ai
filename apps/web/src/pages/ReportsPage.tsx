import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { API_BASE, apiFetch, isApiConfigured } from '@/lib/api';

interface ReportRow {
  report_id: string;
  device_id: string;
  label: string;
  started_at_utc: string;
  source: string;
  total_samples: number;
  bpm: number | null;
  signal_quality: string;
  signal_quality_score: number;
  alert_count: number;
}

export function ReportsPage() {
  const { idToken } = useCardio();
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (!idToken || !isApiConfigured()) return;
    const q = new URLSearchParams();
    if (startDate) q.set('start_date', startDate);
    if (endDate) q.set('end_date', endDate);
    apiFetch<{ reports: ReportRow[] }>(`/reports?${q.toString()}`, { token: idToken })
      .then((res) => setReports(res.reports || []))
      .catch(() => setReports([]));
  }, [idToken, startDate, endDate]);

  const downloadFile = async (reportId: string, format: 'pdf' | 'csv') => {
    if (!API_BASE || !idToken) return;
    const res = await fetch(`${API_BASE}/reports/${reportId}/${format}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cardiosense-${reportId}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell title="ECG Reports & Exports">
      <div className="rounded-2xl border border-cs-border bg-cs-surface p-4 flex flex-wrap items-end gap-4">
        <label className="text-xs space-y-1">
          <span className="font-medium text-cs-muted">From Date</span>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="min-h-[44px] block rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
        </label>
        <label className="text-xs space-y-1">
          <span className="font-medium text-cs-muted">To Date</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="min-h-[44px] block rounded-xl border border-cs-border bg-cs-bg px-3 text-sm" />
        </label>
      </div>

      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5">
        {reports.length === 0 ? (
          <p className="text-sm text-cs-muted">No synced ECG reports available.</p>
        ) : (
          <div className="divide-y divide-cs-border">
            {reports.map((r) => (
              <div key={r.report_id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-display font-bold text-cs-ink">{r.label}</p>
                  <p className="text-xs text-cs-muted">
                    {new Date(r.started_at_utc).toLocaleString()} · {r.total_samples} samples · BPM: {r.bpm ?? 'Unavailable'} · SQI: {r.signal_quality} ({r.signal_quality_score}%)
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => downloadFile(r.report_id, 'pdf')} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-cs-ink px-4 text-xs font-semibold text-white">
                    <Download className="h-4 w-4" /> PDF
                  </button>
                  <button onClick={() => downloadFile(r.report_id, 'csv')} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-cs-border px-4 text-xs font-semibold">
                    <Download className="h-4 w-4" /> CSV
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
