'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Award, Landmark, MapPin } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { UI_COPY } from '@/lib/data/school-seed';
import { HERO_SLIDESHOW_IMAGES } from '@/lib/media/placeholders';
import { cn } from '@/lib/utils';

export function HeroSection() {
  const { lang } = usePreferences();
  const copy = UI_COPY[lang];
  const [activeSlide, setActiveSlide] = useState(0);
  const [unlockedSlides, setUnlockedSlides] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || HERO_SLIDESHOW_IMAGES.length <= 1) {
      return;
    }

    const timerId = window.setInterval(() => {
      setUnlockedSlides(true);
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDESHOW_IMAGES.length);
    }, 4800);

    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const root = sectionRef.current;
    if (!root || !bgLayerRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        if (!bgLayerRef.current) return;
        gsap.to(bgLayerRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-motion-manual="true"
      aria-label="Jadavpur Vidyapith Hero Showcase"
      className="relative flex min-h-[92svh] w-full flex-col items-center justify-center overflow-hidden bg-[#12284B] text-white"
    >
      {/* Full-bleed 7-Banner Slideshow Background with Deep Ocean Editorial Overlay */}
      <div ref={bgLayerRef} className="absolute inset-0 will-change-transform">
        {HERO_SLIDESHOW_IMAGES.map((slide, idx) => {
          if (idx > 0 && !unlockedSlides) {
            return null;
          }
          const isActive = idx === activeSlide;
          const isPrimaryHero = idx === 0;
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
                sizes="100vw"
                priority={isPrimaryHero}
                fetchPriority={isPrimaryHero ? 'high' : 'auto'}
                loading={isPrimaryHero ? 'eager' : 'lazy'}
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

      {/* Center Focal Stack with 1957 Heritage Legacy Plaque Card */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-3.5 pb-10 pt-24 sm:px-6 sm:pb-14 sm:pt-32">
        <div className="relative flex flex-col items-center rounded-2xl border border-[#F5E6C4]/40 bg-[#12284B]/55 px-4 py-6 text-center shadow-[0_24px_80px_rgba(10,22,44,0.65)] ring-1 ring-inset ring-[#F5E6C4]/20 backdrop-blur-[3px] sm:rounded-3xl sm:px-10 sm:py-10 md:px-12">
          {/* Heritage Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3.5 h-5 w-5 rounded-tl-lg border-t-2 border-l-2 border-[#F5E6C4]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-3.5 h-5 w-5 rounded-tr-lg border-t-2 border-r-2 border-[#F5E6C4]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 left-3.5 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-[#F5E6C4]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 bottom-3.5 h-5 w-5 rounded-br-lg border-r-2 border-b-2 border-[#F5E6C4]/55"
          />

          {/* Top Heritage Crest & Established 1957 Ribbon */}
          <div className="hero-stagger flex w-full max-w-2xl items-center gap-3">
            <span
              aria-hidden="true"
              className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-[#F5E6C4]/55 sm:block"
            />
            <div className="mx-auto inline-flex items-center gap-2.5 rounded-full border border-[#F5E6C4]/45 bg-[#12284B]/75 px-4 py-1.5 shadow-sm">
              <SchoolImagePlaceholder
                placeholderId="SCHOOL_CREST_EMBLEM"
                variant="crest"
                className="h-6 w-6 shrink-0"
              />
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFF8E7]">
                {lang === 'bn' ? 'স্থাপিত ১৯৫৭ • যাদবপুর, কলকাতা' : 'ESTABLISHED IN 1957 • KOLKATA'}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-[#F5E6C4]/55 sm:block"
            />
          </div>

          {/* Second Eyebrow */}
          <p className="hero-stagger mt-4 max-w-2xl text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFF8E7]/95 sm:text-xs">
            {copy.heroEyebrowSub}
          </p>

          {/* Display Serif Title: Jadavpur Vidyapith */}
          <h1
            className={`hero-stagger mt-3.5 max-w-4xl font-editorial text-3xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-md sm:text-5xl md:text-6xl lg:text-7xl ${
              lang === 'bn' ? 'font-bengali tracking-normal' : ''
            }`}
          >
            {copy.heroHeadline}
          </h1>

          {/* Tagline directly below */}
          <p
            className={`hero-stagger mt-2.5 font-editorial text-lg font-medium italic tracking-wide text-[#F5E6C4] sm:text-2xl lg:text-3xl ${
              lang === 'bn' ? 'font-bengali not-italic tracking-normal' : ''
            }`}
          >
            {copy.heroTagline}
          </p>

          {/* Legacy Pillars Strip */}
          <div className="hero-stagger mt-4 flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#FFF8E7]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5E6C4]/30 bg-white/10 px-3 py-1">
              <Landmark className="h-3.5 w-3.5 text-[#F5E6C4]" aria-hidden="true" />
              <span>{lang === 'bn' ? '১৯৫৭ সাল থেকে ঐতিহ্য' : 'Since 1957 Heritage'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CC1E9]/35 bg-[#0055A0]/45 px-3 py-1">
              <Award className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'জাতীয় শিক্ষা পরিষদের আদর্শে'
                  : 'NCE Bengal Academic Tradition'}
              </span>
            </span>
          </div>

          {/* Small Address directly below */}
          <p className="mt-4 inline-flex max-w-2xl items-center justify-center gap-1.5 text-xs font-medium text-[#FFF8E7]/85 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
            <span>{copy.heroAddress}</span>
          </p>

          {/* Concise Subheadline */}
          <p className="hero-stagger mt-3.5 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/90 sm:text-base">
            {copy.heroSubheadline}
          </p>

          {/* Dual Primary/Secondary CTAs */}
          <div className="hero-stagger mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-7 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <a
              href="#tour"
              data-motion="magnetic"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#FFF8E7] px-6 py-3.5 text-sm font-bold text-[#12284B] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#8CC1E9] active:scale-[0.98] sm:w-auto sm:gap-3 sm:px-7"
            >
              <span>{copy.ctaTour}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              href="/portal"
              data-motion="magnetic"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/35 bg-[#12284B]/70 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8CC1E9] hover:bg-[#0055A0] active:scale-[0.98] sm:w-auto sm:gap-3 sm:px-7"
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
        className="relative z-20 mb-5 flex items-center gap-1 rounded-full border border-white/15 bg-[#12284B]/55 px-2.5 py-1 backdrop-blur-md"
      >
        {HERO_SLIDESHOW_IMAGES.map((slide, idx) => {
          const isActive = idx === activeSlide;
          return (
            <button
              key={slide.src}
              type="button"
              onClick={() => {
                setUnlockedSlides(true);
                setActiveSlide(idx);
              }}
              aria-label={`Show hero banner ${idx + 1}: ${slide.altEn}`}
              aria-current={isActive ? 'true' : 'false'}
              className="inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-full p-1.5"
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-all duration-300',
                  isActive ? 'w-7 bg-[#FFF8E7]' : 'w-2 bg-white/45 hover:bg-[#8CC1E9]'
                )}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
