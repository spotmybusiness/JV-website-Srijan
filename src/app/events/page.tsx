import Link from 'next/link';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { getPublicEvents } from '@/lib/data/queries';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';
import { formatDateIST } from '@/lib/utils';

export const revalidate = 300;

export const metadata = {
  title: 'Events & Media Highlights',
  description:
    'School events, News 18 Bangla Education Eminence honours, Akashvani broadcasts, science exhibitions, and athletic meets at Jadavpur Vidyapith.',
};

const FALLBACK_SLOTS: PlaceholderId[] = [
  'EVENT_EDUCATION_EMINENCE_2023',
  'EVENT_EDUCATION_EMINENCE_2022',
  'EVENT_RADHAKRISHNAN_AKASHVANI',
  'EVENT_SCIENCE_CULTURAL_EXPO',
  'EVENT_ANNUAL_SPORTS_MEET',
];

export default async function EventsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const activeCategory = resolvedSearchParams.category || 'all';
  const { events } = await getPublicEvents();

  const categories = ['all', 'media', 'cultural', 'academic', 'sports', 'ceremony'];
  const filtered =
    activeCategory === 'all'
      ? events
      : events.filter((item) => item.category === activeCategory);

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Portion 1 • Campus Chronicles &amp; Media
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Events &amp; School Milestones
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/85 sm:text-base">
            Recognitions on News 18 বাংলা, Akashvani Kolkata broadcasts, annual science
            exhibitions, and campus athletic traditions.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat}
                href={cat === 'all' ? '/events' : `/events?category=${cat}`}
                className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#FFF8E7] text-[#12284B]'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-[#0055A0]'
                }`}
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event, idx) => {
            const slot =
              (event.placeholder_id as PlaceholderId | undefined) ??
              FALLBACK_SLOTS[idx % FALLBACK_SLOTS.length];

            return (
              <Link
                key={event.id}
                href={`/events/${event.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
              >
                <div className="relative h-52 w-full">
                  <SchoolImagePlaceholder
                    placeholderId={slot}
                    overrideSrc={event.cover_image_path}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="navy" className="text-[10px]">
                        <CalendarDays className="h-3 w-3 text-[#8CC1E9]" aria-hidden="true" />
                        {formatDateIST(event.starts_at)}
                      </Badge>
                      <Badge variant="sky" className="uppercase text-[10px]">
                        {event.category}
                      </Badge>
                    </div>
                    <h2 className="mt-3 font-editorial text-xl font-bold text-[#12284B] group-hover:text-[#0055A0]">
                      {event.title_en}
                    </h2>
                    {event.title_bn && (
                      <p className="font-bengali mt-1 text-sm font-medium text-[#438BC4]">
                        {event.title_bn}
                      </p>
                    )}
                    <p className="mt-2.5 text-sm leading-relaxed text-[#12284B]/75">
                      {event.summary_en}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#438BC4]/20 pt-3 text-xs font-bold text-[#0055A0]">
                    <span className="inline-flex items-center gap-1 truncate text-[#12284B]/70">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#438BC4]" aria-hidden="true" />
                      {event.location ?? 'Jadavpur Campus'}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      Details
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
