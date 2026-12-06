'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Expand, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CAMPUS_GALLERY_PHOTOS } from '@/lib/gallery/seed';
import {
  GALLERY_CATEGORY_OPTIONS,
  type GalleryCategory,
  type GalleryPhotoItem,
} from '@/lib/gallery/types';

export { CAMPUS_GALLERY_PHOTOS, type GalleryCategory, type GalleryPhotoItem };

const CATEGORY_TABS: { id: GalleryCategory; label: string }[] = [
  { id: 'all', label: 'All Photos' },
  ...GALLERY_CATEGORY_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.tabLabel,
  })),
];

interface CampusGalleryClientProps {
  initialPhotos?: GalleryPhotoItem[];
}

export function CampusGalleryClient({
  initialPhotos = CAMPUS_GALLERY_PHOTOS,
}: CampusGalleryClientProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhotoItem | null>(null);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return initialPhotos;
    return initialPhotos.filter((item) => item.category === activeCategory);
  }, [activeCategory, initialPhotos]);

  return (
    <div className="space-y-8">
      {/* Category Filter Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/45 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {CATEGORY_TABS.map((tab) => {
            const active = activeCategory === tab.id;
            const count =
              tab.id === 'all'
                ? initialPhotos.length
                : initialPhotos.filter((p) => p.category === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-colors sm:py-1.5 ${
                  active
                    ? 'bg-[#0055A0] text-white shadow-xs'
                    : 'border border-[#438BC4]/30 bg-white text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
        <span className="text-xs font-semibold text-[#12284B]/70">
          Showing {filteredPhotos.length} photographs
        </span>
      </div>

      {/* Photo Grid */}
      <div data-motion-skip-batch="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPhotos.map((item, idx) => (
          <button
            key={item.id ?? `${item.src}-${idx}`}
            type="button"
            onClick={() => setSelectedPhoto(item)}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
          >
            <div className="relative h-60 w-full overflow-hidden bg-[#12284B]">
              <Image
                src={item.src}
                alt={item.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
                style={{ objectPosition: item.objectPosition ?? 'center center' }}
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#12284B]/75 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="space-y-1.5 p-4">
              <Badge variant="clouds" className="text-[10px]">
                {item.categoryLabel}
              </Badge>
              <div className="text-sm font-bold leading-snug text-[#12284B] group-hover:text-[#0055A0]">
                {item.title}
              </div>
              {item.description && (
                <p className="line-clamp-2 text-xs leading-relaxed text-[#12284B]/70">
                  {item.description}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Photo Lightbox Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.title}
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12284B]/80 p-3 backdrop-blur-xs sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#8CC1E9]/40 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#438BC4]/20 bg-[#12284B] px-4 py-3 text-white sm:px-5 sm:py-3.5">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                  {selectedPhoto.categoryLabel}
                </p>
                <h2 className="line-clamp-2 text-sm font-bold text-white sm:text-base">
                  {selectedPhoto.title}
                </h2>
                {selectedPhoto.titleBn && (
                  <p className="font-bengali mt-0.5 text-xs text-[#FFF8E7]/85">
                    {selectedPhoto.titleBn}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label="Close photo preview"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full bg-[#12284B] sm:aspect-[16/10]">
              <Image
                src={selectedPhoto.src}
                alt={selectedPhoto.title}
                fill
                sizes="(max-width: 768px) 100vw, 900px"
                className="object-contain"
              />
            </div>
            {selectedPhoto.description && (
              <div
                data-lenis-prevent
                className="max-h-32 overflow-y-auto border-t border-[#438BC4]/20 bg-[#FFF8E7]/65 px-4 py-3 text-xs leading-relaxed text-[#12284B]/85 sm:px-5 sm:text-sm"
              >
                {selectedPhoto.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
