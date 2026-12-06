'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { AlertCircle, ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { createGoogleAuthProvider, getFirebaseAuth } from '@/lib/firebase/client';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

interface AdminFirebaseLoginClientProps {
  firebaseConfigured: boolean;
  adminConfigured: boolean;
  missingEnvVars?: string[];
  onSwitchToHeadmaster?: () => void;
}

export function AdminFirebaseLoginClient({
  firebaseConfigured,
  adminConfigured,
  missingEnvVars = [],
  onSwitchToHeadmaster,
}: AdminFirebaseLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function verifyAndCreateSession(idToken: string) {
    const res = await fetch('/api/firebase/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, loginType: 'admin' }),
    });

    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      await signOut(getFirebaseAuth());
      throw new Error(data.error ?? 'Your account is not authorized for Admin access.');
    }
  }

  async function handleEmailLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!firebaseConfigured || !adminConfigured) {
      setErrorMsg('Firebase environment variables are not configured yet.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await cred.user.getIdToken();
      await verifyAndCreateSession(idToken);

      router.replace('/staff-portal/dashboard');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        setErrorMsg(
          'Invalid email or password. Make sure Email/Password sign-in is enabled and this user is added in Firebase Console → Authentication → Users.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password sign-in is disabled. Enable it in Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setErrorMsg(
          `Domain "${host}" is not authorized in Firebase Console. Add "${host}" under Authentication → Settings → Authorized domains.`
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Admin sign-in failed.');
      }
      setLoading(false);
    }
  }

  async function handleGoogleAdminLogin() {
    if (!firebaseConfigured || !adminConfigured) {
      setErrorMsg('Firebase environment variables are not configured yet.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithPopup(auth, createGoogleAuthProvider());
      const idToken = await cred.user.getIdToken();
      await verifyAndCreateSession(idToken);

      router.replace('/staff-portal/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Admin sign-in failed.');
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
              <p className="font-bengali text-xs text-[#FFF8E7]/85">অ্যাডমিন পোর্টাল</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#8CC1E9]/40 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Admin Auth
          </span>
        </div>
        <CardTitle className="mt-4 font-editorial text-2xl text-white">
          School Admin Login
        </CardTitle>
        <CardDescription className="text-[#8CC1E9]/95">
          Publish notices, upload PDFs &amp; manage Class V–XII, General, Public &amp; Tender
          sections.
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

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fb-admin-email">Admin Email Address</Label>
            <Input
              id="fb-admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@jadavpurvidyapith.ac.in"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fb-admin-password">Password</Label>
            <Input
              id="fb-admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Firebase Admin password"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !firebaseConfigured || !adminConfigured}
            className="w-full"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Signing In...' : 'Sign In as Admin'}</span>
          </Button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#438BC4]/20" />
          <span className="mx-3 shrink-0 text-[10px] font-bold uppercase tracking-widest text-[#12284B]/50">
            Or Authorized Google Admin
          </span>
          <div className="flex-grow border-t border-[#438BC4]/20" />
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={loading || !firebaseConfigured || !adminConfigured}
          onClick={handleGoogleAdminLogin}
          className="w-full gap-2"
        >
          <svg className="h-4 w-4 shrink-0 text-[#0055A0]" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>Sign In with Authorized Admin Google</span>
        </Button>

        <div className="rounded-xl border border-[#438BC4]/25 bg-slate-50 p-3.5 text-center text-xs text-[#12284B]/80">
          <span>Signing in as Headmaster? </span>
          {onSwitchToHeadmaster ? (
            <button
              type="button"
              onClick={onSwitchToHeadmaster}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#0055A0] hover:underline"
            >
              <span>Click here for Headmaster Login</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/staff-portal"
              className="inline-flex items-center gap-1 font-bold text-[#0055A0] hover:underline"
            >
              <span>Click here for Headmaster Login</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#438BC4]/15 pt-3 text-[11px] text-[#12284B]/65">
          <span>Authorized office credentials only</span>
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
