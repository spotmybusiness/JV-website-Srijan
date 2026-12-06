'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import type { PlaceholderId } from '@/lib/media/placeholders';
import type { Topper } from '@/types/database';

interface AlumniSpotlightSliderProps {
  scholars: Topper[];
}

const FALLBACK_SLOTS: PlaceholderId[] = [
  'TOPPER_SWAPNONIL_NATH',
  'TOPPER_SRIJA_UPADHYAY',
  'TOPPER_ANKIT_BHATTACHARJEE',
  'TOPPER_INDRASABARNA_HARI',
  'TOPPER_SAPTASWA_SENGUPTA',
  'TOPPER_ISHA_ROY',
  'TOPPER_SOUDEEP_BHADRA',
  'TOPPER_SOHAM_DAS',
  'TOPPER_SUCHISMITA_KARMAKAR',
  'TOPPER_SOUMYAJIT_BASAK',
];

const AUTO_ADVANCE_MS = 5000;
const DRAG_THRESHOLD_PX = 50;
const WHEEL_COOLDOWN_MS = 500;
const WHEEL_THRESHOLD_PX = 24;

export function AlumniSpotlightSlider({ scholars }: AlumniSpotlightSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const dragStartXRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastWheelNavRef = useRef<number>(0);
  const count = scholars.length;

  useEffect(() => {
    if (count <= 1 || isPaused || isDragging) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [count, isPaused, isDragging]);

  if (count === 0) {
    return null;
  }

  const safeIndex = activeIndex % count;

  function goToNext() {
    setActiveIndex((prev) => (prev + 1) % count);
  }

  function goToPrev() {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (count <= 1) return;
    if ((e.target as HTMLElement).closest('button, a')) return;

    dragStartXRef.current = e.clientX;
    activePointerIdRef.current = e.pointerId;
    setIsDragging(true);
    setDragOffsetPx(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStartXRef.current === null) return;
    if (activePointerIdRef.current !== e.pointerId) return;
    setDragOffsetPx(e.clientX - dragStartXRef.current);
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStartXRef.current === null) return;
    if (activePointerIdRef.current !== e.pointerId) return;

    const deltaX = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (deltaX <= -DRAG_THRESHOLD_PX) {
      goToNext();
    } else if (deltaX >= DRAG_THRESHOLD_PX) {
      goToPrev();
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (count <= 1) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    if (Math.abs(e.deltaX) < WHEEL_THRESHOLD_PX) return;

    const now = Date.now();
    if (now - lastWheelNavRef.current < WHEEL_COOLDOWN_MS) return;
    lastWheelNavRef.current = now;

    if (e.deltaX > 0) {
      goToNext();
    } else {
      goToPrev();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (count <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPrev();
    }
  }

  return (
    <div
      className="mt-8"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      {/* Horizontal Slider Viewport (single card in focus, right-to-left track) */}
      <div
        role="region"
        tabIndex={0}
        aria-roledescription="carousel"
        aria-label="Alumni and Scholars Spotlight"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        className="overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing focus:outline-none"
      >
        <div
          className={`flex ${
            isDragging ? '' : 'transition-transform duration-700 ease-out'
          }`}
          style={{
            transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
        >
          {scholars.map((topper, index) => {
            const slot =
              (topper.placeholder_id as PlaceholderId | undefined) ??
              FALLBACK_SLOTS[index % FALLBACK_SLOTS.length];

            const designationText =
              topper.secondary_achievement ??
              `${topper.exam_type === 'hs' ? 'Class XII (HS)' : 'Class X (Madhyamik)'} ${topper.exam_year}${topper.state_rank ? ` • Rank #${topper.state_rank} in WB` : ''}`;

            const bodyText =
              topper.message ??
              `${topper.exam_type === 'hs' ? 'WBCHSE Higher Secondary (Class XII)' : 'WBBSE Madhyamik (Class X)'} ${topper.exam_year} Merit Ranker${topper.state_rank ? ` — State Rank #${topper.state_rank} in West Bengal` : ''}${topper.percentage ? ` (${topper.percentage}%)` : ''}.`;

            return (
              <div key={topper.id} className="w-full shrink-0 px-1 pt-10 pb-14 sm:px-4">
                <article className="relative mx-auto flex max-w-5xl flex-col pt-3 sm:pt-0">
                  {/* Large Circular Portrait */}
                  <div className="relative z-20 ml-4 -mb-14 h-28 w-28 shrink-0 overflow-hidden rounded-full border-[3px] border-[#0055A0] bg-[#12284B] shadow-md ring-4 ring-[#FFF8E7] sm:absolute sm:top-0 sm:left-0 sm:mb-0 sm:ml-0 sm:h-44 sm:w-44 md:h-48 md:w-48 lg:h-52 lg:w-52">
                    <SchoolImagePlaceholder
                      placeholderId={slot}
                      overrideSrc={topper.photo_path}
                      alt={topper.student_name}
                      objectPosition="center 18%"
                      hideMetaBadge
                      className="pointer-events-none h-full w-full rounded-full"
                    />
                  </div>

                  {/* Larger Text Box connected to Circle with Huge Subtle Red Quote Marks */}
                  <div className="relative flex-1 rounded-2xl border-[1.5px] border-[#438BC4]/45 bg-white px-5 pt-18 pb-7 shadow-sm transition-colors hover:border-[#0055A0] sm:mt-10 sm:ml-[88px] sm:min-h-[230px] sm:pt-8 sm:pr-8 sm:pb-8 sm:pl-28 md:mt-12 md:ml-[96px] md:min-h-[240px] md:pt-9 md:pr-10 md:pb-9 md:pl-32 lg:ml-[104px] lg:min-h-[260px] lg:pl-36">
                    {/* Huge Opening Quote Mark */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-7 left-34 font-editorial text-6xl leading-none font-bold text-[#B84A4A]/85 select-none sm:-top-10 sm:left-24 sm:text-8xl md:-top-11 md:left-28 lg:left-32 lg:text-[7rem]"
                    >
                      &ldquo;
                    </span>

                    <div className="relative z-10">
                      <h3 className="font-editorial text-xl font-bold text-[#12284B] sm:text-2xl md:text-3xl">
                        {topper.student_name}
                      </h3>
                      <p className="mt-1.5 text-xs font-semibold leading-snug text-[#0055A0] sm:text-sm md:text-base">
                        {designationText}
                      </p>

                      <p className="mt-4 border-t border-[#438BC4]/15 pt-4 text-sm leading-relaxed text-[#12284B]/85 sm:text-base md:text-lg">
                        {bodyText}
                      </p>
                    </div>

                    {/* Huge Closing Quote Mark */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-5 -bottom-9 font-editorial text-6xl leading-none font-bold text-[#B84A4A]/85 select-none sm:right-8 sm:-bottom-14 sm:text-8xl lg:-bottom-16 lg:text-[7rem]"
                    >
                      &rdquo;
                    </span>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls: Prev / Dots / Next */}
      {count > 1 && (
        <div className="mx-auto mt-1 flex max-w-5xl flex-col items-center justify-between gap-3 px-2 sm:flex-row sm:gap-4 sm:px-4">
          <p className="text-center text-xs font-medium text-[#12284B]/80 sm:text-left">
            Swipe or use arrows • {safeIndex + 1} of {count}
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous scholar"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#438BC4]/35 bg-white text-[#12284B] shadow-xs transition-colors hover:border-[#0055A0] hover:bg-[#0055A0] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1" role="tablist" aria-label="Choose scholar">
              {scholars.map((item, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show ${item.student_name}`}
                    onClick={() => setActiveIndex(idx)}
                    className="inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-full p-1.5"
                  >
                    <span
                      className={`block h-2.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-7 bg-[#0055A0]'
                          : 'w-2.5 bg-[#438BC4]/55 hover:bg-[#0055A0]/80'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next scholar"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#438BC4]/35 bg-white text-[#12284B] shadow-xs transition-colors hover:border-[#0055A0] hover:bg-[#0055A0] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
