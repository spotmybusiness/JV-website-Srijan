'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import { UI_COPY } from '@/lib/data/school-seed';
import type { PlaceholderId } from '@/lib/media/placeholders';
import { formatDateIST } from '@/lib/utils';
import type { EventItem } from '@/types/database';

const FALLBACK_EVENT_PLACEHOLDERS: PlaceholderId[] = [
  'EVENT_EDUCATION_EMINENCE_2023',
  'EVENT_EDUCATION_EMINENCE_2022',
  'EVENT_RADHAKRISHNAN_AKASHVANI',
  'EVENT_SCIENCE_CULTURAL_EXPO',
  'EVENT_ANNUAL_SPORTS_MEET',
];

export function EventsStrip({ events }: { events: EventItem[] }) {
  const { lang } = usePreferences();
  const copy = UI_COPY[lang];
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const maxScrollRef = useRef<number>(0);
  const rafIdRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);

  const activeAutoScroll = isPlaying && !isPausedByInteraction;

  // Measure horizontal scroll bounds only via ResizeObserver to prevent forced reflows during scroll
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const measure = () => {
      maxScrollRef.current = Math.max(0, el.scrollWidth - el.clientWidth);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    return () => {
      ro.disconnect();
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [events.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const root = sectionRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.events-strip-card');
      if (cards.length > 0) {
        gsap.from(cards, {
          x: 32,
          opacity: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: root,
            start: 'top 90%',
            once: true,
          },
        });
      }
    }, root);

    return () => ctx.revert();
  }, []);

  const updateScrollProgress = () => {
    if (rafIdRef.current) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = 0;
      const el = trackRef.current;
      const bar = progressBarRef.current;
      if (!el || !bar) return;
      const maxScroll = Math.max(1, maxScrollRef.current);
      const ratio = Math.min(1, Math.max(0.08, el.scrollLeft / maxScroll));
      bar.style.transform = `scaleX(${ratio})`;
    });
  };

  useEffect(() => {
    if (!activeAutoScroll) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    const intervalId = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = maxScrollRef.current;
      if (maxScroll <= 0) return;

      if (el.scrollLeft + 2 >= maxScroll) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 320, behavior: 'smooth' });
      }
    }, 3400);

    return () => window.clearInterval(intervalId);
  }, [activeAutoScroll]);

  const scrollByCard = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const offset = direction === 'next' ? 340 : -340;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      data-motion-manual="true"
      aria-label="School Events and Highlights"
      className="relative border-y border-[#438BC4]/30 bg-[#12284B] text-white"
    >
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Sticky Left Controls Header */}
        <div className="flex shrink-0 flex-col items-start justify-between gap-3 border-b border-white/15 bg-[#12284B] px-4 py-4 sm:flex-row sm:items-center sm:px-6 lg:w-64 lg:flex-col lg:items-start lg:justify-between lg:border-b-0 lg:border-r lg:py-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#8CC1E9]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-[#FFF8E7]">
                {copy.eventsLabel}
              </h2>
            </div>
            <p className="mt-1 hidden text-xs leading-relaxed text-[#8CC1E9]/90 lg:block">
              {lang === 'bn'
                ? 'অনুষ্ঠান ও গণমাধ্যম স্বীকৃতি — বিস্তারিত দেখতে কার্ডে ক্লিক করুন।'
                : 'Campus milestones, media features & upcoming school programmes.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause events auto-scroll' : 'Play events auto-scroll'}
              aria-pressed={!isPlaying}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-[#FFF8E7] transition-colors hover:bg-[#0055A0] cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollByCard('prev')}
              aria-label="Scroll previous events"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-[#0055A0] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => scrollByCard('next')}
              aria-label="Scroll next events"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-[#0055A0] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href="/events"
              data-motion="magnetic"
              className="inline-flex items-center gap-1 rounded-lg bg-[#FFF8E7] px-3 py-1.5 text-xs font-bold text-[#12284B] transition-colors hover:bg-[#8CC1E9]"
            >
              <span>{copy.allEvents}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Horizontally Scrolling Event Cards */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            ref={trackRef}
            data-lenis-prevent
            onScroll={updateScrollProgress}
            onMouseEnter={() => setIsPausedByInteraction(true)}
            onMouseLeave={() => setIsPausedByInteraction(false)}
            onFocusCapture={() => setIsPausedByInteraction(true)}
            onBlurCapture={() => setIsPausedByInteraction(false)}
            onTouchStart={() => setIsPausedByInteraction(true)}
            className="no-scrollbar flex flex-1 scroll-pl-4 snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 py-5 sm:scroll-pl-6 sm:gap-4 sm:px-6"
          >
            {events.map((event, index) => {
              const placeholderId =
                (event.placeholder_id as PlaceholderId | undefined) ??
                FALLBACK_EVENT_PLACEHOLDERS[index % FALLBACK_EVENT_PLACEHOLDERS.length];
              const title = lang === 'bn' && event.title_bn ? event.title_bn : event.title_en;
              const summary =
                lang === 'bn' && event.summary_bn ? event.summary_bn : event.summary_en;

              return (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="events-strip-card group flex w-[min(82vw,310px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-white/15 bg-[#FFF8E7] text-[#12284B] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8CC1E9] sm:w-[320px]"
                >
                <div className="relative h-36 w-full overflow-hidden">
                  <SchoolImagePlaceholder
                    placeholderId={placeholderId}
                    overrideSrc={event.cover_image_path}
                    variant="compact"
                    sizes="(max-width: 640px) 82vw, 320px"
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#12284B] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]">
                        <CalendarDays className="h-3 w-3 text-[#8CC1E9]" aria-hidden="true" />
                        {formatDateIST(event.starts_at)}
                      </span>
                      <Badge variant="sky" className="uppercase text-[10px]">
                        {event.category}
                      </Badge>
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-[#12284B] group-hover:text-[#0055A0]">
                      {title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#12284B]/75">
                      {summary}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#438BC4]/20 pt-2.5 text-[11px] font-bold text-[#0055A0]">
                    <span>{event.source_label ?? 'Read Event Details'}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                </Link>
              );
            })}
          </div>
          <div aria-hidden="true" className="h-0.5 w-full bg-white/10">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left scale-x-[0.12] bg-[#8CC1E9] transition-transform duration-150 ease-out"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
