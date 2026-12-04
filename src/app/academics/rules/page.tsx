import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const revalidate = 300;
export const metadata = { title: 'School Rules & Regulations' };

const RULES = [
  {
    title: 'Attendance & Punctuality',
    body: 'Students must attend morning prayer assembly in complete school uniform. A minimum of 75% attendance is mandatory as per WBBSE & WBCHSE examination eligibility norms.',
  },
  {
    title: 'School Uniform & Identity Card',
    body: 'Every student must wear the prescribed school uniform and carry the official School Identity Card and School Diary on all instructional days.',
  },
  {
    title: 'Laboratory & Library Conduct',
    body: 'Strict safety discipline inside Physics, Chemistry, Biology, and Computer Laboratories. Library books must be returned within the issued due window.',
  },
  {
    title: 'Banglar Shiksha & Transfer Certificates',
    body: 'All Class XI admissions and outbound transfers require verified Banglar Shiksha Portal (BSP) documentation processed through the School Office.',
  },
];

export default function RulesPage() {
  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-10 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Official Portal</span>
          </Link>
          <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
            Rules &amp; Code of Conduct
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        {RULES.map((rule) => (
          <div
            key={rule.title}
            className="rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2 text-[#0055A0]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#12284B]">{rule.title}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#12284B]/80">{rule.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
