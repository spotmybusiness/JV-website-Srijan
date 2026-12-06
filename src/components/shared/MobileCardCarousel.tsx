'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { cn } from '@/lib/utils';

interface MobileCardCarouselProps {
  children: React.ReactNode[];
  label: string;
  theme?: 'light' | 'dark';
  autoAdvanceMs?: number;
  resetKey?: string;
  className?: string;
}

const DRAG_THRESHOLD_PX = 42;
const CLICK_SUPPRESS_PX = 10;

export function MobileCardCarousel({
  children,
  label,
  theme = 'light',
  autoAdvanceMs = 0,
  resetKey = 'default',
  className,
}: MobileCardCarouselProps) {
  const { lang } = usePreferences();
  const [navState, setNavState] = useState<{ key: string; index: number }>({
    key: resetKey,
    index: 0,
  });
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  const count = children.length;
  const activeIndex = navState.key === resetKey ? navState.index : 0;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (!autoAdvanceMs || count <= 1 || isPaused || isDragging) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setNavState((prev) => ({
        key: resetKey,
        index: ((prev.key === resetKey ? prev.index : 0) + 1) % count,
      }));
    }, autoAdvanceMs);

    return () => window.clearInterval(timer);
  }, [autoAdvanceMs, count, isPaused, isDragging, resetKey]);

  if (count === 0) return null;

  const isDark = theme === 'dark';

  function goToIndex(nextIndex: number) {
    setNavState({ key: resetKey, index: (nextIndex + count) % count });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (count <= 1) return;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    activePointerIdRef.current = e.pointerId;
    didSwipeRef.current = false;
    setIsDragging(true);
    setDragOffsetPx(0);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStartXRef.current === null || dragStartYRef.current === null) return;
    if (activePointerIdRef.current !== e.pointerId) return;

    const deltaX = e.clientX - dragStartXRef.current;
    const deltaY = e.clientY - dragStartYRef.current;

    if (Math.abs(deltaX) > CLICK_SUPPRESS_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
      didSwipeRef.current = true;
      setDragOffsetPx(deltaX);
    }
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStartXRef.current === null) return;
    if (activePointerIdRef.current !== e.pointerId) return;

    const deltaX = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    dragStartYRef.current = null;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (deltaX <= -DRAG_THRESHOLD_PX) {
      goToIndex(safeIndex + 1);
    } else if (deltaX >= DRAG_THRESHOLD_PX) {
      goToIndex(safeIndex - 1);
    }
  }

  function handleClickCapture(e: React.MouseEvent<HTMLDivElement>) {
    if (didSwipeRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didSwipeRef.current = false;
    }
  }

  return (
    <div
      data-motion-skip-batch="true"
      className={cn(className)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={handleClickCapture}
        className="overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div
          className={cn(
            'flex items-stretch',
            !isDragging && 'transition-transform duration-500 ease-out'
          )}
          style={{
            transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
        >
          {children.map((child, idx) => (
            <div key={idx} className="w-full shrink-0 px-0.5 py-1">
              {child}
            </div>
          ))}
        </div>
      </div>

      {/* Carousel Controls matching Toppers Section */}
      {count > 1 && (
        <div className="mt-4 flex flex-col items-center gap-3 px-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => goToIndex(safeIndex - 1)}
              aria-label={`Previous in ${label}`}
              className={cn(
                'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border shadow-xs transition-colors',
                isDark
                  ? 'border-[#8CC1E9]/40 bg-[#12284B]/80 text-[#FFF8E7] hover:border-[#FFF8E7] hover:bg-[#0055A0]'
                  : 'border-[#438BC4]/35 bg-white text-[#12284B] hover:border-[#0055A0] hover:bg-[#0055A0] hover:text-white'
              )}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1" role="tablist" aria-label={label}>
              {children.map((_, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1} of ${count}`}
                    onClick={() => goToIndex(idx)}
                    className="inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-full p-1.5"
                  >
                    <span
                      className={cn(
                        'block h-2.5 rounded-full transition-all duration-300',
                        isActive
                          ? isDark
                            ? 'w-7 bg-[#FFF8E7]'
                            : 'w-7 bg-[#0055A0]'
                          : isDark
                            ? 'w-2.5 bg-white/45 hover:bg-[#8CC1E9]'
                            : 'w-2.5 bg-[#438BC4]/55 hover:bg-[#0055A0]/80'
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToIndex(safeIndex + 1)}
              aria-label={`Next in ${label}`}
              className={cn(
                'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border shadow-xs transition-colors',
                isDark
                  ? 'border-[#8CC1E9]/40 bg-[#12284B]/80 text-[#FFF8E7] hover:border-[#FFF8E7] hover:bg-[#0055A0]'
                  : 'border-[#438BC4]/35 bg-white text-[#12284B] hover:border-[#0055A0] hover:bg-[#0055A0] hover:text-white'
              )}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p
            className={cn(
              'text-center text-xs font-medium',
              isDark ? 'text-[#FFF8E7]/85' : 'text-[#12284B]/80'
            )}
          >
            {lang === 'bn'
              ? `স্লাইড করতে সোয়াইপ করুন • ${safeIndex + 1} / ${count}`
              : `Swipe or use arrows • ${safeIndex + 1} of ${count}`}
          </p>
        </div>
      )}
    </div>
  );
}
