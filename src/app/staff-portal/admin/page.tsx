import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import {
  getMissingFirebaseEnvVars,
  isFirebaseAdminConfigured,
  isFirebaseConfigured,
} from '@/lib/firebase/config';
import { AdminFirebaseLoginClient } from '@/components/staff-portal/AdminFirebaseLoginClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Administration Login • School Admin',
};

export default async function AdminFirebaseLoginPage() {
  const session = await getVerifiedFirebaseSession();
  if (session) {
    redirect('/staff-portal/dashboard');
  }

  return (
    <div className="relative flex min-h-[84svh] items-center justify-center overflow-hidden bg-[#12284B] px-3.5 py-10 sm:px-6 sm:py-14">
      <Image
        src="/images/home-hero-banner-3.jpg"
        alt="Jadavpur Vidyapith main campus gate"
        fill
        unoptimized
        priority
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#12284B]/84 via-[#12284B]/74 to-[#0055A0]/65 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md">
        <AdminFirebaseLoginClient
          firebaseConfigured={isFirebaseConfigured()}
          adminConfigured={isFirebaseAdminConfigured()}
          missingEnvVars={getMissingFirebaseEnvVars()}
        />
      </div>
    </div>
  );
}
