import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createDonationConfirmation,
  getDonationQrConfig,
  lookupDonationConfirmation,
} from '@/lib/firebase/alumni-donations';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const confirmationSchema = z.object({
  donorName: z.string().trim().min(2, 'Donor name is required.').max(100),
  email: z.string().trim().email('Valid email address is required.').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
  alumniAffiliation: z.string().trim().min(2).max(60),
  batchYear: z.string().trim().max(20).optional().nullable(),
  purpose: z.string().trim().min(2, 'Please select a donation purpose.').max(120),
  amountInr: z.coerce
    .number()
    .positive('Amount must be greater than ₹0.')
    .max(10_000_000, 'Please contact the school office directly for gifts over ₹1 Cr.'),
  transactionRef: z
    .string()
    .trim()
    .min(4, 'Enter the UPI Transaction ID / UTR / Reference number.')
    .max(100),
  paymentDate: z.string().trim().min(4, 'Select the payment date.').max(30),
  paymentMode: z.string().trim().min(2).max(40),
  receiptUrl: z.string().trim().max(300).optional().nullable(),
  receiptFileId: z.string().trim().max(80).optional().nullable(),
  receiptFileName: z.string().trim().max(200).optional().nullable(),
  remarks: z.string().trim().max(400).optional().nullable(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get('ref');
  const last4 = searchParams.get('last4');

  if (ref && last4) {
    if (!/^\d{4}$/.test(last4.trim())) {
      return NextResponse.json(
        { ok: false, error: 'Enter the last 4 digits of your registered mobile number.' },
        { status: 400 }
      );
    }
    const found = await lookupDonationConfirmation(ref, last4);
    if (!found) {
      return NextResponse.json(
        { ok: false, error: 'No matching payment confirmation found for that code & mobile number.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, confirmation: found });
  }

  const qrConfig = await getDonationQrConfig();
  return NextResponse.json({ ok: true, qrConfig });
}

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured on this server.' },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = confirmationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payment confirmation details.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const confirmation = await createDonationConfirmation({
    donorName: d.donorName,
    email: d.email,
    phone: d.phone,
    alumniAffiliation: d.alumniAffiliation,
    batchYear: d.batchYear || null,
    purpose: d.purpose,
    amountInr: d.amountInr,
    transactionRef: d.transactionRef,
    paymentDate: d.paymentDate,
    paymentMode: d.paymentMode,
    receiptUrl: d.receiptUrl || null,
    receiptFileId: d.receiptFileId || null,
    receiptFileName: d.receiptFileName || null,
    remarks: d.remarks || null,
  });

  revalidatePath('/staff-portal/dashboard');
  return NextResponse.json(
    {
      ok: true,
      confirmation: {
        id: confirmation.id,
        confirmationCode: confirmation.confirmationCode,
        donorName: confirmation.donorName,
        amountInr: confirmation.amountInr,
        transactionRef: confirmation.transactionRef,
        purpose: confirmation.purpose,
        paymentDate: confirmation.paymentDate,
        paymentMode: confirmation.paymentMode,
        status: confirmation.status,
        submittedAt: confirmation.submittedAt,
      },
    },
    { status: 201 }
  );
}
