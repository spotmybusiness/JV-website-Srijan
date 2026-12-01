'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { UI_COPY } from '@/lib/data/school-seed';
import { HERO_SLIDESHOW_IMAGES } from '@/lib/media/placeholders';
import { cn } from '@/lib/utils';

export function HeroSection() {
  const { lang } = usePreferences();
  const copy = UI_COPY[lang];
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || HERO_SLIDESHOW_IMAGES.length <= 1) {
      return;
    }

    const timerId = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDESHOW_IMAGES.length);
    }, 4800);

    return () => window.clearInterval(timerId);
  }, []);

  return (
    <section
      aria-label="Jadavpur Vidyapith Hero Showcase"
      className="relative flex min-h-[92vh] w-full flex-col items-center justify-center overflow-hidden bg-[#12284B] text-white"
    >
      {/* Full-bleed 7-Banner Slideshow Background with Deep Ocean Editorial Overlay */}
      <div className="absolute inset-0">
        {HERO_SLIDESHOW_IMAGES.map((slide, idx) => {
          const isActive = idx === activeSlide;
          return (
            <div
              key={slide.src}
              aria-hidden={!isActive}
              className={cn(
                'absolute inset-0 transition-opacity duration-1000 ease-in-out',
                isActive ? 'opacity-100' : 'opacity-0'
              )}
            >
              <Image
                src={slide.src}
                alt={lang === 'bn' ? slide.altBn : slide.altEn}
                fill
                unoptimized
                priority={idx === 0}
                className={cn(
                  'object-cover object-center transition-transform duration-[5000ms] ease-out',
                  isActive ? 'scale-105' : 'scale-100'
                )}
              />
            </div>
          );
        })}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12284B]/60 via-[#12284B]/30 to-[#12284B]/65"
        />
      </div>

      {/* Subtle Vertical Rotated Label along Left Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 -rotate-90 origin-center lg:block"
      >
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.35em] text-[#FFF8E7]/80">
          JADAVPUR VIDYAPITH / ESTD. 1957
        </span>
      </div>

      {/* Center Focal Stack with Opaque Backdrop Card */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-14 pt-32 sm:px-6 sm:pt-36">
        <div className="flex flex-col items-center rounded-3xl border border-white/20 bg-[#12284B]/30 px-6 py-8 text-center shadow-2xl backdrop-blur-[1px] sm:px-12 sm:py-10">
          {/* Top Eyebrow flanked by architectural '+' markers */}
          <div className="flex w-full max-w-2xl items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#8CC1E9]">
            <span aria-hidden="true" className="hidden text-base font-light text-white/60 sm:inline">
              
            </span>
            <span className="mx-auto">{copy.heroEyebrowTop}</span>
            <span aria-hidden="true" className="hidden text-base font-light text-white/60 sm:inline">
              
            </span>
          </div>

          {/* Second Eyebrow */}
          <p className="mt-4 max-w-2xl text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFF8E7]/95 sm:text-xs">
            {copy.heroEyebrowSub}
          </p>

          {/* Display Serif Title: Jadavpur Vidyapith */}
          <h1
            className={`mt-4 max-w-4xl font-editorial text-4xl font-bold leading-[1.06] tracking-tight text-white drop-shadow-md sm:text-6xl lg:text-7xl ${
              lang === 'bn' ? 'font-bengali tracking-normal' : ''
            }`}
          >
            {copy.heroHeadline}
          </h1>

          {/* Tagline directly below */}
          <p
            className={`mt-2.5 font-editorial text-xl font-medium italic tracking-wide text-[#8CC1E9] sm:text-2xl lg:text-3xl ${
              lang === 'bn' ? 'font-bengali not-italic tracking-normal' : ''
            }`}
          >
            {copy.heroTagline}
          </p>

          {/* Small Address directly below tagline */}
          <p className="mt-3 inline-flex max-w-2xl items-center justify-center gap-1.5 text-xs font-medium text-[#FFF8E7]/85 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
            <span>{copy.heroAddress}</span>
          </p>

          {/* Concise Subheadline */}
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/90 sm:text-base">
            {copy.heroSubheadline}
          </p>

          {/* Dual Primary/Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#tour"
              className="inline-flex items-center gap-3 rounded-xl bg-[#FFF8E7] px-7 py-3.5 text-sm font-bold text-[#12284B] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#8CC1E9]"
            >
              <span>{copy.ctaTour}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              href="/portal"
              className="inline-flex items-center gap-3 rounded-xl border border-white/35 bg-[#12284B]/70 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8CC1E9] hover:bg-[#0055A0]"
            >
              <span>{copy.ctaPortal}</span>
              <ArrowUpRight className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Slideshow Indicator Pills */}
      <div
        role="group"
        aria-label="Hero slideshow controls"
        className="relative z-20 mb-5 flex items-center gap-2 rounded-full border border-white/15 bg-[#12284B]/55 px-3 py-1.5 backdrop-blur-md"
      >
        {HERO_SLIDESHOW_IMAGES.map((slide, idx) => {
          const isActive = idx === activeSlide;
          return (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show hero banner ${idx + 1}: ${slide.altEn}`}
              aria-current={isActive ? 'true' : 'false'}
              className={cn(
                'h-2 rounded-full transition-all duration-300 cursor-pointer',
                isActive ? 'w-7 bg-[#FFF8E7]' : 'w-2 bg-white/45 hover:bg-[#8CC1E9]'
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
