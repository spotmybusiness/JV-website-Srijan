'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

interface AdminLoginFormProps {
  roleParam: 'admin' | 'headmaster';
  supabaseConfigured: boolean;
  reason?: string;
}

export function AdminLoginForm({
  roleParam,
  supabaseConfigured,
  reason,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isHeadmaster = roleParam === 'headmaster';
  const Icon = isHeadmaster ? UserCheck : ShieldCheck;

  const reasonBanner =
    reason === 'unconfigured'
      ? 'Supabase credentials are not configured in .env.local yet. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to authenticate.'
      : reason === 'unauthorized'
        ? 'Your account does not have an active institutional profile in public.profiles.'
        : reason === 'forbidden'
          ? 'Your profile role is not authorized to access the Administration CMS.'
          : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabaseConfigured) {
      setErrorMsg('Supabase environment variables must be configured before signing in.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const normalizedEmail = email.trim();
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setSubmitting(false);
        return;
      }

      const { data: alreadyVerified, error: checkError } = await supabase.rpc('is_mfa_verified');
      if (!checkError && alreadyVerified === true) {
        router.push('/admin/notices');
        router.refresh();
        return;
      }

      const { error: stepError } = await supabase.rpc('record_admin_password_step');
      if (stepError) {
        const lower = stepError.message.toLowerCase();
        if (lower.includes('record_admin_password_step') || lower.includes('could not find the function')) {
          setErrorMsg(
            'Email OTP MFA migration is not applied yet. Please run supabase/migrations/0005_email_otp_mfa.sql in your Supabase SQL Editor.'
          );
        } else {
          setErrorMsg(stepError.message);
        }
        setSubmitting(false);
        return;
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: false,
        },
      });

      if (otpError) {
        const lower = otpError.message.toLowerCase();
        if (lower.includes('seconds') || lower.includes('rate limit')) {
          router.push('/admin/mfa-setup?sent=cooldown');
        } else {
          router.push(`/admin/mfa-setup?error=${encodeURIComponent(otpError.message)}`);
        }
        router.refresh();
        return;
      }

      router.push('/admin/mfa-setup?sent=1');
      router.refresh();
    } catch {
      setErrorMsg('Unable to connect to authentication service.');
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md border-[#438BC4]/35 shadow-lg">
      <CardHeader className="border-b border-[#438BC4]/15 bg-[#12284B] text-white rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0055A0] text-[#FFF8E7]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="rounded-full border border-[#8CC1E9]/40 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
            Email OTP MFA
          </span>
        </div>
        <CardTitle className="mt-4 font-editorial text-2xl text-white">
          {isHeadmaster ? 'Headmaster Portal Sign-In' : 'Office & Admin Sign-In'}
        </CardTitle>
        <CardDescription className="text-[#8CC1E9]/90">
          {isHeadmaster
            ? 'Executive institutional dashboard & audit oversight.'
            : 'Notice Board CMS, PDF circulars & urgent banner management.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 p-6">
        {reasonBanner && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-[#FFF8E7] p-3 text-xs text-[#12284B]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
            <span>{reasonBanner}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Official Email Address</Label>
            <Input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                isHeadmaster
                  ? 'headmaster@jadavpurvidyapith.ac.in'
                  : 'admin@jadavpurvidyapith.ac.in'
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter institutional password"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting || !supabaseConfigured}
            className="w-full"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Sending Email OTP...' : 'Sign In & Send Email OTP'}</span>
          </Button>
        </form>

        <div className="space-y-2 border-t border-[#438BC4]/15 pt-4 text-xs text-[#12284B]/70">
          <p>
            Public registration is disabled. Accounts are provisioned internally by the School
            Super Admin and verified via a one-time code sent to your official email.
          </p>
          <div className="flex items-center justify-between pt-1">
            <Link
              href={isHeadmaster ? '/admin/login?role=admin' : '/admin/login?role=headmaster'}
              className="font-bold text-[#0055A0] hover:underline"
            >
              Switch to {isHeadmaster ? 'Admin' : 'Headmaster'} Login
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center gap-1 font-semibold text-[#12284B] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Portal
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
