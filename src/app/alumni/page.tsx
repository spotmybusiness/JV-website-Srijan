import { AlumniRegistrationClient } from '@/components/alumni/AlumniRegistrationClient';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export const revalidate = 300;
export const metadata = {
  title: 'Alumni Association • Welcome Back & Registration',
  description:
    'Reconnect with Jadavpur Vidyapith (Estd. 1957). Submit your Alumni Registration for Headmaster & Admin verification and view approved Membership Records.',
};

export default function AlumniPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Ex-Students Network • Since 1957
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Jadavpur Vidyapith Alumni • Welcome Back
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/85 sm:text-base">
            If you have fond memories of your association with Jadavpur Vidyapith and wish to stay
            connected with old acquaintances and school programmes, submit your details below.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <div className="grid items-center gap-8 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl lg:col-span-5">
            <SchoolImagePlaceholder
              placeholderId="GALLERY_ALUMNI_REUNION"
              className="h-64 w-full rounded-2xl"
            />
          </div>
          <div className="space-y-3 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
              Hello, Welcome Back
            </p>
            <h2 className="font-editorial text-2xl font-bold text-[#12284B] sm:text-3xl">
              Connecting Generations of Vidyapith Scholars
            </h2>
            <ul className="space-y-1.5 text-sm text-[#12284B]/85">
              <li>• Get connected with old classmates, seniors, and remembered teachers.</li>
              <li>• Receive updates on Foundation Day observances and reunions at Jadavpur Vidyapith.</li>
              <li>
                • Approved entries appear publicly in Membership Records after verification by the
                Headmaster or School Admin.
              </li>
            </ul>
          </div>
        </div>

        <AlumniRegistrationClient />
      </section>
    </div>
  );
}
