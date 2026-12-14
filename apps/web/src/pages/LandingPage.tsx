import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navbar, Footer } from '@/components/Navbar';
import { ChestDeviceVisual } from '@/components/ChestDeviceVisual';
import { prefersReducedMotion } from '@/components/three/webglSupport';

const CinematicIntro = lazy(() =>
  import('@/components/three/CinematicIntro').then((m) => ({ default: m.CinematicIntro }))
);
const ScrollStoryExperience = lazy(() =>
  import('@/components/three/ScrollStoryExperience').then((m) => ({ default: m.ScrollStoryExperience }))
);

const INTRO_SESSION_KEY = 'cardiosense-intro-seen';

export function LandingPage() {
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (prefersReducedMotion()) return;
    const seen = window.sessionStorage.getItem(INTRO_SESSION_KEY);
    if (!seen) {
      setShowIntro(true);
    }
  }, []);

  const handleIntroComplete = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink">
      {showIntro && (
        <Suspense fallback={null}>
          <CinematicIntro onComplete={handleIntroComplete} />
        </Suspense>
      )}

      <Navbar />

      <main className="pt-4">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-4">
                <h1 className="font-display text-4xl font-bold">Your heart activity, understood.</h1>
                <p className="text-cs-muted">Loading interactive 3D cardiac & wearable experience...</p>
              </div>
              <ChestDeviceVisual />
            </div>
          }
        >
          <ScrollStoryExperience onReplayIntro={handleReplayIntro} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
