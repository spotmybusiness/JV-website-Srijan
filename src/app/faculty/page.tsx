import Link from 'next/link';
import { getPublicFaculty } from '@/lib/data/queries';
import { FacultyDirectoryClient } from '@/components/faculty/FacultyDirectoryClient';

export const revalidate = 300;
export const metadata = { title: 'Faculty & Staff Directory' };

export default async function FacultyPage() {
  const faculty = await getPublicFaculty();

  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Academic Mentorship &amp; Institutional Staff • Classes V–XII
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Faculty &amp; Staff Directory
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Led by Headmaster Sri Partha Pratim Baidya alongside dedicated WBSSC &amp; WBCHSE
            teachers and campus support staff.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <FacultyDirectoryClient faculty={faculty} />

        <div className="mt-12 flex flex-col justify-between gap-4 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#12284B]">
              Read the Headmaster&apos;s Message
            </h2>
            <p className="mt-1 text-xs text-[#12284B]/75">
              Institutional leadership note from Sri Partha Pratim Baidya.
            </p>
          </div>
          <Link
            href="/about/headmaster"
            className="inline-flex items-center self-start rounded-xl bg-[#0055A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#12284B] sm:self-auto"
          >
            Headmaster&apos;s Desk →
          </Link>
        </div>
      </section>
    </div>
  );
}
