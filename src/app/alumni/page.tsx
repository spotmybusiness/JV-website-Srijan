import Link from 'next/link';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export const revalidate = 300;
export const metadata = { title: 'Alumni Association' };

export default function AlumniPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Ex-Students Network • Since 1957
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Jadavpur Vidyapith Alumni
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SchoolImagePlaceholder
              placeholderId="GALLERY_ALUMNI_REUNION"
              className="h-72 w-full rounded-2xl"
            />
          </div>
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-editorial text-3xl font-bold text-[#12284B]">
              Connecting Generations of Vidyapith Scholars
            </h2>
            <p className="text-sm leading-relaxed text-[#12284B]/80 sm:text-base">
              Alumni across academia, medicine, engineering, public service, and arts remain deeply
              connected with Jadavpur Vidyapith through Foundation Day observances and mentorship
              initiatives.
            </p>
            <Link
              href="/alumni/membership"
              className="inline-flex rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
            >
              Alumni Membership Information →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
