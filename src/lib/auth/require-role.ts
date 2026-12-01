import 'server-only';

import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import type { Profile, ProfileRole } from '@/types/database';

export interface VerifiedSessionContext {
  userId: string;
  email: string | undefined;
  profile: Profile;
  aal: string | null;
  mfaVerified: boolean;
}

const ADMIN_ROLES: ProfileRole[] = ['super_admin', 'headmaster', 'office_admin'];

interface RequireRoleOptions {
  requireMfa?: boolean;
  loginRedirect?: string;
  mfaRedirect?: string;
}

async function checkMfaVerified(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<{ verified: boolean; aal: string | null }> {
  const { data: rpcVerified, error: rpcError } = await supabase.rpc('is_mfa_verified');

  if (!rpcError) {
    return {
      verified: rpcVerified === true,
      aal: rpcVerified === true ? 'aal2' : 'aal1',
    };
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentLevel = aalData?.currentLevel ?? null;
  return {
    verified: currentLevel === 'aal2',
    aal: currentLevel,
  };
}

export async function requireRoleForPage(
  allowedRoles: ProfileRole[],
  options: RequireRoleOptions = {}
): Promise<VerifiedSessionContext> {
  const loginRedirect = options.loginRedirect ?? '/admin/login';
  const mfaRedirect = options.mfaRedirect ?? '/admin/mfa-setup';
  const requireMfa = options.requireMfa ?? allowedRoles.some((r) => ADMIN_ROLES.includes(r));

  if (!isSupabaseConfigured()) {
    redirect(`${loginRedirect}?reason=unconfigured`);
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect(loginRedirect);
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role, medium, is_active, created_at')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  if (profileError || !profile || !profile.is_active) {
    redirect(`${loginRedirect}?reason=unauthorized`);
  }

  if (!allowedRoles.includes(profile.role)) {
    redirect(`${loginRedirect}?reason=forbidden`);
  }

  const mfa = await checkMfaVerified(supabase);

  if (requireMfa && !mfa.verified) {
    redirect(mfaRedirect);
  }

  return {
    userId: user.id,
    email: user.email,
    profile,
    aal: mfa.aal,
    mfaVerified: mfa.verified,
  };
}

export async function verifyRoleForAction(
  allowedRoles: ProfileRole[],
  options: { requireMfa?: boolean } = {}
): Promise<
  | { ok: true; context: VerifiedSessionContext }
  | { ok: false; error: string }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: 'Supabase authentication is not configured in this environment.',
    };
  }

  const requireMfa = options.requireMfa ?? allowedRoles.some((r) => ADMIN_ROLES.includes(r));
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, error: 'Authentication required. Please sign in again.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role, medium, is_active, created_at')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  if (profileError || !profile || !profile.is_active) {
    return { ok: false, error: 'Active institutional profile not found.' };
  }

  if (!allowedRoles.includes(profile.role)) {
    return { ok: false, error: 'Your role does not have permission for this action.' };
  }

  const mfa = await checkMfaVerified(supabase);

  if (requireMfa && !mfa.verified) {
    return {
      ok: false,
      error: 'Email OTP two-factor verification is required.',
    };
  }

  return {
    ok: true,
    context: {
      userId: user.id,
      email: user.email,
      profile,
      aal: mfa.aal,
      mfaVerified: mfa.verified,
    },
  };
}
