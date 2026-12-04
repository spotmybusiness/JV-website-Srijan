import Link from 'next/link';
import { getPublicEvents } from '@/lib/data/queries';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';

export const revalidate = 300;
export const metadata = { title: 'Student Life & Co-Curricular Activities' };

export default async function ActivitiesPage() {
  const { events } = await getPublicEvents();

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Portion 1 • Campus Life
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Co-Curricular Activities &amp; Campus Spirit
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Cultural programmes, Akashvani broadcasts, science exhibitions, Nasha Mukt Bharat
            campaigns, and inter-house athletics.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Link
              key={event.id}
              href={`/events/${event.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm hover:border-[#0055A0]"
            >
              <SchoolImagePlaceholder
                placeholderId={(event.placeholder_id as PlaceholderId) ?? 'GALLERY_RABINDRA_JAYANTI'}
                overrideSrc={event.cover_image_path}
                className="h-52 w-full"
              />
              <div className="p-5">
                <Badge variant="sky" className="uppercase text-[10px]">
                  {event.category}
                </Badge>
                <h2 className="mt-2.5 font-editorial text-xl font-bold text-[#12284B] group-hover:text-[#0055A0]">
                  {event.title_en}
                </h2>
                <p className="mt-2 text-sm text-[#12284B]/75">{event.summary_en}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
