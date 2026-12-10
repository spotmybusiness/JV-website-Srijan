import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import {
  cleanEnvValue,
  getMissingFirebaseEnvVars,
  isFirebaseAdminConfigured,
  isFirebaseConfigured,
} from '@/lib/firebase/config';
import { StaffPwaInstallManager } from '@/components/staff-portal/StaffPwaInstallManager';
import { StaffUnifiedLoginClient } from '@/components/staff-portal/StaffUnifiedLoginClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Administration Login • Headmaster',
  description:
    'Jadavpur Vidyapith Administration Login — Primary Headmaster Google Authentication & School Admin access.',
};

export default async function StaffPortalLoginPage() {
  const session = await getVerifiedFirebaseSession();
  if (session) {
    redirect('/staff-portal/dashboard');
  }

  return (
    <div className="relative flex min-h-[84svh] items-center justify-center overflow-hidden bg-[#12284B] px-3.5 py-10 sm:px-6 sm:py-14">
      <Image
        src="/images/INFRA_MAIN_BUILDING.jpg"
        alt="Jadavpur Vidyapith heritage campus building"
        fill
        sizes="100vw"
        priority
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#12284B]/86 via-[#12284B]/78 to-[#0055A0]/70"
      />

      <div className="relative z-10 w-full max-w-md space-y-4">
        <StaffPwaInstallManager variant="login" />
        <StaffUnifiedLoginClient
          initialMode="headmaster"
          firebaseConfigured={isFirebaseConfigured()}
          adminConfigured={isFirebaseAdminConfigured()}
          missingEnvVars={getMissingFirebaseEnvVars()}
          allowedEmailHint={cleanEnvValue(process.env.NEXT_PUBLIC_HEADMASTER_ALLOWED_EMAIL) || undefined}
        />
      </div>
    </div>
  );
}
