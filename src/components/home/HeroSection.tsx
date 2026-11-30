'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { UI_COPY } from '@/lib/data/school-seed';

export function HeroSection() {
  const { lang } = usePreferences();
  const copy = UI_COPY[lang];

  return (
    <section
      aria-label="Jadavpur Vidyapith Hero Showcase"
      className="relative flex min-h-[92vh] w-full flex-col items-center justify-center overflow-hidden bg-[#12284B] text-white"
    >
      {/* Full-bleed Campus Photo Placeholder with Deep Ocean Editorial Overlay */}
      <div className="absolute inset-0">
        <SchoolImagePlaceholder
          placeholderId="HERO_MAIN_CAMPUS"
          variant="hero"
          priority
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12284B]/80 via-[#12284B]/55 to-[#12284B]/90"
        />
      </div>

      {/* Subtle Vertical Rotated Label along Left Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 -rotate-90 origin-center lg:block"
      >
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.35em] text-[#FFF8E7]/75">
          JADAVPUR VIDYAPITH / ESTD. 1957
        </span>
      </div>

      {/* Center Focal Stack */}
      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 pb-16 pt-32 text-center sm:pt-36">
        {/* Top Eyebrow flanked by architectural '+' markers */}
        <div className="flex w-full max-w-3xl items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#8CC1E9]">
          <span aria-hidden="true" className="hidden text-base font-light text-white/60 sm:inline">
            +
          </span>
          <span className="mx-auto">{copy.heroEyebrowTop}</span>
          <span aria-hidden="true" className="hidden text-base font-light text-white/60 sm:inline">
            +
          </span>
        </div>

        {/* Second Eyebrow */}
        <p className="mt-5 max-w-2xl text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FFF8E7]/90 sm:text-xs">
          {copy.heroEyebrowSub}
        </p>

        {/* Display Serif Headline */}
        <h1
          className={`mt-5 max-w-4xl font-editorial text-5xl font-semibold uppercase leading-[1.03] tracking-tight text-white drop-shadow-sm sm:text-7xl lg:text-[5.5rem] ${
            lang === 'bn' ? 'font-bengali normal-case tracking-normal' : ''
          }`}
        >
          {copy.heroHeadline}
        </h1>

        {/* Concise Subheadline */}
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/90 sm:text-base">
          {copy.heroSubheadline}
        </p>

        {/* Dual Primary/Secondary CTAs */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <a
            href="#tour"
            className="inline-flex items-center gap-3 rounded-xl bg-[#FFF8E7] px-7 py-3.5 text-sm font-bold text-[#12284B] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#8CC1E9]"
          >
            <span>{copy.ctaTour}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>

          <Link
            href="/portal"
            className="inline-flex items-center gap-3 rounded-xl border border-white/35 bg-[#12284B]/55 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8CC1E9] hover:bg-[#0055A0]"
          >
            <span>{copy.ctaPortal}</span>
            <ArrowUpRight className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
