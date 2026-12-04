import Link from 'next/link';
import { SCHOOL_IDENTITY } from '@/lib/data/school-seed';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export const revalidate = 300;
export const metadata = { title: 'About Jadavpur Vidyapith' };

export default function AboutPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Established {SCHOOL_IDENTITY.estd} • Kolkata
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Jadavpur Vidyapith at a Glance
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            {SCHOOL_IDENTITY.affiliationEn}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SchoolImagePlaceholder
              placeholderId="INFRA_MAIN_BUILDING"
              className="h-72 w-full rounded-2xl sm:h-96"
            />
          </div>
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-editorial text-3xl font-bold text-[#12284B]">
              Nearly Seven Decades of Public Academic Excellence
            </h2>
            <p className="text-sm leading-relaxed text-[#12284B]/80 sm:text-base">
              Founded in 1957 in the academic heartland of Jadavpur, Kolkata, Jadavpur Vidyapith
              serves students from Class V to XII under WBBSE (Madhyamik) and WBCHSE (Higher
              Secondary — Science, Arts, and Commerce) across both Bengali and English Medium wings.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/about/headmaster"
                className="rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
              >
                Headmaster&apos;s Desk
              </Link>
              <Link
                href="/toppers"
                className="rounded-xl border border-[#438BC4]/35 bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#12284B] hover:bg-[#8CC1E9]"
              >
                Board Toppers
              </Link>
            </div>
          </div>
        </div>

        <div
          id="vision"
          className="scroll-mt-24 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/65 p-8"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
            Vision &amp; Mission
          </p>
          <h2 className="mt-2 font-editorial text-2xl font-bold text-[#12284B]">
            Accessible Excellence Rooted in Inquiry, Character &amp; Bilingual Heritage
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-[#12284B]/80 sm:text-base">
            Our mission is to provide equitable, high-rigour public education that nurtures scientific
            temperament, literary appreciation in Bengali and English, civic responsibility, and
            sustained merit across state board examinations.
          </p>
        </div>
      </section>
    </div>
  );
}
