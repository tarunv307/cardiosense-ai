'use client';

import React, { useEffect, useRef } from 'react';
import type { DataSourceType } from '@/lib/types';

interface EcgCanvasChartProps {
  bufferRef: React.MutableRefObject<number[]>;
  paused?: boolean;
  zoom?: number;
  leadOffActive?: boolean;
  source: DataSourceType;
  height?: number;
}

export function EcgCanvasChart({
  bufferRef,
  paused = false,
  zoom = 1,
  leadOffActive = false,
  source,
  height = 260,
}: EcgCanvasChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frozenRef = useRef<number[]>([]);

  useEffect(() => {
    if (paused) {
      frozenRef.current = [...bufferRef.current];
    }
  }, [paused, bufferRef]);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.max(300, Math.floor(rect.width * dpr));
        const targetH = Math.floor(height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const isDark = document.documentElement.classList.contains('dark');

          // Crisp medical ECG paper background
          ctx.fillStyle = isDark ? '#111C2D' : '#FFFFFF';
          ctx.fillRect(0, 0, w, h);

          const minor = 10 * dpr;
          const major = minor * 5;

          ctx.lineWidth = 1;
          ctx.strokeStyle = isDark ? 'rgba(246, 213, 213, 0.12)' : 'rgba(246, 213, 213, 0.75)';
          ctx.beginPath();
          for (let x = 0; x < w; x += minor) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
          }
          for (let y = 0; y < h; y += minor) {
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
          }
          ctx.stroke();

          ctx.strokeStyle = isDark ? 'rgba(246, 213, 213, 0.25)' : '#F6D5D5';
          ctx.lineWidth = 1.25 * dpr;
          ctx.beginPath();
          for (let x = 0; x < w; x += major) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
          }
          for (let y = 0; y < h; y += major) {
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
          }
          ctx.stroke();

          const samples = paused ? frozenRef.current : bufferRef.current;
          const visibleCount = Math.max(250, Math.floor(1250 / zoom));
          const slice = samples.slice(-visibleCount);

          if (slice.length > 2 && !leadOffActive && source !== 'DEVICE_OFFLINE' && source !== 'UNAVAILABLE') {
            ctx.strokeStyle = '#C4122F';
            ctx.lineWidth = 2 * dpr;
            ctx.lineJoin = 'round';
            ctx.beginPath();

            const midY = h * 0.56;
            const scaleY = (h * 0.36) / 1100;
            for (let i = 0; i < slice.length; i++) {
              const x = (i / (visibleCount - 1)) * w;
              const centered = slice[i] - 2048;
              const y = Math.max(6 * dpr, Math.min(h - 6 * dpr, midY - centered * scaleY));
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [bufferRef, paused, zoom, leadOffActive, source, height]);

  const noSignal = source === 'DEVICE_OFFLINE' || source === 'UNAVAILABLE';

  return (
    <div className="relative overflow-hidden rounded-xl border border-cs-border bg-white dark:bg-[#111C2D]">
      <canvas
        ref={canvasRef}
        style={{ height: `${height}px` }}
        className="block w-full"
        aria-label="Single-lead ECG waveform on medical graph paper"
      />
      {(leadOffActive || noSignal) && (
        <div className="absolute inset-0 flex items-center justify-center bg-cs-bg/80 backdrop-blur-[1px] p-4 text-center">
          <div className="rounded-xl border border-cs-border bg-cs-surface px-4 py-3 shadow-sm">
            <p className="font-display text-sm font-semibold text-cs-ink">
              {leadOffActive
                ? 'ELECTRODE LEAD-OFF DETECTED'
                : source === 'UNAVAILABLE'
                ? 'DEVICE DATA UNAVAILABLE'
                : 'DEVICE NOT CONNECTED'}
            </p>
            <p className="mt-1 text-xs text-cs-muted">
              {leadOffActive
                ? 'Re-seat the RA, LA, or RL chest electrodes on skin.'
                : 'Pair your ESP32-C3 chest module via BLE or sync from Android app.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
