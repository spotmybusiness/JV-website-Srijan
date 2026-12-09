import Link from 'next/link';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { isNoticeReleasedNow, listFirebaseNotices } from '@/lib/firebase/notices';
import { SectionNoticesDirectoryClient } from '@/components/staff-portal/SectionNoticesDirectoryClient';

export const revalidate = 60;

export const metadata = {
  title: 'Section-Wise Circulars & Tenders',
  description:
    'Browse official PDFs and descriptions for Class 5 to Class 12, General Notices, Public Notices, and Tender Notices.',
};

export default async function StaffPortalPublicNoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const params = await searchParams;
  const allNotices = await listFirebaseNotices(undefined, 150);
  const notices = allNotices.filter((item) => isNoticeReleasedNow(item));

  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/notices"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Main Notice Board</span>
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#FFF8E7] hover:bg-[#0055A0]"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
              <span>Official Portal</span>
            </Link>
          </div>
          <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
            Class-Wise &amp; Institutional Notices Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFF8E7]/85">
            Official circulars, PDF attachments, and announcements across Class 5 to Class 12,
            General Notices, Public Notices, and Tender Notices.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SectionNoticesDirectoryClient
          notices={notices}
          initialSection={params.section}
        />
      </section>
    </div>
  );
}
