import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { updateDonationQrConfig } from '@/lib/firebase/alumni-donations';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const configSchema = z.object({
  enabled: z.boolean().optional(),
  qrImageUrl: z
    .string()
    .trim()
    .refine(
      (url) =>
        !url ||
        url.startsWith('/api/firebase/media/') ||
        url.startsWith('/images/') ||
        url.startsWith('https://'),
      'QR image URL must be an uploaded media path or valid HTTPS URL.'
    )
    .optional()
    .nullable(),
  qrStoragePath: z.string().trim().max(240).optional().nullable(),
  payeeName: z.string().trim().min(2).max(120).optional(),
  upiId: z.string().trim().max(120).optional().nullable(),
  bankDetails: z.string().trim().max(500).optional().nullable(),
  instructions: z.string().trim().max(800).optional().nullable(),
});

export async function PATCH(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required. Please sign in as Headmaster or Admin.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid QR configuration.' },
      { status: 400 }
    );
  }

  const qrConfig = await updateDonationQrConfig(parsed.data, session.email);
  revalidatePath('/donate');
  revalidatePath('/alumni/donate');
  revalidatePath('/staff-portal/dashboard');
  return NextResponse.json({ ok: true, qrConfig });
}
