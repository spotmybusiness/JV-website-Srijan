import { NextResponse } from 'next/server';
import {
  getAllowedAdminEmails,
  getAllowedHeadmasterEmails,
  getMissingFirebaseEnvVars,
  isFirebaseAdminConfigured,
  isFirebaseConfigured,
} from '@/lib/firebase/config';

export async function GET() {
  return NextResponse.json({
    ok: true,
    node: process.version,
    vercel: Boolean(process.env.VERCEL),
    firebaseConfigured: isFirebaseConfigured(),
    adminConfigured: isFirebaseAdminConfigured(),
    missingEnvVars: getMissingFirebaseEnvVars(),
    headmasterAllowlistCount: getAllowedHeadmasterEmails().length,
    adminAllowlistCount: getAllowedAdminEmails().length,
  });
}
