import Link from 'next/link';
import { ArrowLeft, Clock } from 'lucide-react';
import { getPublicTenders } from '@/lib/data/queries';
import { Badge } from '@/components/ui/badge';
import { formatDateTimeIST, isDeadlineOpen } from '@/lib/utils';

export const revalidate = 300;
export const metadata = { title: 'Government Tenders & NIQ Register' };

export default async function TendersPage() {
  const tenders = await getPublicTenders();

  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Official Portal</span>
          </Link>
          <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
            Government Tenders &amp; Quotation Notices
          </h1>
          <p className="mt-2 text-sm text-[#FFF8E7]/85">
            Public procurement register with IST submission deadlines.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6">
        {tenders.map((tender) => {
          const isOpen =
            tender.status === 'open' && isDeadlineOpen(tender.submission_deadline);
          return (
            <div
              key={tender.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={isOpen ? 'success' : 'outline'} className="uppercase">
                    {isOpen ? 'Open' : 'Closed'}
                  </Badge>
                  <span className="font-mono text-xs font-semibold text-[#0055A0]">
                    {tender.reference_no}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#12284B]">{tender.title_en}</h2>
                {tender.title_bn && (
                  <p className="font-bengali text-xs text-[#438BC4]">{tender.title_bn}</p>
                )}
              </div>
              <div className="shrink-0 rounded-xl bg-[#FFF8E7] px-4 py-2.5 text-xs text-[#12284B]">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                  <span>Submission Deadline (IST)</span>
                </div>
                <div className="mt-0.5 font-medium">
                  {formatDateTimeIST(tender.submission_deadline)}
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
