import Link from 'next/link';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export const revalidate = 300;
export const metadata = { title: "Headmaster's Desk" };

export default function HeadmasterDeskPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Institutional Leadership
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            From the Headmaster&apos;s Desk
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7] p-4">
              <SchoolImagePlaceholder
                placeholderId="FACULTY_HEADMASTER"
                className="h-80 w-full rounded-xl"
              />
              <div className="mt-4">
                <h2 className="font-editorial text-xl font-bold text-[#12284B]">
                  Office of the Headmaster
                </h2>
                <p className="text-xs font-semibold text-[#0055A0]">
                  Jadavpur Vidyapith • [Verify Name &amp; Tenure]
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-2xl border border-[#438BC4]/20 bg-[#FFF8E7]/45 p-6 sm:p-8">
              <p className="font-editorial text-xl font-semibold leading-relaxed text-[#12284B]">
                &ldquo;Since 1957, Jadavpur Vidyapith has stood for disciplined scholarship, mutual
                respect, and accessible public education that empowers learners from every walk of
                life.&rdquo;
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#12284B]/80 sm:text-base">
                Across both Bengali and English media from Class V to XII, our teachers and staff
                remain committed to academic rigour, scientific curiosity, cultural expression, and
                transparent parent communication through our official portal at{' '}
                <span className="font-semibold text-[#0055A0]">jadavpurvidyapith.ac.in</span>.
              </p>
              <p className="mt-4 text-xs font-medium text-[#12284B]/65">
                Note: Official Headmaster signature note and photograph are scheduled for final
                institutional approval before launch.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/notices"
                className="rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
              >
                View Official Circulars
              </Link>
              <Link
                href="/admin/login?role=headmaster"
                className="rounded-xl border border-[#438BC4]/35 bg-white px-5 py-2.5 text-sm font-bold text-[#12284B] hover:bg-[#FFF8E7]"
              >
                Headmaster Portal Sign-In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
