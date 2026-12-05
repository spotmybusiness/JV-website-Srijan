import { NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase/admin';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const FIREBASE_MEDIA_FILES_COLLECTION = 'firebase_media_files';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB ceiling per uploaded image
const MAX_CHUNK_BYTES = 600 * 1024; // 600 KB chunk (< 1 MiB Firestore doc cap on Spark plan)

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const metaSchema = z.object({
  mediaId: z.string().uuid(),
  chunkIndex: z.coerce.number().int().min(0).max(20),
  totalChunks: z.coerce.number().int().min(1).max(20),
  fileName: z.string().trim().min(1).max(200),
  fileSizeBytes: z.coerce.number().int().positive().max(MAX_IMAGE_BYTES),
  mimeType: z
    .string()
    .trim()
    .refine((val) => ALLOWED_MIME_TYPES.has(val), 'Only JPEG, PNG, WebP, or GIF images are allowed.'),
});

function detectImageMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // GIF87a / GIF89a
  const gifSig = buf.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return 'image/gif';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured on the server.' },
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Expected multipart form-data image chunk.' },
      { status: 400 }
    );
  }

  const parsed = metaSchema.safeParse({
    mediaId: formData.get('mediaId'),
    chunkIndex: formData.get('chunkIndex'),
    totalChunks: formData.get('totalChunks'),
    fileName: formData.get('fileName'),
    fileSizeBytes: formData.get('fileSizeBytes'),
    mimeType: formData.get('mimeType'),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid image upload metadata.',
      },
      { status: 400 }
    );
  }

  const chunkEntry = formData.get('chunk');
  if (!(chunkEntry instanceof Blob)) {
    return NextResponse.json({ ok: false, error: 'Missing image chunk bytes.' }, { status: 400 });
  }

  if (chunkEntry.size <= 0 || chunkEntry.size > MAX_CHUNK_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Invalid image chunk size.' },
      { status: 400 }
    );
  }

  const { mediaId, chunkIndex, totalChunks, fileName, fileSizeBytes } = parsed.data;
  if (chunkIndex >= totalChunks) {
    return NextResponse.json(
      { ok: false, error: 'Chunk index out of bounds.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await chunkEntry.arrayBuffer());
  let verifiedMimeType = parsed.data.mimeType;

  if (chunkIndex === 0) {
    const detected = detectImageMimeFromMagicBytes(buffer);
    if (!detected) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Invalid image binary. Only genuine JPEG, PNG, WebP, or GIF files are accepted.',
        },
        { status: 400 }
      );
    }
    verifiedMimeType = detected;
  }

  const db = getAdminDb();
  const fileDocRef = db.collection(FIREBASE_MEDIA_FILES_COLLECTION).doc(mediaId);

  if (chunkIndex === 0) {
    await fileDocRef.set({
      fileName,
      fileSizeBytes,
      totalChunks,
      contentType: verifiedMimeType,
      status: totalChunks === 1 ? 'ready' : 'uploading',
      authorUid: session.uid,
      authorEmail: session.email,
      createdAt: Timestamp.now(),
    });
  } else {
    const existing = await fileDocRef.get();
    if (!existing.exists || existing.data()?.authorUid !== session.uid) {
      return NextResponse.json(
        { ok: false, error: 'Upload session not found or unauthorized.' },
        { status: 403 }
      );
    }
  }

  const chunkDocId = String(chunkIndex).padStart(4, '0');
  await fileDocRef.collection('chunks').doc(chunkDocId).set({
    index: chunkIndex,
    data: buffer,
  });

  if (chunkIndex === totalChunks - 1) {
    await fileDocRef.update({
      status: 'ready',
      completedAt: Timestamp.now(),
    });
  }

  return NextResponse.json({
    ok: true,
    mediaId,
    chunkIndex,
    ready: chunkIndex === totalChunks - 1,
    imageUrl: `/api/firebase/media/${mediaId}`,
  });
}
