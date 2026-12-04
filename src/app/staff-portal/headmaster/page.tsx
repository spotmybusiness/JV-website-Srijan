import { redirect } from 'next/navigation';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import {
  cleanEnvValue,
  getMissingFirebaseEnvVars,
  isFirebaseAdminConfigured,
  isFirebaseConfigured,
} from '@/lib/firebase/config';
import { HeadmasterGoogleLoginClient } from '@/components/staff-portal/HeadmasterGoogleLoginClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Headmaster Google Sign-In',
};

export default async function HeadmasterLoginPage() {
  const session = await getVerifiedFirebaseSession();
  if (session) {
    redirect('/staff-portal/dashboard');
  }

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <HeadmasterGoogleLoginClient
        firebaseConfigured={isFirebaseConfigured()}
        adminConfigured={isFirebaseAdminConfigured()}
        missingEnvVars={getMissingFirebaseEnvVars()}
        allowedEmailHint={cleanEnvValue(process.env.NEXT_PUBLIC_HEADMASTER_ALLOWED_EMAIL) || undefined}
      />
    </div>
  );
}
