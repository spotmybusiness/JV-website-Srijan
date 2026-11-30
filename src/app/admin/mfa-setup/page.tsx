import { redirect } from 'next/navigation';
import { requireRoleForPage } from '@/lib/auth/require-role';
import { createClient } from '@/lib/supabase/server';
import { MfaSetupClient } from '@/components/admin/MfaSetupClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'MFA Setup & Verification',
};

export default async function AdminMfaSetupPage() {
  const session = await requireRoleForPage(
    ['super_admin', 'headmaster', 'office_admin'],
    { requireMfa: false }
  );

  if (session.aal === 'aal2') {
    redirect('/admin/notices');
  }

  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <MfaSetupClient
        userEmail={session.email ?? 'staff@jadavpurvidyapith.ac.in'}
        roleLabel={session.profile.role}
        initialFactorId={verifiedTotp?.id ?? null}
      />
    </div>
  );
}
