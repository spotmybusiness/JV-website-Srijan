import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createAlumniApplication,
  listApprovedPublicAlumniMembers,
} from '@/lib/firebase/alumni-donations';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const currentYear = new Date().getFullYear();

const createAlumniSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(90),
  dob: z.string().trim().min(4, 'Date of birth is required.').max(30),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number without country code.'),
  email: z.string().trim().email('Enter a valid email address.').max(120),
  permanentAddress: z.string().trim().min(5, 'Permanent address is required.').max(300),
  mailingAddress: z.string().trim().min(5, 'Mailing address is required.').max(300),
  occupation: z.string().trim().max(90).optional().nullable(),
  enrolledYear: z
    .string()
    .trim()
    .regex(/^(19[5-9]\d|20[0-3]\d)$/, 'Enter a valid 4-digit year of enrolment (e.g., 1998).'),
  yearsAtJv: z.coerce.number().int().min(1, 'Years at JV must be 1–15.').max(15),
  madhyamikYear: z
    .string()
    .trim()
    .regex(/^(19[5-9]\d|20[0-3]\d)$/, 'Enter a valid 4-digit Madhyamik year.'),
  madhyamikSchool: z.string().trim().min(2, 'Class X school name is required.').max(90),
  hsYear: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^(19[5-9]\d|20[0-3]\d)$/.test(val),
      `Enter a valid 4-digit H.S. year (1957–${currentYear}).`
    )
    .optional()
    .nullable(),
  hsSchool: z.string().trim().max(90).optional().nullable(),
  rememberedTeachers: z.string().trim().max(180).optional().nullable(),
  memories: z.string().trim().max(400).optional().nullable(),
  photoUrl: z.string().trim().max(300).optional().nullable(),
  photoFileId: z.string().trim().max(80).optional().nullable(),
  certificateUrl: z.string().trim().max(300).optional().nullable(),
  certificateFileId: z.string().trim().max(80).optional().nullable(),
  certificateFileName: z.string().trim().max(200).optional().nullable(),
});

export async function GET() {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, members: [] });
  }
  const members = await listApprovedPublicAlumniMembers();
  return NextResponse.json({ ok: true, members });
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

  const parsed = createAlumniSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid registration details.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (!d.certificateFileId || !d.certificateUrl) {
    return NextResponse.json(
      { ok: false, error: 'Please upload your Certificate / Marksheet @ JV for verification.' },
      { status: 400 }
    );
  }

  const record = await createAlumniApplication({
    fullName: d.fullName,
    dob: d.dob,
    phone: d.phone,
    email: d.email,
    permanentAddress: d.permanentAddress,
    mailingAddress: d.mailingAddress,
    occupation: d.occupation || null,
    enrolledYear: d.enrolledYear,
    yearsAtJv: d.yearsAtJv,
    madhyamikYear: d.madhyamikYear,
    madhyamikSchool: d.madhyamikSchool,
    hsYear: d.hsYear || null,
    hsSchool: d.hsSchool || null,
    rememberedTeachers: d.rememberedTeachers || null,
    memories: d.memories || null,
    photoUrl: d.photoUrl || null,
    photoFileId: d.photoFileId || null,
    certificateUrl: d.certificateUrl,
    certificateFileId: d.certificateFileId,
    certificateFileName: d.certificateFileName || null,
  });

  revalidatePath('/staff-portal/dashboard');
  return NextResponse.json(
    {
      ok: true,
      referenceCode: record.referenceCode,
      id: record.id,
    },
    { status: 201 }
  );
}
