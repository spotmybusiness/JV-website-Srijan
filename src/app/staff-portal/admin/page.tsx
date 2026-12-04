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
  title: 'Admin Firebase Sign-In',
};

export default async function AdminFirebaseLoginPage() {
  const session = await getVerifiedFirebaseSession();
  if (session) {
    redirect('/staff-portal/dashboard');
  }

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <AdminFirebaseLoginClient
        firebaseConfigured={isFirebaseConfigured()}
        adminConfigured={isFirebaseAdminConfigured()}
        missingEnvVars={getMissingFirebaseEnvVars()}
      />
    </div>
  );
}
