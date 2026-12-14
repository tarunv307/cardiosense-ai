import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { HeartModel } from './HeartModel';
import { WearableModel } from './WearableModel';
import { DataFlowParticles, EcgGraphGridPlane } from './EcgRibbon3D';
import { ChestDeviceVisual } from '../ChestDeviceVisual';
import { DisclaimerBanner } from '../SourceBadge';
import { canUseWebGL, isMobileViewport, prefersReducedMotion, useInView } from './webglSupport';

gsap.registerPlugin(ScrollTrigger);

interface StoryRigProps {
  stageRef: React.MutableRefObject<{ progress: number }>;
  activeSection: number;
  mobile: boolean;
}

function StoryScene({ stageRef, activeSection, mobile }: StoryRigProps) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const p = stageRef.current.progress;
    // Camera dolly & orbital framing across the 6 chapters
    const camX = Math.sin(p * Math.PI * 2) * (mobile ? 0.35 : 0.75);
    const camY = 0.25 - p * 0.2;
    const camZ = 4.6 - Math.sin(p * Math.PI) * 0.9;
    targetPos.set(camX, camY, camZ);
    camera.position.lerp(targetPos, 0.08);
    camera.lookAt(0, 0, 0);
  });

  const showHeart = activeSection === 0 || activeSection === 5;
  const showWearable = activeSection === 1 || activeSection === 4;
  const showFlow = activeSection === 2;
  const showEcgGrid = activeSection === 3 || activeSection === 5;

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 4]} intensity={1.5} />
      <pointLight position={[0, -0.5, 2.8]} color="#C4122F" intensity={showHeart || showEcgGrid ? 2.1 : 0.7} />

      <Suspense fallback={null}>
        {showHeart && (
          <HeartModel
            bpm={72}
            active
            scale={activeSection === 5 ? 0.72 : 0.98}
            position={activeSection === 5 ? [0, 0.48, 0] : [0, 0, 0]}
            mouseParallax={!mobile}
            glowIntensity={0.4}
          />
        )}
        {showWearable && (
          <WearableModel
            scale={mobile ? 0.72 : 0.9}
            showLabels={activeSection === 1}
            autoRotate={activeSection === 4}
          />
        )}
      </Suspense>

      <DataFlowParticles visible={showFlow} />
      <EcgGraphGridPlane visible={showEcgGrid} />
      {activeSection === 1 && !mobile && <OrbitControls enableZoom={false} enablePan={false} />}
    </>
  );
}

interface ScrollStoryProps {
  onReplayIntro: () => void;
}

const CHAPTERS = [
  {
    id: 'hero',
    kicker: '01 · Anatomical Telemetry',
    title: 'Your heart activity, understood.',
    body: 'CardioSense AI is a chest-worn, three-electrode single-lead ECG and movement system powered by ESP32-C3, AD8232, and MPU6050—delivering transparent waveforms without imaginary sensors.',
  },
  {
    id: 'wearable',
    kicker: '02 · Meet the Wearable',
    title: 'Three chest electrodes. One compact module.',
    body: 'Rotate the 3D chest unit to inspect the ESP32-C3 wireless MCU, AD8232 single-lead ECG front-end, MPU6050 6-axis IMU, 2000 mAh LiPo cell, and RA/LA/RL electrode leads. Chest-worn form factor only.',
  },
  {
    id: 'how-it-works',
    kicker: '03 · How It Works',
    title: 'Skin → Electrodes → AD8232 → ESP32-C3 → Mobile → Cloud',
    body: 'AD8232 samples chest potentials at 250 Hz on hardware-timed ADC1 with LO+/LO- lead-off checks. 25-sample BLE batches flow to the Android gateway and upload as 5-second UTC chunks—with Wi-Fi fallback.',
  },
  {
    id: 'intelligence',
    kicker: '04 · Signal Intelligence',
    title: 'DSP-first filtering before AI observations.',
    body: 'Every chunk passes through 0.5–40 Hz bandpass filtering, 50 Hz mains notch rejection, Signal Quality Index gating, and Pan-Tompkins R-peak detection. Noisy or lead-off segments never fabricate BPM.',
  },
  {
    id: 'connected-care',
    kicker: '05 · Connected Care',
    title: 'Fall detection with 15-second server-backed SOS.',
    body: 'When MPU6050 impact-plus-immobility triggers "Are you okay?", the server enforces the 15-second countdown so a disconnected phone cannot drop escalation—notifying verified caretakers and offering India 112 dialing.',
  },
  {
    id: 'cta',
    kicker: '06 · Monitor. Analyze. Alert. Care.',
    title: 'Ready for real-world cardiac monitoring.',
    body: 'Inspect live BLE telemetry, review PDF/CSV reports, and manage authorized caretakers from one unified medical-tech interface.',
  },
];

export function ScrollStoryExperience({ onReplayIntro }: ScrollStoryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageMountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef({ progress: 0 });

  const [activeSection, setActiveSection] = useState(0);
  const [webglOk, setWebglOk] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [email, setEmail] = useState('');
  const [registered, setRegistered] = useState(false);

  const inView = useInView(stageMountRef);

  useEffect(() => {
    setWebglOk(canUseWebGL());
    setReduced(prefersReducedMotion());
    setMobile(isMobileViewport());
  }, []);

  useEffect(() => {
    if (reduced || !containerRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          stageRef.current.progress = self.progress;
        },
      });

      CHAPTERS.forEach((ch, idx) => {
        const el = document.getElementById(`story-${ch.id}`);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActiveSection(idx),
          onEnterBack: () => setActiveSection(idx),
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={containerRef} className="relative mx-auto max-w-6xl px-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sticky 3D Stage */}
        <div className="lg:col-span-6 lg:order-2">
          <div
            ref={stageMountRef}
            className="lg:sticky lg:top-20 h-[340px] sm:h-[420px] lg:h-[520px] rounded-2xl border border-cs-border bg-[#0A111C] overflow-hidden relative shadow-sm"
          >
            {webglOk ? (
              <Canvas
                dpr={mobile ? [1, 1.5] : [1, 2]}
                frameloop={inView && !reduced ? 'always' : 'demand'}
                camera={{ position: [0, 0.25, 4.6], fov: 42 }}
              >
                <color attach="background" args={['#0A111C']} />
                <StoryScene stageRef={stageRef} activeSection={activeSection} mobile={mobile} />
              </Canvas>
            ) : (
              <div className="p-4 h-full flex items-center justify-center bg-cs-bg">
                <ChestDeviceVisual compact />
              </div>
            )}

            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/65 px-3 py-2 text-[11px] text-slate-200 backdrop-blur">
              <span>{CHAPTERS[activeSection]?.kicker}</span>
              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
              >
                <Play className="h-3 w-3" /> Replay Intro
              </button>
            </div>
          </div>
        </div>

        {/* Scroll Narrative Chapters */}
        <div className="lg:col-span-6 lg:order-1 space-y-12 sm:space-y-20 py-6 lg:py-10">
          {CHAPTERS.map((ch, idx) => (
            <section
              key={ch.id}
              id={`story-${ch.id}`}
              className={`min-h-[38vh] lg:min-h-[62vh] flex flex-col justify-center rounded-2xl border p-6 sm:p-8 transition-colors ${
                activeSection === idx
                  ? 'border-cs-ink/30 bg-cs-surface shadow-sm'
                  : 'border-cs-border bg-cs-surface/75'
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-cs-muted">{ch.kicker}</span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-cs-ink mt-2 leading-tight">
                {ch.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-cs-muted leading-relaxed">{ch.body}</p>

              {idx === 0 && (
                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                  <Link
                    to="/product"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-cs-ink px-6 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Explore Device <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/how-it-works"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-cs-border bg-cs-bg px-6 text-sm font-semibold text-cs-ink"
                  >
                    How It Works
                  </Link>
                </div>
              )}

              {idx === 1 && (
                <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-cs-ink">
                  <ShieldCheck className="h-4 w-4 text-cs-red" />
                  Drag the 3D chest module on desktop to inspect ESP32-C3, AD8232 & MPU6050 placement.
                </p>
              )}

              {idx === 5 && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Link
                      to="/dashboard"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-cs-ink px-6 text-sm font-semibold text-white"
                    >
                      Open Monitoring Dashboard
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-cs-border bg-cs-bg px-6 text-sm font-semibold text-cs-ink"
                    >
                      Sign In
                    </Link>
                  </div>

                  {registered ? (
                    <p className="rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                      Registered {email} for CardioSense AI hardware & APK updates.
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (email.trim()) setRegistered(true);
                      }}
                      className="flex flex-col sm:flex-row gap-2 pt-2"
                    >
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Early-access email"
                        className="min-h-[44px] flex-1 rounded-xl border border-cs-border bg-cs-bg px-4 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-xl bg-cs-red px-5 text-sm font-semibold text-white"
                      >
                        Notify Me
                      </button>
                    </form>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      <div className="py-8">
        <DisclaimerBanner />
      </div>
    </div>
  );
}
