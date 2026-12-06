import 'server-only';

import { cookies } from 'next/headers';
import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  getAllowedAdminEmails,
  getAllowedHeadmasterEmails,
  isFirebaseAdminConfigured,
} from '@/lib/firebase/config';

export const FIREBASE_SESSION_COOKIE = 'jv_fb_session';
export const FIREBASE_SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export type FirebaseStaffRole = 'headmaster' | 'admin';

export interface FirebaseVerifiedUser {
  uid: string;
  email: string;
  name: string;
  picture: string | null;
  role: FirebaseStaffRole;
  signInProvider: string | null;
}

interface StaffAccessDoc {
  headmasterEmails?: string[];
  adminEmails?: string[];
}

const ACCESS_LIST_CACHE_TTL_MS = 60_000;
let cachedDbAccess: {
  headmasterEmails: string[];
  adminEmails: string[];
  expiresAtMs: number;
} | null = null;

async function getFirestoreAccessLists(): Promise<{
  headmasterEmails: string[];
  adminEmails: string[];
}> {
  if (cachedDbAccess && cachedDbAccess.expiresAtMs > Date.now()) {
    return {
      headmasterEmails: cachedDbAccess.headmasterEmails,
      adminEmails: cachedDbAccess.adminEmails,
    };
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb().collection('staff_access').doc('config').get();
    if (!snap.exists) {
      cachedDbAccess = {
        headmasterEmails: [],
        adminEmails: [],
        expiresAtMs: Date.now() + ACCESS_LIST_CACHE_TTL_MS,
      };
      return { headmasterEmails: [], adminEmails: [] };
    }
    const data = snap.data() as StaffAccessDoc | undefined;
    const hm = Array.isArray(data?.headmasterEmails)
      ? data.headmasterEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
      : [];
    const adm = Array.isArray(data?.adminEmails)
      ? data.adminEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
      : [];
    cachedDbAccess = {
      headmasterEmails: hm,
      adminEmails: adm,
      expiresAtMs: Date.now() + ACCESS_LIST_CACHE_TTL_MS,
    };
    return { headmasterEmails: hm, adminEmails: adm };
  } catch {
    return { headmasterEmails: [], adminEmails: [] };
  }
}

export async function authorizeDecodedFirebaseUser(
  decoded: DecodedIdToken,
  requestedRole?: FirebaseStaffRole
): Promise<
  | { ok: true; user: FirebaseVerifiedUser }
  | { ok: false; status: number; error: string }
> {
  const email = decoded.email?.trim().toLowerCase();
  if (!email) {
    return {
      ok: false,
      status: 403,
      error: 'Authenticated account does not expose a verified email address.',
    };
  }

  const signInProvider = decoded.firebase?.sign_in_provider ?? null;
  const envHeadmaster = getAllowedHeadmasterEmails();
  const envAdmin = getAllowedAdminEmails();
  const claimRole = typeof decoded.role === 'string' ? decoded.role : null;

  const isGoogleVerified = signInProvider === 'google.com' && decoded.email_verified === true;
  const matchedEnvHeadmaster = envHeadmaster.includes(email);
  const matchedEnvAdmin = envAdmin.includes(email) || claimRole === 'admin';

  // Fast path: skip Firestore round-trip whenever env allowlist already resolves authorization
  let dbHeadmasters: string[] = [];
  let dbAdmins: string[] = [];
  if (
    (requestedRole === 'headmaster' && !matchedEnvHeadmaster) ||
    (requestedRole === 'admin' && !matchedEnvAdmin) ||
    (!requestedRole && !matchedEnvHeadmaster && !matchedEnvAdmin)
  ) {
    const dbAccess = await getFirestoreAccessLists();
    dbHeadmasters = dbAccess.headmasterEmails;
    dbAdmins = dbAccess.adminEmails;
  }

  const allowedHeadmasters = Array.from(new Set([...envHeadmaster, ...dbHeadmasters]));
  const allowedAdmins = Array.from(new Set([...envAdmin, ...dbAdmins]));

  const isAllowedHeadmaster = allowedHeadmasters.includes(email);
  const isAllowedAdmin = allowedAdmins.includes(email) || claimRole === 'admin';

  if (requestedRole === 'headmaster') {
    if (!isGoogleVerified) {
      return {
        ok: false,
        status: 403,
        error: 'Headmaster login strictly requires Google Authentication with a verified email.',
      };
    }
    if (allowedHeadmasters.length === 0) {
      return {
        ok: false,
        status: 500,
        error:
          'Headmaster email allowlist is not configured. Set HEADMASTER_ALLOWED_EMAILS in environment variables or staff_access/config in Firestore.',
      };
    }
    if (!isAllowedHeadmaster) {
      return {
        ok: false,
        status: 403,
        error: `Access denied for ${email}. Only the designated Headmaster Google account may sign in here.`,
      };
    }

    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email,
        name: decoded.name || 'Headmaster',
        picture: decoded.picture || null,
        role: 'headmaster',
        signInProvider,
      },
    };
  }

  if (requestedRole === 'admin') {
    if (allowedAdmins.length === 0 && claimRole !== 'admin') {
      return {
        ok: false,
        status: 500,
        error:
          'Admin allowlist is not configured. Set ADMIN_ALLOWED_EMAILS in environment variables or staff_access/config in Firestore.',
      };
    }
    if (!isAllowedAdmin) {
      return {
        ok: false,
        status: 403,
        error: `Access denied for ${email}. This account is not authorized as a School Admin.`,
      };
    }

    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email,
        name: decoded.name || 'School Admin',
        picture: decoded.picture || null,
        role: 'admin',
        signInProvider,
      },
    };
  }

  // Auto-resolve role from existing session cookie
  if (isAllowedHeadmaster && isGoogleVerified) {
    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email,
        name: decoded.name || 'Headmaster',
        picture: decoded.picture || null,
        role: 'headmaster',
        signInProvider,
      },
    };
  }

  if (isAllowedAdmin) {
    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email,
        name: decoded.name || 'School Admin',
        picture: decoded.picture || null,
        role: 'admin',
        signInProvider,
      },
    };
  }

  return {
    ok: false,
    status: 403,
    error: 'Your Firebase account is not authorized for Headmaster or Admin access.',
  };
}

export async function getVerifiedFirebaseSession(): Promise<FirebaseVerifiedUser | null> {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;
    if (!sessionCookie) {
      return null;
    }

    const { getAdminAuth } = await import('@/lib/firebase/admin');
    // Verify signature & expiration locally without an extra network round-trip on every render
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, false);
    const authResult = await authorizeDecodedFirebaseUser(decoded);
    if (!authResult.ok) {
      return null;
    }
    return authResult.user;
  } catch {
    return null;
  }
}
