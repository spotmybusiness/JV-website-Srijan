'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight, Megaphone, Pause, Play, X } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import type { TickerNoticeItem } from '@/types/database';

function formatTickerBody(raw: string | null | undefined, maxLen = 420): string {
  if (!raw) return '';
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen).trimEnd()}…`;
}

export function RollingNoticeTicker({
  notices,
  onDismiss,
}: {
  notices: TickerNoticeItem[];
  onDismiss?: () => void;
}) {
  const { lang } = usePreferences();
  const [paused, setPaused] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (!notices || notices.length === 0 || dismissed) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    onDismiss?.();
  }

  const formattedItems = notices.map((item) => {
    const title = lang === 'bn' && item.title_bn ? item.title_bn : item.title_en;
    const body = formatTickerBody(lang === 'bn' && item.body_bn ? item.body_bn : item.body_en);
    const label = item.reference_no || item.section_label || null;
    return {
      id: item.id,
      href: item.href || '/notices',
      label,
      title,
      body,
    };
  });

  // Repeat items inside a single half when there are very few notices so the marquee stays filled on wide screens
  const repeatFactor = formattedItems.length === 1 ? 3 : formattedItems.length === 2 ? 2 : 1;
  const halfTrackItems = Array.from({ length: repeatFactor }, (_, copyIndex) =>
    formattedItems.map((item) => ({
      ...item,
      renderKey: `${item.id}-copy-${copyIndex}`,
      isDuplicateInHalf: copyIndex > 0,
    }))
  ).flat();

  const totalChars = halfTrackItems.reduce(
    (sum, item) => sum + item.title.length + item.body.length + (item.label?.length ?? 0) + 18,
    0
  );
  const durationSec = Math.max(20, Math.min(95, Math.round(totalChars / 7)));
  const trackStyle = {
    '--jv-ticker-duration': `${durationSec}s`,
  } as CSSProperties;

  const primaryQuickHref = formattedItems[0]?.href || '/notices';

  return (
    <div
      role="region"
      aria-label={lang === 'bn' ? 'সর্বশেষ নোটিশ স্ক্রলিং বার' : 'Rolling Notice Announcements'}
      className="jv-ticker-region relative z-50 border-b border-[#8CC1E9]/35 bg-[#12284B] text-[#FFF8E7]"
    >
      <div className="mx-auto flex h-9 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <Link
          href={primaryQuickHref}
          className="inline-flex min-h-[24px] shrink-0 items-center gap-1.5 rounded-full bg-[#FFF8E7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#12284B] transition-colors hover:bg-[#8CC1E9]"
        >
          <Megaphone className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
          <span>{lang === 'bn' ? 'বিজ্ঞপ্তি' : 'NOTICE'}</span>
        </Link>

        <div className="min-w-0 flex-1 overflow-hidden">
          <div
            className="jv-ticker-track items-center text-xs font-medium"
            data-paused={paused ? 'true' : 'false'}
            style={trackStyle}
          >
            {/* First seamless pass */}
            <div className="flex shrink-0 items-center gap-8 pr-8">
              {halfTrackItems.map((item) => (
                <Link
                  key={`a-${item.renderKey}`}
                  href={item.href}
                  aria-hidden={item.isDuplicateInHalf ? true : undefined}
                  tabIndex={item.isDuplicateInHalf ? -1 : undefined}
                  className="group/item inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[#FFF8E7] transition-colors hover:text-[#8CC1E9]"
                >
                  {item.label && (
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#FFF8E7]">
                      {item.label}
                    </span>
                  )}
                  <span className="font-bold text-white group-hover/item:underline">
                    {item.title}
                  </span>
                  {item.body && (
                    <span className="text-[#FFF8E7]/90">
                      <span className="mx-1.5 text-[#8CC1E9]" aria-hidden="true">
                        &mdash;
                      </span>
                      {item.body}
                    </span>
                  )}
                  <span className="ml-1 inline-flex items-center gap-0.5 font-bold text-[#8CC1E9] underline underline-offset-2 group-hover/item:text-white">
                    <span>{lang === 'bn' ? 'বিজ্ঞপ্তি দেখুন' : 'Open Notice'}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="ml-3 text-[#8CC1E9]/60" aria-hidden="true">
                    &bull;
                  </span>
                </Link>
              ))}
            </div>

            {/* Duplicate pass for continuous loop */}
            <div className="flex shrink-0 items-center gap-8 pr-8" aria-hidden="true">
              {halfTrackItems.map((item) => (
                <Link
                  key={`b-${item.renderKey}`}
                  href={item.href}
                  tabIndex={-1}
                  className="group/item inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[#FFF8E7] transition-colors hover:text-[#8CC1E9]"
                >
                  {item.label && (
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#FFF8E7]">
                      {item.label}
                    </span>
                  )}
                  <span className="font-bold text-white group-hover/item:underline">
                    {item.title}
                  </span>
                  {item.body && (
                    <span className="text-[#FFF8E7]/90">
                      <span className="mx-1.5 text-[#8CC1E9]" aria-hidden="true">
                        &mdash;
                      </span>
                      {item.body}
                    </span>
                  )}
                  <span className="ml-1 inline-flex items-center gap-0.5 font-bold text-[#8CC1E9] underline underline-offset-2 group-hover/item:text-white">
                    <span>{lang === 'bn' ? 'বিজ্ঞপ্তি দেখুন' : 'Open Notice'}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="ml-3 text-[#8CC1E9]/60" aria-hidden="true">
                    &bull;
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Link
            href={primaryQuickHref}
            className="hidden min-h-[24px] items-center gap-1 rounded-md border border-[#8CC1E9]/35 bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#FFF8E7] transition-colors hover:bg-[#0055A0] sm:inline-flex"
          >
            <span>{lang === 'bn' ? 'নোটিশে যান' : 'View Notice'}</span>
            <ArrowRight className="h-3 w-3 text-[#8CC1E9]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            aria-pressed={paused}
            aria-label={paused ? 'Resume rolling notice ticker' : 'Pause rolling notice ticker'}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#8CC1E9] transition-colors hover:bg-white/15 hover:text-white"
          >
            {paused ? (
              <Play className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Pause className="h-3 w-3" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close notice banner"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#8CC1E9] transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
