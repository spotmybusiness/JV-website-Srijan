import Link from 'next/link';
import { CheckCircle2, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const revalidate = 300;
export const metadata = { title: 'Admissions (Classes V–XI)' };

export default function AdmissionsPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Academic Intake • WBBSE &amp; WBCHSE
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Admissions &amp; Stream Eligibility
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Guidelines for Class V entry and Higher Secondary (Class XI — Science, Arts &amp;
            Commerce) admissions in Bengali &amp; English Medium.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-6">
            <Badge variant="navy">Secondary Wing</Badge>
            <h2 className="mt-3 font-editorial text-2xl font-bold text-[#12284B]">
              Class V – X (WBBSE)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#12284B]/80">
              Admissions to Class V and lateral vacancies (subject to seat availability) follow
              West Bengal School Education Department and Banglar Shiksha Portal (BSP) norms.
            </p>
          </div>

          <div className="rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-6">
            <Badge variant="default">Higher Secondary Wing</Badge>
            <h2 className="mt-3 font-editorial text-2xl font-bold text-[#12284B]">
              Class XI – XII (WBCHSE)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#12284B]/80">
              Streams offered: <strong>Science</strong>, <strong>Arts</strong>, and{' '}
              <strong>Commerce</strong> across Bengali &amp; English Medium. Admission is strictly
              merit-based on Madhyamik / equivalent marks.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
            Mandatory Document Verification Checklist
          </h2>
          <ul className="mt-4 grid gap-3 text-sm text-[#12284B]/85 sm:grid-cols-2">
            {[
              'Banglar Shiksha Portal (BSP) generated Transfer Certificate (TC)',
              'Original & self-attested Madhyamik Marksheet & Admit Card (for Class XI)',
              'Birth Certificate / Age Proof & Aadhaar Card copy',
              'SC/ST/OBC/PH Certificate (if claiming reservation)',
              'Two recent passport-size colour photographs',
              'Printed Admission Verification Form from School Office',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[#438BC4]/20 pt-5">
            <Link
              href="/notices"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Check Admission Notices &amp; BSP TC Circular</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
