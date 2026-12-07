'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { detectOS } from '@/lib/notifications/client';
import { formatFileSize } from '@/lib/utils';

interface NoticePdfPreviewFrameProps {
  pdfUrl: string;
  title: string;
  fileName?: string | null;
  fileSizeBytes?: number | null;
}

export function toEmbeddablePdfUrl(rawUrl: string): string {
  const driveMatch = rawUrl.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }
  return rawUrl;
}

export function toDownloadPdfUrl(rawUrl: string): string {
  const driveMatch = rawUrl.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (driveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  if (rawUrl.startsWith('/api/firebase/pdf/') && !rawUrl.includes('download=')) {
    const separator = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${separator}download=1`;
  }
  return rawUrl;
}

function toInlineFetchUrl(rawUrl: string): string {
  if (rawUrl.startsWith('/api/firebase/pdf/') && !rawUrl.includes('inline=')) {
    const separator = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${separator}inline=2`;
  }
  return rawUrl;
}

export function NoticePdfPreviewFrame({
  pdfUrl,
  title,
  fileName,
  fileSizeBytes,
}: NoticePdfPreviewFrameProps) {
  const isSameOriginPdf = pdfUrl.startsWith('/api/firebase/pdf/');
  const externalEmbedUrl = toEmbeddablePdfUrl(pdfUrl);
  const inlineOpenUrl = toInlineFetchUrl(pdfUrl);
  const downloadUrl = toDownloadPdfUrl(pdfUrl);

  const [isAndroid, setIsAndroid] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadingBlob, setLoadingBlob] = useState<boolean>(isSameOriginPdf);
  const [blobError, setBlobError] = useState<string | null>(null);

  useEffect(() => {
    const android = detectOS() === 'android';
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setIsAndroid(android);
        if (android) {
          setLoadingBlob(false);
        }
      }
    });

    if (!isSameOriginPdf || android) {
      return () => {
        cancelled = true;
      };
    }

    let revokedUrl: string | null = null;
    const controller = new AbortController();

    async function loadSameOriginPdfAsBlob() {
      setLoadingBlob(true);
      setBlobError(null);
      setBlobUrl(null);

      try {
        const res = await fetch(inlineOpenUrl, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`Unable to load PDF preview (${res.status}).`);
        }

        const buf = await res.arrayBuffer();
        if (controller.signal.aborted) return;

        const pdfBlob = new Blob([buf], { type: 'application/pdf' });
        const objectUrl = URL.createObjectURL(pdfBlob);
        revokedUrl = objectUrl;
        setBlobUrl(objectUrl);
      } catch (err) {
        if (controller.signal.aborted) return;
        setBlobError(
          err instanceof Error ? err.message : 'Unable to render inline PDF preview.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingBlob(false);
        }
      }
    }

    void loadSameOriginPdfAsBlob();

    return () => {
      cancelled = true;
      controller.abort();
      if (revokedUrl) {
        URL.revokeObjectURL(revokedUrl);
      }
    };
  }, [inlineOpenUrl, isSameOriginPdf, pdfUrl]);

  const activeFrameSrc = isSameOriginPdf ? blobUrl : externalEmbedUrl;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7] px-3.5 py-2.5 text-xs sm:px-4">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#12284B]">
          <FileText className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
          <span>
            {fileName || 'Official PDF'} ({formatFileSize(fileSizeBytes)})
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={downloadUrl}
            target={isSameOriginPdf ? undefined : '_blank'}
            rel={isSameOriginPdf ? undefined : 'noopener noreferrer'}
            download={fileName || true}
            className="inline-flex items-center gap-1 rounded-lg border border-[#438BC4]/35 bg-white px-2.5 py-1 font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
          >
            <Download className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Download</span>
          </a>
          <a
            href={activeFrameSrc || inlineOpenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0055A0] px-2.5 py-1 font-bold text-white hover:bg-[#12284B]"
          >
            <span>Open Fullscreen</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {isSameOriginPdf && isAndroid ? (
        <div className="flex min-h-[280px] flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/55 p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0055A0]/10 text-[#0055A0]">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#12284B]">{fileName || title}</p>
            <p className="max-w-sm text-xs text-[#12284B]/80">
              Android browsers open official PDFs directly via your phone&apos;s PDF viewer or
              Download Manager.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={inlineOpenUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0055A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
            >
              <span>View PDF Document</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href={downloadUrl}
              download={fileName || true}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#438BC4]/40 bg-white px-4 py-2 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
            >
              <Download className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
              <span>Download PDF ({formatFileSize(fileSizeBytes)})</span>
            </a>
          </div>
        </div>
      ) : isSameOriginPdf && loadingBlob ? (
        <div className="flex min-h-[340px] flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-[#438BC4]/30 bg-slate-50 p-6 text-center sm:min-h-[480px]">
          <Loader2 className="h-6 w-6 animate-spin text-[#0055A0]" aria-hidden="true" />
          <p className="text-xs font-semibold text-[#12284B]/80">
            Loading official PDF document...
          </p>
        </div>
      ) : isSameOriginPdf && blobError ? (
        <div className="flex min-h-[300px] flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/60 p-6 text-center sm:min-h-[420px]">
          <AlertCircle className="h-7 w-7 text-[#0055A0]" aria-hidden="true" />
          <p className="text-sm font-bold text-[#12284B]">{blobError}</p>
          <p className="max-w-sm text-xs text-[#12284B]/75">
            Use the buttons above to open or download the circular PDF directly.
          </p>
        </div>
      ) : activeFrameSrc ? (
        <iframe
          src={activeFrameSrc}
          title={title}
          className="min-h-[340px] w-full flex-1 rounded-xl border border-[#438BC4]/30 bg-slate-50 sm:min-h-[480px]"
        />
      ) : null}

      <p className="text-center text-[11px] text-[#12284B]/80 md:hidden">
        If your mobile browser does not display inline PDFs above, tap{' '}
        <strong>Open Fullscreen</strong> or <strong>Download</strong>.
      </p>
    </div>
  );
}
