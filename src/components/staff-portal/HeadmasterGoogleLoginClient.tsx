'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getRedirectResult, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { createGoogleAuthProvider, getFirebaseAuth } from '@/lib/firebase/client';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface HeadmasterGoogleLoginClientProps {
  firebaseConfigured: boolean;
  adminConfigured: boolean;
  missingEnvVars?: string[];
  allowedEmailHint?: string;
  onSwitchToAdmin?: () => void;
}

export function HeadmasterGoogleLoginClient({
  firebaseConfigured,
  adminConfigured,
  missingEnvVars = [],
  allowedEmailHint,
  onSwitchToAdmin,
}: HeadmasterGoogleLoginClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function establishServerSession(idToken: string) {
    const res = await fetch('/api/firebase/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, loginType: 'headmaster' }),
    });

    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      const auth = getFirebaseAuth();
      await signOut(auth);
      throw new Error(
        data.error ?? 'Access denied. Only the designated Headmaster Google account is allowed.'
      );
    }
  }

  useEffect(() => {
    if (!firebaseConfigured || !adminConfigured) return;

    let cancelled = false;
    (async () => {
      try {
        const auth = getFirebaseAuth();
        const redirectResult = await getRedirectResult(auth);
        if (!redirectResult || cancelled) return;

        setLoading(true);
        setStatusMsg('Verifying Headmaster Google account...');
        const idToken = await redirectResult.user.getIdToken();
        await establishServerSession(idToken);
        if (!cancelled) {
          router.replace('/staff-portal/dashboard');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In verification failed.');
          setStatusMsg(null);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseConfigured, adminConfigured, router]);

  async function handleGoogleSignIn() {
    if (!firebaseConfigured || !adminConfigured) {
      setErrorMsg('Firebase environment variables are not fully configured yet.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setLoading(true);

    try {
      const auth = getFirebaseAuth();
      const provider = createGoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      setStatusMsg('Verifying authorized Headmaster email...');
      const idToken = await result.user.getIdToken();
      await establishServerSession(idToken);

      router.replace('/staff-portal/dashboard');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        try {
          const auth = getFirebaseAuth();
          await signInWithRedirect(auth, createGoogleAuthProvider());
          return;
        } catch (redirectErr) {
          setErrorMsg(
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Could not open Google Sign-In redirect.'
          );
        }
      } else if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google Sign-In popup was closed before completion.');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setErrorMsg(
          `Domain "${host}" is not authorized in Firebase Console. Go to Firebase Console → Authentication → Settings → Authorized domains and add "${host}".`
        );
      } else if (
        code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' ||
        code === 'auth/invalid-api-key'
      ) {
        setErrorMsg(
          'Firebase API Key is invalid. Check NEXT_PUBLIC_FIREBASE_API_KEY in Vercel Environment Variables (no quotes) and redeploy.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
      setStatusMsg(null);
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md border-white/25 bg-white shadow-2xl">
      <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#12284B] text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SchoolImagePlaceholder
              placeholderId="SCHOOL_CREST_EMBLEM"
              variant="crest"
              className="h-10 w-10 shrink-0"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8CC1E9]">
                Jadavpur Vidyapith
              </p>
              <p className="font-bengali text-xs text-[#FFF8E7]/85">প্রধান শিক্ষকের পোর্টাল</p>
            </div>
          </div>
          <span className="rounded-full border border-[#8CC1E9]/40 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
            Google Auth
          </span>
        </div>
        <CardTitle className="mt-4 font-editorial text-2xl text-white">
          Headmaster Login
        </CardTitle>
        <CardDescription className="text-[#8CC1E9]/95">
          Sign in with the designated Headmaster Google account to publish circulars &amp; PDF
          notices.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 p-6">
        {(!firebaseConfigured || !adminConfigured) && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-[#FFF8E7] p-3 text-xs text-[#12284B]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold">Firebase environment variables not detected yet</p>
              <p>
                Add these keys in <code className="font-mono font-bold">.env.local</code> (or
                Vercel Environment Variables) and restart/redeploy:
              </p>
              {missingEnvVars.length > 0 && (
                <p className="font-mono text-[11px] font-semibold text-[#0055A0]">
                  {missingEnvVars.join(', ')}
                </p>
              )}
            </div>
          </div>
        )}

        {allowedEmailHint && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/75 p-3 text-xs text-[#12284B]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
            <div>
              <p className="font-bold">Authorized Email Policy</p>
              <p className="mt-0.5 text-[#12284B]/75">
                Designated account:{' '}
                <span className="font-mono font-semibold text-[#0055A0]">
                  {allowedEmailHint}
                </span>
              </p>
            </div>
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

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        <Button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || !firebaseConfigured || !adminConfigured}
          className="h-11 w-full gap-2.5 bg-[#0055A0] text-sm font-bold text-white shadow-md hover:bg-[#12284B]"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>{loading ? 'Verifying Google Account...' : 'Sign In with Google'}</span>
        </Button>

        {/* Admin Redirect Prompt */}
        <div className="rounded-xl border border-[#438BC4]/25 bg-slate-50 p-3.5 text-center text-xs text-[#12284B]/80">
          <span>Not the Headmaster? </span>
          {onSwitchToAdmin ? (
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#0055A0] hover:underline"
            >
              <span>Click here for Admin Login</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/staff-portal/admin"
              className="inline-flex items-center gap-1 font-bold text-[#0055A0] hover:underline"
            >
              <span>Click here for Admin Login</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#438BC4]/15 pt-3 text-[11px] text-[#12284B]/80">
          <span>Google OAuth restricted access</span>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1 font-semibold text-[#12284B] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Official Portal
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
