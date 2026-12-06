import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import {
  createFirebaseEvent,
  createFirebaseGalleryPhoto,
  listFirebaseEvents,
} from '@/lib/firebase/media-content';

const imageUrlSchema = z
  .string()
  .trim()
  .refine(
    (url) => url.startsWith('/api/firebase/media/') || url.startsWith('https://'),
    'Image URL must be a valid uploaded photo or HTTPS URL.'
  );

const storagePathSchema = z
  .string()
  .regex(/^(google-drive:[a-zA-Z0-9_-]{8,120}|firestore-media:[0-9a-f-]{16,64})$/i)
  .optional()
  .nullable();

const eventAssetSchema = z.object({
  imageUrl: imageUrlSchema,
  storagePath: storagePathSchema,
  fileName: z.string().trim().max(200).optional().nullable(),
  fileSizeBytes: z.number().int().positive().max(50 * 1024 * 1024).optional().nullable(),
});

const createEventSchema = z.object({
  titleEn: z.string().trim().min(3, 'Event title must be at least 3 characters.').max(240),
  titleBn: z.string().trim().max(240).optional().nullable(),
  descriptionEn: z
    .string()
    .trim()
    .min(10, 'Event description must be at least 10 characters.')
    .max(12000),
  descriptionBn: z.string().trim().max(12000).optional().nullable(),
  category: z.enum(['academic', 'cultural', 'sports', 'ceremony', 'media', 'holiday']),
  audience: z
    .enum(['all', 'secondary', 'higher_secondary', 'parents', 'alumni'])
    .optional()
    .default('all'),
  startsAt: z.string().trim().min(4).max(64),
  location: z.string().trim().max(200).optional().nullable(),
  sourceLabel: z.string().trim().max(120).optional().nullable(),
  coverImageUrl: imageUrlSchema,
  galleryImages: z.array(eventAssetSchema).min(1, 'At least one event photo is required.').max(12),
  isFeatured: z.boolean().optional().default(true),
  alsoAddToGallery: z.boolean().optional().default(true),
  galleryCategory: z
    .enum(['classrooms', 'murals', 'auditorium', 'campus_events'])
    .optional()
    .default('campus_events'),
});

export async function GET() {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, events: [] });
  }

  const events = await listFirebaseEvents();
  return NextResponse.json({ ok: true, events });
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

  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid event input.' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const startsDate = new Date(payload.startsAt);
  const startsAtIso = Number.isNaN(startsDate.getTime())
    ? new Date().toISOString()
    : startsDate.toISOString();

  const event = await createFirebaseEvent({
    titleEn: payload.titleEn,
    titleBn: payload.titleBn || null,
    descriptionEn: payload.descriptionEn,
    descriptionBn: payload.descriptionBn || null,
    category: payload.category,
    audience: payload.audience,
    startsAt: startsAtIso,
    location: payload.location || null,
    sourceLabel: payload.sourceLabel || null,
    coverImageUrl: payload.coverImageUrl,
    galleryImages: payload.galleryImages.map((asset) => ({
      imageUrl: asset.imageUrl,
      storagePath: asset.storagePath ?? null,
      fileName: asset.fileName ?? null,
      fileSizeBytes: asset.fileSizeBytes ?? null,
    })),
    isFeatured: payload.isFeatured,
    authorUid: session.uid,
    authorEmail: session.email,
    authorName: session.name,
    authorRole: session.role,
  });

  const syncedGalleryPhotos = [];
  if (payload.alsoAddToGallery) {
    for (const asset of payload.galleryImages) {
      const photo = await createFirebaseGalleryPhoto({
        title: payload.titleEn,
        titleBn: payload.titleBn || null,
        description: event.summaryEn,
        category: payload.galleryCategory,
        imageUrl: asset.imageUrl,
        storagePath: asset.storagePath ?? null,
        fileName: asset.fileName ?? null,
        fileSizeBytes: asset.fileSizeBytes ?? null,
        linkedEventId: event.id,
        authorUid: session.uid,
        authorEmail: session.email,
        authorName: session.name,
        authorRole: session.role,
      });
      syncedGalleryPhotos.push(photo);
    }
  }

  revalidatePath('/events');
  revalidatePath(`/events/${event.slug}`);
  revalidatePath('/');
  revalidatePath('/gallery');
  revalidatePath('/staff-portal/dashboard');

  return NextResponse.json(
    { ok: true, event, syncedGalleryPhotos },
    { status: 201 }
  );
}
