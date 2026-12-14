import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointMaterial, Points, useProgress } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { HeartModel } from './HeartModel';
import { buildEcgCurvePoints } from './EcgRibbon3D';
import { canUseWebGL, isMobileViewport, prefersReducedMotion } from './webglSupport';

interface CinematicIntroProps {
  onComplete: () => void;
}

function IntroParticles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.03;
    }
  });

  return (
    <Points ref={ref} positions={positions} stride={3} frustumCulled={false}>
      <PointMaterial transparent color="#F6D5D5" size={0.045} sizeAttenuation depthWrite={false} opacity={0.55} />
    </Points>
  );
}

function IntroEcgTrace({ progressRef }: { progressRef: React.MutableRefObject<{ draw: number; glow: number }> }) {
  const pts = useMemo(() => buildEcgCurvePoints(8.4, 3, -0.45, 1.35), []);
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const flat = new Float32Array(pts.length * 3);
    pts.forEach((p, idx) => {
      flat[idx * 3] = p[0];
      flat[idx * 3 + 1] = p[1];
      flat[idx * 3 + 2] = p[2];
    });
    g.setAttribute('position', new THREE.BufferAttribute(flat, 3));
    g.setDrawRange(0, 0);
    return g;
  }, [pts]);

  const lineObj = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({ color: '#C4122F', transparent: true, opacity: 0.95 });
    return new THREE.Line(geom, mat);
  }, [geom]);

  useFrame(() => {
    const count = Math.floor(progressRef.current.draw * pts.length);
    geom.setDrawRange(0, Math.max(0, count));
  });

  return <primitive object={lineObj} />;
}

function IntroCameraRig({
  stateRef,
}: {
  stateRef: React.MutableRefObject<{ camZ: number; camY: number; glow: number; heartScale: number }>;
}) {
  const { camera } = useThree();
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    camera.position.set(0, stateRef.current.camY, stateRef.current.camZ);
    camera.lookAt(0, 0, 0);
    if (lightRef.current) {
      lightRef.current.intensity = stateRef.current.glow;
    }
  });

  return <pointLight ref={lightRef} position={[0, -0.3, 2.5]} color="#C4122F" intensity={0.2} distance={12} />;
}

export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const { progress, active } = useProgress();
  const [webgl] = useState(() => canUseWebGL());
  const mobile = useMemo(() => isMobileViewport(), []);

  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const animStateRef = useRef({ camZ: 12.0, camY: 0.4, glow: 0.2, heartScale: 0.9, draw: 0 });

  useEffect(() => {
    if (prefersReducedMotion() || !webgl) {
      onComplete();
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
    };
    window.addEventListener('keydown', onKey);

    const tl = gsap.timeline({
      onComplete: () => {
        onComplete();
      },
    });

    tl.to(animStateRef.current, { camZ: 3.6, camY: 0.1, duration: 2.3, ease: 'power2.inOut' }, 0.2)
      .to(animStateRef.current, { draw: 1, glow: 3.4, duration: 1.9, ease: 'power1.inOut' }, 2.0)
      .fromTo(
        titleRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' },
        3.5
      )
      .to(animStateRef.current, { camZ: 6.8, glow: 1.4, duration: 1.0, ease: 'power2.in' }, 5.0)
      .to(overlayRef.current, { opacity: 0, duration: 0.7, ease: 'power2.out' }, 5.5);

    return () => {
      window.removeEventListener('keydown', onKey);
      tl.kill();
    };
  }, [onComplete, webgl]);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="CardioSense AI Cinematic Intro"
      className="fixed inset-0 z-50 bg-[#05080E] text-white flex flex-col items-center justify-center overflow-hidden"
    >
      <div className="absolute inset-0">
        {webgl && (
          <Canvas dpr={mobile ? [1, 1.5] : [1, 2]} camera={{ position: [0, 0.4, 12], fov: 42 }}>
            <color attach="background" args={['#05080E']} />
            <ambientLight intensity={0.45} />
            <directionalLight position={[3, 4, 4]} intensity={1.3} />
            <IntroCameraRig stateRef={animStateRef} />
            <IntroParticles count={mobile ? 110 : 280} />
            <Suspense fallback={null}>
              <HeartModel bpm={72} active scale={0.95} glowIntensity={0.45} />
            </Suspense>
            <IntroEcgTrace progressRef={animStateRef} />
          </Canvas>
        )}
      </div>

      {/* Loading progress indicator */}
      {active && progress < 100 && (
        <div className="relative z-10 mb-6 rounded-full border border-white/15 bg-black/60 px-4 py-1.5 text-xs font-medium tracking-wide text-slate-200">
          Loading 3D Cardiac Scene… {Math.round(progress)}%
        </div>
      )}

      {/* Title & Tagline Reveal */}
      <div
        ref={titleRef}
        style={{ opacity: 0 }}
        className="relative z-10 pointer-events-none text-center px-6 mt-44 sm:mt-52"
      >
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white">
          CardioSense <span className="text-[#C4122F]">AI</span>
        </h1>
        <p className="mt-2 text-sm sm:text-lg tracking-[0.22em] uppercase text-slate-200">
          Monitor. Analyze. Alert. Care.
        </p>
      </div>

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute top-5 right-5 z-20 min-h-[44px] rounded-full border border-white/25 bg-black/60 px-5 text-xs font-semibold text-white backdrop-blur hover:bg-white/15"
      >
        Skip Intro
      </button>
    </div>
  );
}
