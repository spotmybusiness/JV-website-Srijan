import { NextResponse } from 'next/server';
import {
  getAllowedAdminEmails,
  getAllowedHeadmasterEmails,
  getMissingFirebaseEnvVars,
  isFirebaseAdminConfigured,
  isFirebaseConfigured,
} from '@/lib/firebase/config';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const probe = searchParams.get('probe') === '1';

  const result: Record<string, unknown> = {
    ok: true,
    node: process.version,
    vercel: Boolean(process.env.VERCEL),
    firebaseConfigured: isFirebaseConfigured(),
    adminConfigured: isFirebaseAdminConfigured(),
    missingEnvVars: getMissingFirebaseEnvVars(),
    headmasterAllowlistCount: getAllowedHeadmasterEmails().length,
    adminAllowlistCount: getAllowedAdminEmails().length,
  };

  if (probe) {
    const imports: Record<string, string> = {};
    for (const mod of ['firebase-admin/app', 'firebase-admin/auth', 'firebase-admin/firestore', 'firebase-admin/storage']) {
      try {
        await import(/* webpackIgnore: true */ mod);
        imports[mod] = 'ok';
      } catch (err) {
        imports[mod] = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      }
    }
    result.probe = imports;
  }

  return NextResponse.json(result);
}
