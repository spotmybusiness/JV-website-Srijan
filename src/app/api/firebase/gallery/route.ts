import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import {
  createFirebaseGalleryPhoto,
  listFirebaseGalleryPhotos,
} from '@/lib/firebase/media-content';

const imageUrlSchema = z
  .string()
  .trim()
  .refine(
    (url) => url.startsWith('/api/firebase/media/') || url.startsWith('https://'),
    'Image URL must be a valid uploaded photo or HTTPS URL.'
  );

const photoAssetSchema = z.object({
  title: z.string().trim().min(2, 'Photo caption must be at least 2 characters.').max(200),
  titleBn: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(1500).optional().nullable(),
  category: z.enum(['classrooms', 'murals', 'auditorium', 'campus_events']),
  imageUrl: imageUrlSchema,
  storagePath: z
    .string()
    .regex(/^(google-drive:[a-zA-Z0-9_-]{8,120}|firestore-media:[0-9a-f-]{16,64})$/i)
    .optional()
    .nullable(),
  fileName: z.string().trim().max(200).optional().nullable(),
  fileSizeBytes: z.number().int().positive().max(50 * 1024 * 1024).optional().nullable(),
});

const createGallerySchema = z.object({
  photos: z.array(photoAssetSchema).min(1, 'Select at least one image to publish.').max(15),
});

export async function GET() {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, photos: [] });
  }

  const photos = await listFirebaseGalleryPhotos();
  return NextResponse.json({ ok: true, photos });
}

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured on this server.' },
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

  const normalized =
    body && typeof body === 'object' && 'photos' in body
      ? body
      : { photos: [body] };

  const parsed = createGallerySchema.safeParse(normalized);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid gallery photo input.' },
      { status: 400 }
    );
  }

  const created = [];
  for (const item of parsed.data.photos) {
    const record = await createFirebaseGalleryPhoto({
      title: item.title,
      titleBn: item.titleBn || null,
      description: item.description || null,
      category: item.category,
      imageUrl: item.imageUrl,
      storagePath: item.storagePath ?? null,
      fileName: item.fileName ?? null,
      fileSizeBytes: item.fileSizeBytes ?? null,
      authorUid: session.uid,
      authorEmail: session.email,
      authorName: session.name,
      authorRole: session.role,
    });
    created.push(record);
  }

  revalidatePath('/gallery');
  revalidatePath('/staff-portal/dashboard');

  return NextResponse.json({ ok: true, photos: created }, { status: 201 });
}
