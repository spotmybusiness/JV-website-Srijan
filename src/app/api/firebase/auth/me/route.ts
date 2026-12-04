import { NextResponse } from 'next/server';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';

export async function GET() {
  const user = await getVerifiedFirebaseSession();
  if (!user) {
    return NextResponse.json({ ok: false, user: null }, { status: 401 });
  }
  return NextResponse.json({ ok: true, user });
}
