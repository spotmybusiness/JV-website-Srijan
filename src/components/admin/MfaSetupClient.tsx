'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

interface MfaSetupClientProps {
  userEmail: string;
  roleLabel: string;
  initialFactorId: string | null;
}

export function MfaSetupClient({
  userEmail,
  roleLabel,
  initialFactorId,
}: MfaSetupClientProps) {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(initialFactorId);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleEnroll() {
    setErrorMsg(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Jadavpur Vidyapith Authenticator',
      });

      if (error || !data) {
        setErrorMsg(error?.message ?? 'Could not initialize TOTP enrollment.');
        setLoading(false);
        return;
      }

      setFactorId(data.id);
      setQrSvg(data.totp.qr_code);
      setSecret(data.totp.secret);
      setLoading(false);
    } catch {
      setErrorMsg('Failed to start TOTP setup.');
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!factorId) {
      setErrorMsg('Enroll an authenticator app first.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: code.trim(),
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      router.push('/admin/notices');
      router.refresh();
    } catch {
      setErrorMsg('Verification failed. Please check the 6-digit code and try again.');
      setLoading(false);
    }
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
              Two-Factor Authenticator Verification (AAL2)
            </CardTitle>
            <CardDescription className="text-[#8CC1E9]">
              Signed in as {userEmail} ({roleLabel})
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 p-6">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!factorId && (
          <div className="space-y-4 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/60 p-4">
            <p className="text-sm leading-relaxed text-[#12284B]">
              Admin &amp; Headmaster accounts require free TOTP Two-Factor Authentication using an
              Authenticator App (Google Authenticator, Microsoft Authenticator, or 1Password).
            </p>
            <Button onClick={handleEnroll} disabled={loading} className="w-full">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Generating QR Code...' : 'Setup Authenticator App'}</span>
            </Button>
          </div>
        )}

        {qrSvg && (
          <div className="space-y-3 rounded-xl border border-[#438BC4]/25 bg-white p-4 text-center">
            <p className="text-xs font-semibold text-[#12284B]">
              Scan this QR code in your Authenticator App:
            </p>
            <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-xl border border-[#438BC4]/20 bg-white p-2">
              <Image
                src={qrSvg}
                alt="TOTP QR Code"
                width={168}
                height={168}
                unoptimized
              />
            </div>
            {secret && (
              <div className="rounded-lg bg-[#FFF8E7] px-3 py-2 font-mono text-xs text-[#12284B] break-all">
                Manual Key: {secret}
              </div>
            )}
          </div>
        )}

        {factorId && (
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="totp-code">6-Digit Authenticator Code</Label>
              <Input
                id="totp-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="font-mono text-center text-lg tracking-[0.35em]"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Verifying...' : 'Verify & Open Notice CMS'}</span>
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
