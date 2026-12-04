import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const FIREBASE_PDF_FILES_COLLECTION = 'firebase_pdf_files';

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const { fileId } = await context.params;
  if (!fileId || !/^[0-9a-f-]{16,64}$/i.test(fileId)) {
    return NextResponse.json({ ok: false, error: 'Invalid PDF ID.' }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const fileRef = db.collection(FIREBASE_PDF_FILES_COLLECTION).doc(fileId);
    const fileSnap = await fileRef.get();

    if (!fileSnap.exists) {
      return NextResponse.json({ ok: false, error: 'PDF not found.' }, { status: 404 });
    }

    const meta = fileSnap.data() as {
      fileName?: string;
      fileSizeBytes?: number;
      status?: string;
    };

    if (meta.status !== 'ready') {
      return NextResponse.json(
        { ok: false, error: 'PDF upload is incomplete.' },
        { status: 404 }
      );
    }

    const chunksSnap = await fileRef.collection('chunks').orderBy('index', 'asc').get();
    if (chunksSnap.empty) {
      return NextResponse.json({ ok: false, error: 'PDF data missing.' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const forceDownload = searchParams.get('download') === '1';
    const rawName = meta.fileName || 'notice.pdf';
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const doc of chunksSnap.docs) {
          const data = doc.data().data as Buffer | Uint8Array | undefined;
          if (data) {
            controller.enqueue(
              data instanceof Uint8Array ? data : new Uint8Array(Buffer.from(data))
            );
          }
        }
        controller.close();
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${forceDownload ? 'attachment' : 'inline'}; filename="${safeName}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        ...(typeof meta.fileSizeBytes === 'number'
          ? { 'Content-Length': String(meta.fileSizeBytes) }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to load PDF.' }, { status: 500 });
  }
}
