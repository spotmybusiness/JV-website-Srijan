import { redirect } from 'next/navigation';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import {
  getDonationQrConfig,
  listAllAlumniApplications,
  listAllDonationConfirmations,
} from '@/lib/firebase/alumni-donations';
import { listFirebaseNotices } from '@/lib/firebase/notices';
import {
  getSparkMediaStats,
  listFirebaseEvents,
  listFirebaseGalleryPhotos,
} from '@/lib/firebase/media-content';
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

  const [
    notices,
    events,
    galleryPhotos,
    sparkStats,
    alumniRequests,
    donationQrConfig,
    donationConfirmations,
  ] = await Promise.all([
    listFirebaseNotices(undefined, 150),
    listFirebaseEvents(100),
    listFirebaseGalleryPhotos(200),
    getSparkMediaStats(),
    listAllAlumniApplications(250),
    getDonationQrConfig(),
    listAllDonationConfirmations(250),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
            Firebase Institutional CMS • Notices (V–XII), Alumni, Donations &amp; Media
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-bold">
            Headmaster &amp; Admin Upload Studio
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <StaffDashboardClient
          user={session}
          initialNotices={notices}
          initialEvents={events}
          initialGalleryPhotos={galleryPhotos}
          sparkStats={sparkStats}
          initialAlumniRequests={alumniRequests}
          initialDonationQrConfig={donationQrConfig}
          initialDonationConfirmations={donationConfirmations}
        />
      </div>
    </div>
  );
}
