import Link from 'next/link';
import { Award, Quote } from 'lucide-react';
import { getPublicToppers } from '@/lib/data/queries';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';

export const revalidate = 300;
export const metadata = { title: 'Board Toppers & State Merit Rankers' };

function formatRankOrdinal(rank: number): string {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1:
      return `${rank}st`;
    case 2:
      return `${rank}nd`;
    case 3:
      return `${rank}rd`;
    default:
      return `${rank}th`;
  }
}

export default async function ToppersPage() {
  const toppers = await getPublicToppers();
  const fallbackSlots: PlaceholderId[] = [
    'TOPPER_SWAPNONIL_NATH',
    'TOPPER_SRIJA_UPADHYAY',
    'TOPPER_SOUDEEP_BHADRA',
    'TOPPER_SUCHISMITA_KARMAKAR',
  ];

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Academic Excellence • WBBSE &amp; WBCHSE
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Board Toppers &amp; State Merit List
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Celebrating Jadavpur Vidyapith scholars who earned top state ranks in Madhyamik and
            Higher Secondary board examinations and went on to premier institutions.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {toppers.map((topper, idx) => {
            const slot =
              (topper.placeholder_id as PlaceholderId | undefined) ??
              fallbackSlots[idx % fallbackSlots.length];
            return (
              <article
                key={topper.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/40 shadow-sm"
              >
                <div className="relative aspect-[3/4] w-full">
                  <SchoolImagePlaceholder
                    placeholderId={slot}
                    overrideSrc={topper.photo_path}
                    className="h-full w-full"
                  />
                  {topper.state_rank && (
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#12284B]/90 px-3 py-1 text-xs font-bold text-[#FFF8E7] shadow backdrop-blur-xs">
                      <Award className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
                      <span>{formatRankOrdinal(topper.state_rank)} in West Bengal</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">
                      {topper.exam_type === 'hs' ? 'Higher Secondary (XII)' : 'Madhyamik (X)'}{' '}
                      {topper.exam_year}
                    </Badge>
                    {topper.percentage && (
                      <span className="text-xs font-bold text-[#0055A0]">{topper.percentage}%</span>
                    )}
                  </div>
                  <h2 className="mt-3 font-editorial text-xl font-bold text-[#12284B]">
                    {topper.student_name}
                  </h2>
                  {topper.secondary_achievement && (
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-[#438BC4]">
                      {topper.secondary_achievement}
                    </p>
                  )}
                  {topper.message && (
                    <blockquote className="mt-4 flex gap-2 text-xs italic leading-relaxed text-[#12284B]/80">
                      <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                      <span>&ldquo;{topper.message}&rdquo;</span>
                    </blockquote>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl border border-[#438BC4]/25 bg-[#12284B] p-6 text-white sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-xl font-bold">
              Prospective Class V &amp; Class XI Students
            </h2>
            <p className="mt-1 text-xs text-[#8CC1E9]">
              Review eligibility criteria, subject combinations, and document checklists.
            </p>
          </div>
          <Link
            href="/admissions"
            className="mt-4 inline-flex rounded-xl bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#12284B] hover:bg-[#8CC1E9] sm:mt-0"
          >
            Admissions Guidelines →
          </Link>
        </div>
      </section>
    </div>
  );
}
