import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminAuth } from '@/lib/firebase/admin';
import {
  authorizeDecodedFirebaseUser,
  FIREBASE_SESSION_COOKIE,
  FIREBASE_SESSION_MAX_AGE_MS,
} from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const sessionRequestSchema = z.object({
  idToken: z.string().min(20),
  loginType: z.enum(['headmaster', 'admin']),
});

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Firebase Admin SDK is not configured on the server. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
      },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = sessionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Missing or invalid authentication token.' },
      { status: 400 }
    );
  }

  try {
    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(parsed.data.idToken, true);

    const authResult = await authorizeDecodedFirebaseUser(decoded, parsed.data.loginType);
    if (!authResult.ok) {
      return NextResponse.json(
        { ok: false, error: authResult.error },
        { status: authResult.status }
      );
    }

    if (decoded.role !== authResult.user.role) {
      await adminAuth.setCustomUserClaims(authResult.user.uid, {
        role: authResult.user.role,
      });
    }

    const sessionCookie = await adminAuth.createSessionCookie(parsed.data.idToken, {
      expiresIn: FIREBASE_SESSION_MAX_AGE_MS,
    });

    const response = NextResponse.json({
      ok: true,
      user: authResult.user,
    });

    response.cookies.set(FIREBASE_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: Math.floor(FIREBASE_SESSION_MAX_AGE_MS / 1000),
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Firebase token verification failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 401 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
