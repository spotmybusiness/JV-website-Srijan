'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Download,
  FileText,
  Pin,
  Search,
  X,
} from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { NoticeAlertsToggle } from '@/components/notices/NoticeAlertsToggle';
import {
  NoticesPwaManager,
  OPEN_NOTICES_INSTALL_POPUP_EVENT,
} from '@/components/notices/NoticesPwaManager';
import {
  NoticePdfPreviewFrame,
  toDownloadPdfUrl,
} from '@/components/shared/NoticePdfPreviewFrame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateIST, formatFileSize, getPublicMediaUrl } from '@/lib/utils';
import type { Notice, NoticeCategory, SchoolClass } from '@/types/database';

interface NoticesBoardClientProps {
  notices: Notice[];
  classes: SchoolClass[];
  dataSource: 'firebase' | 'seed';
}

const CATEGORY_OPTIONS: { id: 'all' | NoticeCategory; labelEn: string; labelBn: string }[] = [
  { id: 'all', labelEn: 'All Notices', labelBn: 'সকল বিজ্ঞপ্তি' },
  { id: 'urgent', labelEn: 'Urgent', labelBn: 'জরুরি' },
  { id: 'admission', labelEn: 'Admission', labelBn: 'ভর্তি' },
  { id: 'exam', labelEn: 'Exam', labelBn: 'পরীক্ষা' },
  { id: 'general', labelEn: 'General', labelBn: 'সাধারণ' },
  { id: 'holiday', labelEn: 'Holiday', labelBn: 'ছুটি' },
];

function NoticeQuerySync({
  notices,
  onMatch,
}: {
  notices: Notice[];
  onMatch: (notice: Notice) => void;
}) {
  const searchParams = useSearchParams();
  const noticeId = searchParams.get('notice');

  useEffect(() => {
    if (!noticeId) return;
    const match = notices.find((item) => item.id === noticeId);
    if (!match) return;
    const timer = window.setTimeout(() => {
      onMatch(match);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [noticeId, notices, onMatch]);

  return null;
}

export function NoticesBoardClient({
  notices,
  classes,
  dataSource,
}: NoticesBoardClientProps) {
  const { lang } = usePreferences();
  const [categoryFilter, setCategoryFilter] = useState<'all' | NoticeCategory>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'pinned-newest' | 'date-desc' | 'date-asc'>('pinned-newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!selectedNotice) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedNotice(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNotice]);

  const classMap = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    classes.forEach((c) => map.set(c.id, c));
    return map;
  }, [classes]);

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notices.filter((notice) => {
      if (categoryFilter !== 'all' && notice.category !== categoryFilter) {
        return false;
      }
      if (classFilter !== 'all') {
        if (notice.target_class_ids && notice.target_class_ids.length > 0) {
          if (!notice.target_class_ids.includes(classFilter)) {
            return false;
          }
        }
      }
      if (q) {
        const haystack = [
          notice.title_en,
          notice.title_bn ?? '',
          notice.body_en ?? '',
          notice.body_bn ?? '',
          notice.reference_no ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'pinned-newest' && a.is_pinned !== b.is_pinned) {
        return a.is_pinned ? -1 : 1;
      }
      const timeA = new Date(a.published_at).getTime();
      const timeB = new Date(b.published_at).getTime();
      return sortOrder === 'date-asc' ? timeA - timeB : timeB - timeA;
    });
  }, [notices, categoryFilter, classFilter, sortOrder, searchQuery]);

  const selectedPdfUrl = selectedNotice
    ? getPublicMediaUrl(selectedNotice.attachment_path)
    : null;

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <NoticeQuerySync notices={notices} onMatch={setSelectedNotice} />
      </Suspense>

      {/* Notices-Only Install Prompt (auto-blocked when already installed) */}
      <NoticesPwaManager />

      {/* Controls Bar */}
      <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Pills */}
          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {CATEGORY_OPTIONS.map((opt) => {
              const active = categoryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategoryFilter(opt.id)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer sm:py-1.5 ${
                    active
                      ? 'bg-[#0055A0] text-white'
                      : 'border border-[#438BC4]/30 bg-[#FFF8E7]/60 text-[#12284B] hover:border-[#0055A0]'
                  }`}
                >
                  {lang === 'bn' ? opt.labelBn : opt.labelEn}
                </button>
              );
            })}
          </div>

          {/* Search, Class Filter & Date Sorting */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by Class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-xs font-semibold text-[#12284B] focus-visible:border-[#0055A0] sm:w-auto"
            >
              <option value="all">
                {lang === 'bn' ? 'সকল শ্রেণি (পঞ্চম–দ্বাদশ)' : 'All Classes (V–XII)'}
              </option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.display_name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort notices by date"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as 'pinned-newest' | 'date-desc' | 'date-asc')
              }
              className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-xs font-semibold text-[#12284B] focus-visible:border-[#0055A0] sm:w-auto"
            >
              <option value="pinned-newest">
                {lang === 'bn' ? 'পিন করা ও সাম্প্রতিক' : 'Pinned & Latest Date'}
              </option>
              <option value="date-desc">
                {lang === 'bn' ? 'তারিখ: নতুন আগে ↓' : 'Date: Newest First ↓'}
              </option>
              <option value="date-asc">
                {lang === 'bn' ? 'তারিখ: পুরোনো আগে ↑' : 'Date: Oldest First ↑'}
              </option>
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
                placeholder={
                  lang === 'bn' ? 'বিজ্ঞপ্তি খুঁজুন...' : 'Search circular or keyword...'
                }
                className="pl-9 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#438BC4]/15 pt-3 text-xs text-[#12284B]/70">
          <span>
            Showing <strong>{filteredNotices.length}</strong> notice
            {filteredNotices.length === 1 ? '' : 's'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium">
              {dataSource === 'firebase'
                ? 'Live Database Feed (Firebase)'
                : 'Starter Institutional Seed Data (Connect Firebase for Live CMS)'}
            </span>
            <NoticeAlertsToggle
              variant="popup"
              onRequestInstallHelp={() =>
                window.dispatchEvent(new CustomEvent(OPEN_NOTICES_INSTALL_POPUP_EVENT))
              }
            />
          </div>
        </div>
      </div>

      {/* Notices List */}
      {filteredNotices.length === 0 ? (
        <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#12284B]">
            No notices match your current filter.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              setCategoryFilter('all');
              setClassFilter('all');
              setSearchQuery('');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div data-motion-skip-batch="true" className="space-y-4">
          {filteredNotices.map((notice) => {
            const pdfUrl = getPublicMediaUrl(notice.attachment_path);
            const targetLabels =
              notice.target_class_ids && notice.target_class_ids.length > 0
                ? notice.target_class_ids
                    .map((id) => classMap.get(id)?.display_name)
                    .filter(Boolean)
                    .slice(0, 3)
                : [];

            return (
              <article
                key={notice.id}
                className="rounded-2xl border border-[#438BC4]/25 bg-white p-5 shadow-xs transition-colors hover:border-[#0055A0] sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={notice.category === 'urgent' ? 'urgent' : 'default'}
                        className="uppercase text-[10px]"
                      >
                        {notice.category}
                      </Badge>
                      {notice.is_pinned && (
                        <Badge variant="clouds" className="text-[10px]">
                          <Pin className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
                          Pinned
                        </Badge>
                      )}
                      {notice.reference_no && (
                        <span className="font-mono text-[11px] font-semibold text-[#12284B]/80">
                          Ref: {notice.reference_no}
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#12284B]/80">
                        • Published {formatDateIST(notice.published_at)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold leading-snug text-[#12284B]">
                      {lang === 'bn' && notice.title_bn ? notice.title_bn : notice.title_en}
                    </h2>
                    {lang === 'en' && notice.title_bn && (
                      <p className="font-bengali text-sm font-medium text-[#0055A0]">
                        {notice.title_bn}
                      </p>
                    )}
                    {lang === 'bn' && (
                      <p className="text-xs font-medium text-[#12284B]/70">{notice.title_en}</p>
                    )}

                    {(notice.body_en || notice.body_bn) && (
                      <p className="max-w-3xl text-sm leading-relaxed text-[#12284B]/80">
                        {lang === 'bn' && notice.body_bn ? notice.body_bn : notice.body_en}
                      </p>
                    )}

                    {targetLabels.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {targetLabels.map((label) => (
                          <span
                            key={label}
                            className="rounded-md bg-[#8CC1E9]/20 px-2 py-0.5 text-[11px] font-semibold text-[#12284B]"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <Button
                      variant="default"
                      size="sm"
                      className="h-9 sm:h-8"
                      onClick={() => setSelectedNotice(notice)}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>{pdfUrl ? 'Preview PDF' : 'Read Circular'}</span>
                    </Button>

                    {pdfUrl && (
                      <a
                        href={toDownloadPdfUrl(pdfUrl)}
                        target={pdfUrl.startsWith('/api/firebase/pdf/') ? undefined : '_blank'}
                        rel={pdfUrl.startsWith('/api/firebase/pdf/') ? undefined : 'noopener noreferrer'}
                        download
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#438BC4]/35 bg-[#FFF8E7] px-3 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9] sm:h-8"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download ({formatFileSize(notice.attachment_size_bytes)})</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile-First Inline PDF & Circular Preview Drawer */}
      {selectedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notice Preview Drawer"
          className="fixed inset-0 z-50 flex items-end justify-end bg-[#12284B]/65 backdrop-blur-xs sm:items-stretch"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-full sm:max-w-2xl sm:rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#438BC4]/25 bg-[#12284B] p-4 text-white sm:p-5">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                  Official Notice Document • {formatDateIST(selectedNotice.published_at)}
                </span>
                <h3 className="mt-1 line-clamp-2 text-base font-bold text-white">
                  {selectedNotice.title_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close preview drawer"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div data-lenis-prevent className="flex-1 overflow-y-auto p-4 sm:p-5">
              {selectedPdfUrl ? (
                <div className="flex h-full flex-col gap-3">
                  {(selectedNotice.body_en || selectedNotice.body_bn) && (
                    <div className="rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/60 p-3.5 text-xs leading-relaxed text-[#12284B]">
                      {lang === 'bn' && selectedNotice.body_bn
                        ? selectedNotice.body_bn
                        : selectedNotice.body_en}
                    </div>
                  )}
                  <NoticePdfPreviewFrame
                    pdfUrl={selectedPdfUrl}
                    title={selectedNotice.title_en}
                    fileSizeBytes={selectedNotice.attachment_size_bytes}
                  />
                </div>
              ) : (
                <div className="space-y-5 rounded-2xl border border-[#438BC4]/30 bg-[#FFF8E7]/45 p-6">
                  <div className="border-b border-[#438BC4]/25 pb-4 text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0055A0]">
                      Jadavpur Vidyapith • Office of the Headmaster
                    </p>
                    <p className="mt-1 text-xs text-[#12284B]/70">
                      188, Raja Subodh Chandra Mallick Road, Kolkata – 700032
                    </p>
                  </div>

                  <div>
                    <h4 className="font-editorial text-xl font-bold text-[#12284B]">
                      {selectedNotice.title_en}
                    </h4>
                    {selectedNotice.body_en && (
                      <p className="mt-3 text-sm leading-relaxed text-[#12284B]/85">
                        {selectedNotice.body_en}
                      </p>
                    )}
                  </div>

                  {(selectedNotice.title_bn || selectedNotice.body_bn) && (
                    <div className="border-t border-[#438BC4]/20 pt-4">
                      {selectedNotice.title_bn && (
                        <h5 className="font-bengali text-lg font-bold text-[#0055A0]">
                          {selectedNotice.title_bn}
                        </h5>
                      )}
                      {selectedNotice.body_bn && (
                        <p className="font-bengali mt-2 text-sm leading-relaxed text-[#12284B]/85">
                          {selectedNotice.body_bn}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="border-t border-[#438BC4]/20 pt-4 text-xs text-[#12284B]/80">
                    No scanned PDF attached to this starter circular yet. Once signed PDFs are
                    uploaded via Admin CMS, this drawer renders them inline.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
