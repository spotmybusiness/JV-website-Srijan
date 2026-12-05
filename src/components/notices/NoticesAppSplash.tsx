'use client';

import { useEffect, useState } from 'react';
import { isRunningStandalone } from '@/lib/notifications/client';

const SPLASH_SESSION_KEY = 'jv_notices_splash_shown';

export function NoticesAppSplash() {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const launchedAsPwa = params.get('source') === 'pwa';
    const standalone = isRunningStandalone();

    if (!standalone && !launchedAsPwa) {
      return;
    }

    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        return;
      }
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Proceed even if sessionStorage is restricted
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdDurationMs = reducedMotion ? 220 : 880;
    const fadeDurationMs = reducedMotion ? 80 : 280;

    let fadeTimer = 0;
    let closeTimer = 0;

    const showTimer = window.setTimeout(() => {
      setVisible(true);
      fadeTimer = window.setTimeout(() => {
        setFadingOut(true);
        closeTimer = window.setTimeout(() => {
          setVisible(false);
        }, fadeDurationMs);
      }, holdDurationMs);
    }, 0);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Opening Jadavpur Vidyapith Notices"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-gradient-to-b from-[#12284B] via-[#12284B] to-[#0055A0] px-6 text-center text-white transition-opacity duration-300 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-[#F5E6C4]/70 bg-white p-3 shadow-[0_20px_60px_rgba(0,0,0,0.45)] sm:h-40 sm:w-40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pwa/notices-splash-crest.png?v=2"
          alt="Jadavpur Vidyapith Crest"
          className="h-full w-full object-contain"
        />
      </div>

      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.26em] text-[#8CC1E9]">
        ESTD. 1957 • KOLKATA
      </p>
      <h2 className="mt-1.5 font-editorial text-2xl font-bold tracking-wide text-white sm:text-3xl">
        Jadavpur Vidyapith
      </h2>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFF8E7]/85">
        Official Bilingual Notice Board
      </p>
    </div>
  );
}
