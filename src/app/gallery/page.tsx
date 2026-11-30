import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { SCHOOL_IDENTITY } from '@/lib/data/school-seed';
import type { PlaceholderId } from '@/lib/media/placeholders';
import { ExternalLink, PlaySquare } from 'lucide-react';

export const revalidate = 300;
export const metadata = { title: 'Campus Photo Gallery' };

const GALLERY_SLOTS: { id: PlaceholderId; title: string }[] = [
  { id: 'GALLERY_MORNING_ASSEMBLY', title: 'Morning Assembly & School Anthem' },
  { id: 'GALLERY_RABINDRA_JAYANTI', title: 'Rabindra Jayanti Cultural Programme' },
  { id: 'GALLERY_NCC_SCOUTS', title: 'Independence Day Parade & Co-Curricular Squads' },
  { id: 'GALLERY_CLASSROOM_ENGAGEMENT', title: 'Bengali & English Medium Classrooms' },
  { id: 'GALLERY_BOOK_FAIR_SEMINAR', title: 'Academic Seminars & Literary Quiz' },
  { id: 'GALLERY_ALUMNI_REUNION', title: 'Alumni Homecoming & Foundation Day' },
];

export default function GalleryPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
              Portion 1 • Visual Archive
            </p>
            <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
              Campus Photo &amp; Video Gallery
            </h1>
          </div>
          <a
            href={SCHOOL_IDENTITY.youtubeChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFF8E7] px-4 py-2.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
          >
            <PlaySquare className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
            <span>Official YouTube Videos</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_SLOTS.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm"
            >
              <SchoolImagePlaceholder placeholderId={item.id} className="h-60 w-full" />
              <div className="p-4 text-sm font-bold text-[#12284B]">{item.title}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
