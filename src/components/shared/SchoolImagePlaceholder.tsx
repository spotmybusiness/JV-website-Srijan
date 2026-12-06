'use client';

import Image from 'next/image';
import { Camera } from 'lucide-react';
import {
  PHOTO_PLACEHOLDERS,
  type PhotoPlaceholderEntry,
  type PlaceholderId,
} from '@/lib/media/placeholders';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { cn } from '@/lib/utils';

interface SchoolImagePlaceholderProps {
  placeholderId: PlaceholderId;
  overrideSrc?: string | null;
  alt?: string;
  className?: string;
  variant?: 'hero' | 'default' | 'compact' | 'crest';
  priority?: boolean;
  hideMetaBadge?: boolean;
  objectPosition?: string;
  sizes?: string;
}

function resolveDefaultImageSizes(placeholderId: PlaceholderId): string {
  if (placeholderId.startsWith('HERO_')) {
    return '100vw';
  }
  if (placeholderId.startsWith('INFRA_')) {
    return '(max-width: 768px) 100vw, 800px';
  }
  if (placeholderId.startsWith('TOPPER_') || placeholderId.startsWith('FACULTY_')) {
    return '(max-width: 768px) 50vw, 360px';
  }
  if (placeholderId.startsWith('EVENT_') || placeholderId.startsWith('GALLERY_')) {
    return '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px';
  }
  return '(max-width: 768px) 100vw, 600px';
}

export function SchoolImagePlaceholder({
  placeholderId,
  overrideSrc,
  alt,
  className,
  variant = 'default',
  priority = false,
  hideMetaBadge = false,
  objectPosition,
  sizes,
}: SchoolImagePlaceholderProps) {
  const { lang } = usePreferences();
  const entry: PhotoPlaceholderEntry = PHOTO_PLACEHOLDERS[placeholderId];
  const resolvedSrc = overrideSrc || entry.src;
  const captionText = lang === 'bn' ? entry.captionBn : entry.caption;
  const resolvedSizes = sizes ?? resolveDefaultImageSizes(placeholderId);

  if (resolvedSrc && variant === 'crest') {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-full border border-white/75 bg-white shadow-sm',
          className
        )}
      >
        <Image
          src={resolvedSrc}
          alt={alt ?? captionText}
          width={53}
          height={53}
          priority={priority}
          className="h-full w-full object-contain p-0.5"
        />
      </div>
    );
  }

  if (resolvedSrc) {
    return (
      <div className={cn('relative overflow-hidden bg-[#12284B]', className)}>
        <Image
          src={resolvedSrc}
          alt={alt ?? captionText}
          fill
          sizes={resolvedSizes}
          priority={priority}
          style={{ objectPosition: objectPosition ?? entry.objectPosition ?? 'center center' }}
          className="object-cover"
        />
      </div>
    );
  }

  if (variant === 'crest') {
    return (
      <div
        aria-label={alt ?? captionText}
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-full border border-[#FFF8E7]/45 bg-gradient-to-br from-[#0055A0] via-[#12284B] to-[#438BC4] text-[#FFF8E7] shadow-inner',
          className
        )}
      >
        <div className="jv-blueprint-grid pointer-events-none absolute inset-0 opacity-60" />
        <span className="relative font-editorial text-sm font-bold tracking-wider">JV</span>
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt ?? `${captionText} (${entry.slotLabel}, ${entry.recommendedSize})`}
      className={cn(
        'relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#12284B] via-[#0055A0] to-[#438BC4] text-white select-none',
        className
      )}
    >
      <div className="jv-blueprint-grid pointer-events-none absolute inset-0 opacity-75" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(140,193,233,0.32),transparent_60%),linear-gradient(180deg,rgba(18,40,75,0.22)_0%,rgba(18,40,75,0.75)_100%)]"
      />

      <div className="relative z-10 flex items-center justify-between p-3 text-[10px] font-medium tracking-widest text-[#8CC1E9]/80">
        <span>+ JV ARCHIVE</span>
        <span>{entry.recommendedAspect}</span>
      </div>

      {variant !== 'hero' && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#12284B]/55 backdrop-blur-sm">
            <Camera className="h-4 w-4 text-[#FFF8E7]" aria-hidden="true" />
          </div>
          {variant === 'default' && (
            <p className="max-w-[24ch] text-xs font-medium leading-relaxed text-[#FFF8E7]/90">
              {captionText}
            </p>
          )}
        </div>
      )}

      {!hideMetaBadge ? (
        <div
          className={cn(
            'relative z-10 flex items-end justify-between gap-2 p-3',
            variant === 'hero' && 'pb-20 sm:pb-8'
          )}
        >
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-[#12284B]/80 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#FFF8E7] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8CC1E9]" />
            {entry.slotLabel} · {entry.recommendedSize}
          </span>
        </div>
      ) : (
        <div className="h-3" />
      )}
    </div>
  );
}
