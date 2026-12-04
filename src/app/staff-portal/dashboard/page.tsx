import { redirect } from 'next/navigation';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { listFirebaseNotices } from '@/lib/firebase/notices';
import { StaffDashboardClient } from '@/components/staff-portal/StaffDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Headmaster & Admin Upload Studio',
};

export default async function StaffPortalDashboardPage() {
  const session = await getVerifiedFirebaseSession();
  if (!session) {
    redirect('/staff-portal');
  }

  const notices = await listFirebaseNotices(undefined, 150);

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
            Firebase Institutional CMS • Classes V–XII, General, Public &amp; Tender
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-bold">
            Notice &amp; PDF Upload Dashboard
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <StaffDashboardClient user={session} initialNotices={notices} />
      </div>
    </div>
  );
}
