import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const revalidate = 300;
export const metadata = { title: 'Alumni Membership' };

export default function AlumniMembershipPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link
            href="/alumni"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Alumni</span>
          </Link>
          <h1 className="mt-3 font-editorial text-4xl font-bold">
            Alumni Membership Guidelines
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/60 p-8">
          <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
            Registration &amp; Verification
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#12284B]/80">
            Former students of Jadavpur Vidyapith (Madhyamik or Higher Secondary batches) may
            contact the School Office / Alumni Desk with batch details and passing year for
            enrollment into the Alumni Directory.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
          >
            Contact Alumni Office →
          </Link>
        </div>
      </section>
    </div>
  );
}
