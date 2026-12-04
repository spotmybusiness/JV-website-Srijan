import { NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase/admin';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export const FIREBASE_PDF_FILES_COLLECTION = 'firebase_pdf_files';
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_CHUNK_BYTES = 600 * 1024; // 600 KB per chunk (< 1 MiB Firestore doc limit)

const metaSchema = z.object({
  fileId: z.string().uuid(),
  chunkIndex: z.coerce.number().int().min(0).max(100),
  totalChunks: z.coerce.number().int().min(1).max(100),
  fileName: z.string().trim().min(1).max(200),
  fileSizeBytes: z.coerce.number().int().positive().max(MAX_PDF_BYTES),
});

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
      { ok: false, error: 'Expected multipart form-data PDF chunk.' },
      { status: 400 }
    );
  }

  const parsed = metaSchema.safeParse({
    fileId: formData.get('fileId'),
    chunkIndex: formData.get('chunkIndex'),
    totalChunks: formData.get('totalChunks'),
    fileName: formData.get('fileName'),
    fileSizeBytes: formData.get('fileSizeBytes'),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid PDF upload metadata.',
      },
      { status: 400 }
    );
  }

  const chunkEntry = formData.get('chunk');
  if (!(chunkEntry instanceof Blob)) {
    return NextResponse.json({ ok: false, error: 'Missing PDF chunk bytes.' }, { status: 400 });
  }

  if (chunkEntry.size <= 0 || chunkEntry.size > MAX_CHUNK_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Invalid PDF chunk size.' },
      { status: 400 }
    );
  }

  const { fileId, chunkIndex, totalChunks, fileName, fileSizeBytes } = parsed.data;
  if (chunkIndex >= totalChunks) {
    return NextResponse.json(
      { ok: false, error: 'Chunk index out of bounds.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await chunkEntry.arrayBuffer());

  // Validate PDF magic bytes on the first chunk
  if (chunkIndex === 0) {
    const header = buffer.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      return NextResponse.json(
        { ok: false, error: 'Invalid file format. Only genuine PDF documents are allowed.' },
        { status: 400 }
      );
    }
  }

  const db = getAdminDb();
  const fileDocRef = db.collection(FIREBASE_PDF_FILES_COLLECTION).doc(fileId);

  if (chunkIndex === 0) {
    await fileDocRef.set({
      fileName,
      fileSizeBytes,
      totalChunks,
      contentType: 'application/pdf',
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
    fileId,
    chunkIndex,
    ready: chunkIndex === totalChunks - 1,
    pdfUrl: `/api/firebase/pdf/${fileId}`,
  });
}
