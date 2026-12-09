'use client';

import { useMemo, useState } from 'react';
import { Download, FileText, Pin, Search, X } from 'lucide-react';
import {
  NoticePdfPreviewFrame,
  toDownloadPdfUrl,
} from '@/components/shared/NoticePdfPreviewFrame';
import type { FirebaseNoticeRecord } from '@/lib/firebase/notices';
import {
  FIREBASE_NOTICE_SECTIONS,
  getFirebaseSectionMeta,
  type FirebaseNoticeSectionId,
} from '@/lib/firebase/sections';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateIST, formatDateTimeIST, formatFileSize } from '@/lib/utils';

interface SectionNoticesDirectoryClientProps {
  notices: FirebaseNoticeRecord[];
  initialSection?: string;
}

export function SectionNoticesDirectoryClient({
  notices,
  initialSection,
}: SectionNoticesDirectoryClientProps) {
  const validInitial =
    initialSection && FIREBASE_NOTICE_SECTIONS.some((s) => s.id === initialSection)
      ? (initialSection as FirebaseNoticeSectionId)
      : 'all';

  const [selectedSection, setSelectedSection] = useState<'all' | FirebaseNoticeSectionId>(
    validInitial
  );
  const [sortOrder, setSortOrder] = useState<'pinned-newest' | 'date-desc' | 'date-asc'>(
    'pinned-newest'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [previewNotice, setPreviewNotice] = useState<FirebaseNoticeRecord | null>(null);

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: notices.length };
    for (const sec of FIREBASE_NOTICE_SECTIONS) counts[sec.id] = 0;
    for (const item of notices) {
      counts[item.section] = (counts[item.section] ?? 0) + 1;
    }
    return counts;
  }, [notices]);

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notices.filter((item) => {
      if (selectedSection !== 'all' && item.section !== selectedSection) return false;
      if (q) {
        const hay = [
          item.title,
          item.titleBn ?? '',
          item.description ?? '',
          item.descriptionBn ?? '',
          item.customNoticeType ?? '',
          item.referenceNo ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'pinned-newest' && a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      const timeA = new Date(a.publishedAt).getTime();
      const timeB = new Date(b.publishedAt).getTime();
      return sortOrder === 'date-asc' ? timeA - timeB : timeB - timeA;
    });
  }, [notices, selectedSection, sortOrder, searchQuery]);

  const institutionalSections = FIREBASE_NOTICE_SECTIONS.filter(
    (s) => s.group === 'institutional'
  );
  const classSections = FIREBASE_NOTICE_SECTIONS.filter((s) => s.group === 'classes');

  return (
    <div className="space-y-6">
      {/* Section Tabs + Search */}
      <div className="space-y-3 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs sm:space-y-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedSection('all')}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:py-1.5 ${
                selectedSection === 'all'
                  ? 'bg-[#12284B] text-white'
                  : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
              }`}
            >
              All Sections ({sectionCounts.all})
            </button>
            {institutionalSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:py-1.5 ${
                  selectedSection === sec.id
                    ? 'bg-[#0055A0] text-white'
                    : 'border border-[#438BC4]/30 bg-[#FFF8E7]/70 text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                {sec.label} ({sectionCounts[sec.id] ?? 0})
              </button>
            ))}
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <select
              aria-label="Sort section notices by date"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as 'pinned-newest' | 'date-desc' | 'date-asc')
              }
              className="h-10 rounded-lg border border-[#438BC4]/40 bg-white px-3 text-xs font-semibold text-[#12284B]"
            >
              <option value="pinned-newest">Pinned &amp; Latest Date</option>
              <option value="date-desc">Date: Newest First ↓</option>
              <option value="date-asc">Date: Oldest First ↑</option>
            </select>
            <div className="relative w-full min-w-0 sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#438BC4]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search section circulars..."
                className="pl-9 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto border-t border-[#438BC4]/15 pt-3 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {classSections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedSection(sec.id)}
              className={`shrink-0 cursor-pointer rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:py-1.5 ${
                selectedSection === sec.id
                  ? 'bg-[#0055A0] text-white'
                  : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
              }`}
            >
              {sec.label} ({sectionCounts[sec.id] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Notices Feed */}
      {filteredNotices.length === 0 ? (
        <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#12284B]">
            No notices uploaded in this section yet.
          </p>
        </div>
      ) : (
        <div data-motion-skip-batch="true" className="space-y-4">
          {filteredNotices.map((item) => {
            const secMeta = getFirebaseSectionMeta(item.section);
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#438BC4]/25 bg-white p-5 shadow-xs transition-colors hover:border-[#0055A0] sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="text-[10px]">
                        {item.section === 'other' && item.customNoticeType
                          ? item.customNoticeType
                          : secMeta?.label ?? item.section}
                      </Badge>
                      {item.isPinned && (
                        <Badge variant="clouds" className="text-[10px]">
                          <Pin className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
                          Pinned
                        </Badge>
                      )}
                      {item.referenceNo && (
                        <span className="font-mono text-[11px] font-semibold text-[#0055A0]">
                          Ref: {item.referenceNo}
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#12284B]/80">
                        • {formatDateIST(item.publishedAt)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-[#12284B]">{item.title}</h2>
                    {item.titleBn && (
                      <p className="font-bengali text-sm font-medium text-[#0055A0]">
                        {item.titleBn}
                      </p>
                    )}
                    {item.description && (
                      <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#12284B]/80">
                        {item.description}
                      </p>
                    )}
                    {item.descriptionBn && (
                      <p className="font-bengali max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#12284B]/80">
                        {item.descriptionBn}
                      </p>
                    )}
                    {item.section === 'tender-notice' && item.tenderDeadline && (
                      <p className="text-xs font-bold text-[#0055A0]">
                        Submission Deadline (IST): {formatDateTimeIST(item.tenderDeadline)}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <Button
                      variant="default"
                      size="sm"
                      className="h-9 sm:h-8"
                      onClick={() => setPreviewNotice(item)}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>{item.pdfUrl ? 'Preview PDF' : 'Read Notice'}</span>
                    </Button>
                    {item.pdfUrl && (
                      <a
                        href={toDownloadPdfUrl(item.pdfUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#438BC4]/35 bg-[#FFF8E7] px-3 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9] sm:h-8"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download ({formatFileSize(item.fileSizeBytes)})</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Drawer */}
      {previewNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notice Preview Drawer"
          className="fixed inset-0 z-50 flex items-end justify-end bg-[#12284B]/65 backdrop-blur-xs sm:items-stretch"
          onClick={() => setPreviewNotice(null)}
        >
          <div
            className="flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-full sm:max-w-2xl sm:rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#438BC4]/25 bg-[#12284B] p-4 text-white sm:p-5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                  {getFirebaseSectionMeta(previewNotice.section)?.label} •{' '}
                  {formatDateIST(previewNotice.publishedAt)}
                </span>
                <h3 className="mt-1 line-clamp-2 text-base font-bold">{previewNotice.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNotice(null)}
                aria-label="Close preview"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div data-lenis-prevent className="flex-1 overflow-y-auto p-4 sm:p-5">
              {previewNotice.pdfUrl ? (
                <div className="flex h-full flex-col gap-3">
                  {previewNotice.description && (
                    <div className="rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3.5 text-xs leading-relaxed text-[#12284B]">
                      {previewNotice.description}
                    </div>
                  )}
                  <NoticePdfPreviewFrame
                    pdfUrl={previewNotice.pdfUrl}
                    title={previewNotice.title}
                    fileName={previewNotice.fileName}
                    fileSizeBytes={previewNotice.fileSizeBytes}
                  />
                </div>
              ) : (
                <div className="space-y-4 rounded-2xl border border-[#438BC4]/30 bg-[#FFF8E7]/45 p-6">
                  <h4 className="font-editorial text-xl font-bold text-[#12284B]">
                    {previewNotice.title}
                  </h4>
                  {previewNotice.description && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#12284B]/85">
                      {previewNotice.description}
                    </p>
                  )}
                  {previewNotice.titleBn && (
                    <h5 className="font-bengali text-lg font-bold text-[#0055A0]">
                      {previewNotice.titleBn}
                    </h5>
                  )}
                  {previewNotice.descriptionBn && (
                    <p className="font-bengali whitespace-pre-line text-sm leading-relaxed text-[#12284B]/85">
                      {previewNotice.descriptionBn}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
