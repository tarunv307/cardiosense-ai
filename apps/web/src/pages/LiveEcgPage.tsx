import React, { useState } from 'react';
import { Download, Pause, Play, Save, ZoomIn, ZoomOut } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { EcgCanvasChart } from '@/components/EcgCanvasChart';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';

export function LiveEcgPage() {
  const { telemetry, ecgBufferRef, capturedBufferRef, idToken } = useCardio();
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [capturing30s, setCapturing30s] = useState(false);

  const start30sCapture = () => {
    capturedBufferRef.current = [];
    setCapturing30s(true);
    setStatusMsg('Capturing 30-second ECG strip (7,500 samples @ 250 Hz)...');
    window.setTimeout(() => {
      setCapturing30s(false);
      setStatusMsg(`30-second capture ready (${capturedBufferRef.current.length} samples buffered).`);
    }, 30000);
  };

  const handleSaveRecording = async () => {
    const samples = [...capturedBufferRef.current];
    if (samples.length < 250) {
      setStatusMsg('Capture at least 1 second (250 samples) of valid ECG before saving.');
      return;
    }
    if (!idToken || !isApiConfigured()) {
      setStatusMsg('Sign in with Firebase and configure VITE_API_URL to save to cloud backend.');
      return;
    }
    try {
      const deviceId = telemetry.deviceId || 'web-ble-device';
      await apiFetch('/devices/register', {
        method: 'POST',
        token: idToken,
        body: JSON.stringify({ device_id: deviceId, name: 'CardioSense Chest Module' }),
      }).catch(() => null);

      const rec = await apiFetch<{ id: string }>('/recordings', {
        method: 'POST',
        token: idToken,
        body: JSON.stringify({
          device_id: deviceId,
          label: `Live Capture (${new Date().toLocaleTimeString()})`,
          source: telemetry.source,
        }),
      });
      await apiFetch(`/recordings/${rec.id}/chunks`, {
        method: 'POST',
        token: idToken,
        body: JSON.stringify({
          device_id: deviceId,
          sequence_number: 0,
          start_timestamp_utc: new Date().toISOString(),
          sample_rate_hz: 250,
          samples_raw_adc: samples.slice(-7500),
          lead_off_active: telemetry.leadOffActive,
          battery_pct: telemetry.batteryPct,
          source: telemetry.source,
        }),
      });
      setStatusMsg(`Saved recording ${rec.id} to cloud backend.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save recording');
    }
  };

  const handleExportCsv = () => {
    const samples = capturedBufferRef.current.length > 0 ? capturedBufferRef.current : ecgBufferRef.current;
    if (samples.length === 0) {
      setStatusMsg('No ECG samples buffered to export.');
      return;
    }
    const lines = ['sample_index,time_sec,raw_adc,centered_mv'];
    samples.forEach((adc, i) => {
      const mv = ((adc - 2048) * (3300 / 4095)).toFixed(3);
      lines.push(`${i},${(i / 250).toFixed(4)},${adc},${mv}`);
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cardiosense-ecg-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell title="Live ECG Monitor">
      <div className="rounded-2xl border border-cs-border bg-cs-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs text-cs-muted">Calculated BPM</p>
              <p className="font-numeric text-3xl font-bold">{telemetry.bpm !== null ? telemetry.bpm : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-cs-muted">Signal Quality</p>
              <p className="font-numeric text-lg font-semibold">
                {telemetry.signalQuality}
                {telemetry.signalQualityScore !== null ? ` (${telemetry.signalQualityScore}%)` : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-cs-muted">Last Timestamp (UTC)</p>
              <p className="font-numeric text-xs font-medium">
                {telemetry.lastReceivedUtc ? telemetry.lastReceivedUtc : 'Unavailable'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => setPaused((p) => !p)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-cs-border px-3.5 text-xs font-semibold hover:bg-cs-bg">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.5).toFixed(1))))} aria-label="Zoom out" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-cs-border px-3 text-xs font-semibold hover:bg-cs-bg">
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="inline-flex min-h-[44px] items-center px-2 text-xs font-numeric font-semibold">{zoom}x</span>
            <button onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))} aria-label="Zoom in" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-cs-border px-3 text-xs font-semibold hover:bg-cs-bg">
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        <EcgCanvasChart bufferRef={ecgBufferRef} paused={paused} zoom={zoom} leadOffActive={telemetry.leadOffActive} source={telemetry.source} height={320} />

        <div className="flex flex-wrap gap-2 pt-1">
          <button onClick={start30sCapture} disabled={capturing30s || !telemetry.connected} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cs-ink px-4 text-xs font-semibold text-white disabled:opacity-50">
            {capturing30s ? 'Capturing 30s...' : '30-Second Capture'}
          </button>
          <button onClick={handleSaveRecording} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cs-border px-4 text-xs font-semibold hover:bg-cs-bg">
            <Save className="h-4 w-4" /> Save Recording
          </button>
          <button onClick={handleExportCsv} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cs-border px-4 text-xs font-semibold hover:bg-cs-bg">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>

        {statusMsg && <p className="rounded-xl border border-cs-border bg-cs-bg px-3 py-2 text-xs text-cs-ink">{statusMsg}</p>}
      </div>
    </DashboardShell>
  );
}
