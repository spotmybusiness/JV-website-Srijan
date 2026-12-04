import Link from 'next/link';
import { ArrowLeft, CalendarDays, Download } from 'lucide-react';
import { SEED_CALENDAR_ITEMS } from '@/lib/data/school-seed';
import { Badge } from '@/components/ui/badge';
import { formatDateIST } from '@/lib/utils';

export const revalidate = 300;
export const metadata = { title: 'Academic Calendar' };

function buildIcsDataUrl() {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jadavpur Vidyapith//Academic Calendar//EN',
    ...SEED_CALENDAR_ITEMS.flatMap((item) => {
      const compactDate = item.date.replaceAll('-', '');
      return [
        'BEGIN:VEVENT',
        `UID:${item.id}@jadavpurvidyapith.ac.in`,
        `DTSTART;VALUE=DATE:${compactDate}`,
        `SUMMARY:${item.titleEn}`,
        'END:VEVENT',
      ];
    }),
    'END:VCALENDAR',
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}

export default function AcademicCalendarPage() {
  const icsHref = buildIcsDataUrl();

  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6">
          <div>
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Official Portal</span>
            </Link>
            <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
              Academic Calendar &amp; Observances
            </h1>
          </div>

          <a
            href={icsHref}
            download="jadavpur-vidyapith-calendar.ics"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFF8E7] px-4 py-2.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export .ics Calendar</span>
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-3 px-4 py-10 sm:px-6">
        {SEED_CALENDAR_ITEMS.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0055A0]/10 text-[#0055A0]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#0055A0]">{formatDateIST(item.date)}</div>
                <h2 className="text-base font-bold text-[#12284B]">{item.titleEn}</h2>
                <p className="font-bengali text-xs text-[#438BC4]">{item.titleBn}</p>
              </div>
            </div>
            <Badge variant="sky" className="self-start uppercase sm:self-center">
              {item.category}
            </Badge>
          </div>
        ))}
      </section>
    </div>
  );
}
