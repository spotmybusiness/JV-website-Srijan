import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { FIREBASE_ALUMNI_FILES_COLLECTION } from '@/lib/firebase/alumni-donations';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB ceiling per public upload
const CHUNK_SIZE_BYTES = 550 * 1024; // 550 KB chunks (< 1 MiB Firestore doc cap)

type UploadPurpose = 'alumni-photo' | 'alumni-certificate' | 'donation-receipt';

function detectMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 5) return null;

  // PDF: %PDF-
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Expected multipart form-data upload.' },
      { status: 400 }
    );
  }

  const rawPurpose = String(formData.get('purpose') ?? '');
  if (
    rawPurpose !== 'alumni-photo' &&
    rawPurpose !== 'alumni-certificate' &&
    rawPurpose !== 'donation-receipt'
  ) {
    return NextResponse.json({ ok: false, error: 'Invalid upload purpose.' }, { status: 400 });
  }
  const purpose = rawPurpose as UploadPurpose;

  const entry = formData.get('file');
  if (!(entry instanceof Blob)) {
    return NextResponse.json({ ok: false, error: 'Missing file payload.' }, { status: 400 });
  }

  if (entry.size <= 0 || entry.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'File must be between 1 byte and 4 MB.' },
      { status: 400 }
    );
  }

  const buf = Buffer.from(await entry.arrayBuffer());
  const detectedMime = detectMimeFromMagicBytes(buf);
  if (!detectedMime) {
    return NextResponse.json(
      { ok: false, error: 'Unsupported file format. Upload a valid JPG, PNG, WebP, or PDF file.' },
      { status: 400 }
    );
  }

  if (purpose === 'alumni-photo' && detectedMime === 'application/pdf') {
    return NextResponse.json(
      { ok: false, error: 'Recent photograph must be a JPG, PNG, or WebP image.' },
      { status: 400 }
    );
  }

  const fileName =
    entry instanceof File && entry.name ? entry.name.slice(0, 180) : `${purpose}.bin`;

  try {
    const db = getAdminDb();
    const fileId = randomUUID();
    const fileRef = db.collection(FIREBASE_ALUMNI_FILES_COLLECTION).doc(fileId);
    const totalChunks = Math.max(1, Math.ceil(buf.length / CHUNK_SIZE_BYTES));

    for (let index = 0; index < totalChunks; index += 1) {
      const start = index * CHUNK_SIZE_BYTES;
      const end = Math.min(buf.length, start + CHUNK_SIZE_BYTES);
      await fileRef.collection('chunks').doc(String(index)).set({
        index,
        data: buf.subarray(start, end),
      });
    }

    await fileRef.set({
      purpose,
      isPublic: purpose === 'alumni-photo',
      fileName,
      fileSizeBytes: buf.length,
      contentType: detectedMime,
      totalChunks,
      status: 'ready',
      createdAt: Timestamp.now(),
    });

    return NextResponse.json({
      ok: true,
      fileId,
      fileName,
      url: `/api/alumni/files/${fileId}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to store uploaded file.' },
      { status: 500 }
    );
  }
}
