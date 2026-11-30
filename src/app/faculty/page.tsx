import Link from 'next/link';
import { getPublicFaculty } from '@/lib/data/queries';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';

export const revalidate = 300;
export const metadata = { title: 'Faculty Directory' };

export default async function FacultyPage() {
  const faculty = await getPublicFaculty();
  const fallbackSlots: PlaceholderId[] = [
    'FACULTY_HEADMASTER',
    'FACULTY_SCIENCE_DEPT',
    'FACULTY_HUMANITIES_DEPT',
    'FACULTY_COMMERCE_DEPT',
  ];

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Academic Mentorship • Classes V–XII
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Faculty &amp; Departmental Roster
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Dedicated WBSSC &amp; WBCHSE appointed educators guiding Bengali and English Medium
            learners. Individual teacher roster entries marked for office verification.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {faculty.map((member, idx) => {
            const slot =
              (member.placeholder_id as PlaceholderId | undefined) ??
              fallbackSlots[idx % fallbackSlots.length];

            return (
              <div
                key={member.id}
                className="overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm"
              >
                <SchoolImagePlaceholder
                  placeholderId={slot}
                  overrideSrc={member.photo_path}
                  className="h-60 w-full"
                />
                <div className="p-5">
                  <Badge variant="clouds" className="mb-2">
                    {member.designation}
                  </Badge>
                  <h2 className="text-base font-bold text-[#12284B]">{member.full_name}</h2>
                  <p className="mt-1 text-xs font-semibold text-[#0055A0]">{member.department}</p>
                  {member.qualification && (
                    <p className="mt-2 text-xs text-[#12284B]/70">{member.qualification}</p>
                  )}
                  <div className="mt-3 pt-3 border-t border-[#438BC4]/15 text-[11px] font-semibold uppercase tracking-wider text-[#438BC4]">
                    Medium: {member.medium}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex justify-between rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7] p-6">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#12284B]">
              Read the Headmaster&apos;s Message
            </h2>
            <p className="mt-1 text-xs text-[#12284B]/75">
              Institutional leadership note and academic priorities.
            </p>
          </div>
          <Link
            href="/about/headmaster"
            className="inline-flex items-center rounded-xl bg-[#0055A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
          >
            Headmaster&apos;s Desk →
          </Link>
        </div>
      </section>
    </div>
  );
}
