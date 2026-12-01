'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, LogOut, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

interface MfaSetupClientProps {
  userEmail: string;
  roleLabel: string;
  initialSentState?: string;
  initialError?: string;
}

export function MfaSetupClient({
  userEmail,
  roleLabel,
  initialSentState,
  initialError,
}: MfaSetupClientProps) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [sentState, setSentState] = useState<string | undefined>(initialSentState);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError ?? null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSendOtp() {
    setErrorMsg(null);
    setInfoMsg(null);
    setSending(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: userEmail,
        options: {
          shouldCreateUser: false,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setSending(false);
        return;
      }

      setSentState('1');
      setInfoMsg(`A fresh verification code has been sent to ${userEmail}.`);
      setSending(false);
    } catch {
      setErrorMsg('Failed to dispatch email verification code.');
      setSending(false);
    }
  }

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setVerifying(true);

    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.verifyOtp({
        email: userEmail,
        token: code.trim(),
        type: 'email',
      });

      if (otpError) {
        setErrorMsg(otpError.message);
        setVerifying(false);
        return;
      }

      const { error: rpcError } = await supabase.rpc('complete_admin_email_otp_step');
      if (rpcError) {
        const lower = rpcError.message.toLowerCase();
        if (lower.includes('complete_admin_email_otp_step') || lower.includes('could not find the function')) {
          setErrorMsg(
            'Database function complete_admin_email_otp_step is missing. Please run supabase/migrations/0005_email_otp_mfa.sql in Supabase SQL Editor.'
          );
        } else {
          setErrorMsg(rpcError.message);
        }
        setVerifying(false);
        return;
      }

      router.push('/admin/notices');
      router.refresh();
    } catch {
      setErrorMsg('Verification failed. Please check the numeric code from your email and try again.');
      setVerifying(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <Card className="mx-auto w-full max-w-lg border-[#438BC4]/35 shadow-lg">
      <CardHeader className="border-b border-[#438BC4]/20 bg-[#12284B] text-white rounded-t-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0055A0] text-[#FFF8E7]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="font-editorial text-xl text-white">
              Email OTP Two-Factor Verification
            </CardTitle>
            <CardDescription className="text-[#8CC1E9]">
              Signed in as {userEmail} ({roleLabel})
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 p-6">
        {(sentState === '1' || sentState === 'cooldown') && !infoMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/80 p-3 text-xs font-medium text-[#12284B]">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
            <span>
              {sentState === 'cooldown'
                ? `A verification code was recently sent to ${userEmail}. Check your inbox (and spam folder) and enter it below.`
                : `We sent a verification code to ${userEmail}. Check your inbox (and spam folder) and enter it below.`}
            </span>
          </div>
        )}

        {infoMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{infoMsg}</span>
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

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email-otp-code">Email Verification Code</Label>
            <Input
              id="email-otp-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6,10}"
              minLength={6}
              maxLength={10}
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              className="font-mono text-center text-lg tracking-[0.35em]"
            />
          </div>

          <Button type="submit" disabled={verifying || sending} className="w-full">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{verifying ? 'Verifying Code...' : 'Verify Code & Open Notice CMS'}</span>
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#438BC4]/15 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={sending || verifying}
            onClick={handleSendOtp}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{sending ? 'Sending...' : 'Send / Resend Email Code'}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </Button>
        </div>

        <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-[#12284B]/70">
          Tip: If your email shows a Magic Link instead of a numeric code, open{' '}
          <strong>Supabase Dashboard → Authentication → Email Templates → Magic Link</strong> and
          include <code className="font-mono font-semibold text-[#0055A0]">{'{{ .Token }}'}</code>{' '}
          in the email body.
        </p>
      </CardContent>
    </Card>
  );
}
