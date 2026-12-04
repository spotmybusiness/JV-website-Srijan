import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  ExternalLink,
  MapPin,
  Users,
} from 'lucide-react';
import { getEventBySlug, getPublicEvents } from '@/lib/data/queries';
import { SEED_EVENTS } from '@/lib/data/school-seed';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';
import { formatDateIST } from '@/lib/utils';

export const revalidate = 300;

export async function generateStaticParams() {
  return SEED_EVENTS.map((event) => ({
    slug: event.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) {
    return { title: 'Event Not Found' };
  }
  return {
    title: event.title_en,
    description: event.summary_en,
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const { events } = await getPublicEvents();
  const related = events.filter((item) => item.slug !== event.slug).slice(0, 3);
  const slot =
    (event.placeholder_id as PlaceholderId | undefined) ?? 'EVENT_EDUCATION_EMINENCE_2023';

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-12 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to All Events</span>
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Badge variant="sky" className="uppercase">
              {event.category}
            </Badge>
            {event.source_label && <Badge variant="clouds">{event.source_label}</Badge>}
            {event.needs_verification && (
              <Badge variant="urgent">Date Pending Office Confirmation</Badge>
            )}
          </div>

          <h1 className="mt-4 max-w-4xl font-editorial text-3xl font-bold leading-tight sm:text-5xl">
            {event.title_en}
          </h1>
          {event.title_bn && (
            <p className="font-bengali mt-3 max-w-3xl text-lg text-[#FFF8E7]/90">
              {event.title_bn}
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-[#438BC4]/25 shadow-sm">
              <SchoolImagePlaceholder
                placeholderId={slot}
                overrideSrc={event.cover_image_path}
                className="h-72 w-full sm:h-96"
              />
            </div>

            <div className="space-y-5 rounded-2xl border border-[#438BC4]/20 bg-[#FFF8E7]/45 p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
                Event Overview
              </h2>
              <p className="whitespace-pre-line text-base leading-relaxed text-[#12284B]/85">
                {event.description_en || event.summary_en}
              </p>

              {(event.description_bn || event.summary_bn) && (
                <div className="border-t border-[#438BC4]/20 pt-5">
                  <h3 className="font-bengali text-sm font-bold text-[#0055A0]">
                    বাংলা বিবরণ
                  </h3>
                  <p className="font-bengali mt-2 whitespace-pre-line text-base leading-relaxed text-[#12284B]/85">
                    {event.description_bn || event.summary_bn}
                  </p>
                </div>
              )}
            </div>

            {event.gallery_images && event.gallery_images.length > 0 && (
              <div className="space-y-4 rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-xs sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-editorial text-2xl font-bold text-[#12284B]">
                    <Camera className="h-5 w-5 text-[#0055A0]" aria-hidden="true" />
                    <span>Event Photo Gallery</span>
                  </h2>
                  <Badge variant="clouds" className="text-[11px]">
                    {event.gallery_images.length} Photos
                  </Badge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {event.gallery_images.map((src, idx) => (
                    <div
                      key={`${event.slug}-photo-${idx}`}
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[#438BC4]/25 bg-[#12284B]"
                    >
                      <Image
                        src={src}
                        alt={`${event.title_en} — photo ${idx + 1}`}
                        fill
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
                Event Schedule &amp; Details
              </h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <CalendarDays
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="font-bold text-[#12284B]">Date</dt>
                    <dd className="text-[#12284B]/75">
                      {formatDateIST(event.starts_at, {
                        weekday: 'long',
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-[#12284B]">Venue / Channel</dt>
                    <dd className="text-[#12284B]/75">
                      {event.location ?? 'Jadavpur Vidyapith Main Campus'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                  <div>
                    <dt className="font-bold text-[#12284B]">Audience</dt>
                    <dd className="capitalize text-[#12284B]/75">
                      {event.audience.replace('_', ' ')}
                    </dd>
                  </div>
                </div>
              </dl>

              {event.external_link && (
                <a
                  href={event.external_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0055A0] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#12284B]"
                >
                  <span>View Official Media Archive</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7] p-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#12284B]">
                More School Events
              </h3>
              <ul className="mt-4 space-y-3">
                {related.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/events/${item.slug}`}
                      className="block rounded-xl border border-[#438BC4]/20 bg-white p-3 transition-colors hover:border-[#0055A0]"
                    >
                      <div className="text-[11px] font-semibold text-[#0055A0]">
                        {formatDateIST(item.starts_at)}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#12284B]">
                        {item.title_en}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
