import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  deleteDonationConfirmation,
  updateDonationConfirmationStatus,
} from '@/lib/firebase/alumni-donations';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const patchSchema = z.object({
  status: z.enum(['pending', 'verified', 'rejected']),
  reviewNotes: z.string().trim().max(300).optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Missing confirmation ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid status update.' },
      { status: 400 }
    );
  }

  const record = await updateDonationConfirmationStatus(id, {
    status: parsed.data.status,
    reviewNotes: parsed.data.reviewNotes ?? null,
    verifiedByEmail: session.email,
    verifiedByRole: session.role,
  });

  if (!record) {
    return NextResponse.json(
      { ok: false, error: 'Donation confirmation not found.' },
      { status: 404 }
    );
  }

  revalidatePath('/staff-portal/dashboard');
  return NextResponse.json({ ok: true, record });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Missing confirmation ID.' }, { status: 400 });
  }

  const deleted = await deleteDonationConfirmation(id);
  if (!deleted) {
    return NextResponse.json(
      { ok: false, error: 'Donation confirmation not found.' },
      { status: 404 }
    );
  }

  revalidatePath('/staff-portal/dashboard');
  return NextResponse.json({ ok: true });
}
