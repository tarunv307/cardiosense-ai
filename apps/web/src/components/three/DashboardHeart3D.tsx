import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { HeartModel } from './HeartModel';
import { canUseWebGL, prefersReducedMotion, useInView } from './webglSupport';
import { SourceBadge } from '../SourceBadge';
import type { DataSourceType } from '@/lib/types';

interface DashboardHeart3DProps {
  bpm: number | null;
  source: DataSourceType;
  connected: boolean;
}

export function DashboardHeart3D({ bpm, source, connected }: DashboardHeart3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef);
  const [webglOk, setWebglOk] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setWebglOk(canUseWebGL());
    setReduced(prefersReducedMotion());
  }, []);

  const validPulse = connected && bpm !== null && bpm > 0 && !reduced;

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-cs-border bg-cs-surface p-4 flex flex-col justify-between gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">3D Cardiac Rhythm Visual</p>
          <p className="font-numeric text-lg font-bold text-cs-ink">
            {bpm !== null ? `${bpm} BPM` : 'No Live BPM'}
          </p>
        </div>
        <SourceBadge source={source} />
      </div>

      <div className="h-44 w-full rounded-xl border border-cs-border bg-[#0A111C] overflow-hidden relative">
        {webglOk ? (
          <Canvas
            dpr={[1, 2]}
            frameloop={inView ? 'always' : 'never'}
            camera={{ position: [0, 0.15, 3.1], fov: 40 }}
          >
            <ambientLight intensity={0.75} />
            <directionalLight position={[2, 3, 3]} intensity={1.6} />
            <pointLight position={[0, -0.5, 2]} color="#C4122F" intensity={validPulse ? 2.2 : 0.6} />
            <Suspense fallback={null}>
              <HeartModel
                bpm={validPulse ? bpm : null}
                active={validPulse}
                scale={0.82}
                glowIntensity={validPulse ? 0.45 : 0.1}
              />
            </Suspense>
          </Canvas>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-300">
            Static fallback (WebGL unavailable)
          </div>
        )}
      </div>

      <p className="text-[11px] font-medium text-cs-muted">
        Illustration — not user&apos;s actual heart image.
      </p>
    </div>
  );
}
