import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { MfaSetupClient } from '@/components/admin/MfaSetupClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Profile } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Email OTP Verification',
};

export default async function AdminMfaSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect('/admin/login?reason=unconfigured');
  }

  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect('/admin/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, medium, is_active, created_at')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  if (!profile || !profile.is_active) {
    return (
      <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
        <Card className="w-full max-w-lg border-amber-300 shadow-lg">
          <CardHeader className="border-b border-[#438BC4]/20 bg-[#12284B] text-white rounded-t-2xl">
            <CardTitle className="font-editorial text-xl text-white">
              Super Admin Profile Setup Required
            </CardTitle>
            <CardDescription className="text-[#8CC1E9]">
              Signed in as {user.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 p-6 text-xs text-[#12284B]">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-[#FFF8E7] p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
              <span>
                Your Auth user exists, but no active row was found in{' '}
                <code className="font-mono font-bold">public.profiles</code>. Run{' '}
                <code className="font-mono font-bold">0005_email_otp_mfa.sql</code> (or run the SQL
                snippet below in Supabase SQL Editor):
              </span>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-[#12284B] p-3 font-mono text-[11px] text-[#FFF8E7]">
{`INSERT INTO public.profiles (id, full_name, role, medium, is_active)
VALUES ('${user.id}', 'Super Admin', 'super_admin', 'both', true)
ON CONFLICT (id) DO UPDATE SET role = 'super_admin', is_active = true;`}
            </pre>
            <div className="flex justify-end">
              <Link
                href="/admin/login"
                className="rounded-lg bg-[#0055A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
              >
                Back to Admin Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!['super_admin', 'headmaster', 'office_admin'].includes(profile.role)) {
    redirect('/admin/login?reason=forbidden');
  }

  const { data: rpcVerified, error: rpcError } = await supabase.rpc('is_mfa_verified');
  if (!rpcError && rpcVerified === true) {
    redirect('/admin/notices');
  }

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <MfaSetupClient
        userEmail={user.email ?? 'staff@jadavpurvidyapith.ac.in'}
        roleLabel={profile.role}
        initialSentState={params.sent}
        initialError={params.error}
      />
    </div>
  );
}
