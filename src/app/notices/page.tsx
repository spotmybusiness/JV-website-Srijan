import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublicClasses, getPublicNotices } from '@/lib/data/queries';
import { NoticesBoardClient } from '@/components/portal/NoticesBoardClient';

export const revalidate = 300;

export const metadata = {
  title: 'Bilingual Notice Board',
  description:
    'Official bilingual (English & Bengali) circulars, exam schedules, admission notices, and urgent announcements from Jadavpur Vidyapith.',
};

export default async function NoticesPage() {
  const [{ notices, source }, classes] = await Promise.all([
    getPublicNotices(),
    getPublicClasses(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Official Portal</span>
          </Link>
          <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
            Official Bilingual Notice Board
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFF8E7]/85">
            Circulars, examination timetables, BSP Transfer Certificate instructions, and holiday
            notifications in English &amp; বাংলা.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <NoticesBoardClient notices={notices} classes={classes} dataSource={source} />
      </section>
    </div>
  );
}
