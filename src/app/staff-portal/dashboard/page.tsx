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
  );
}
