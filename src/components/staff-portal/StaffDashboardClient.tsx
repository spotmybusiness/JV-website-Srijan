'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  HeartHandshake,
  Images,
  LogOut,
  Megaphone,
  Pin,
  PinOff,
  Search,
  Smartphone,
  Trash2,
  UserCheck,
  Users,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getFirebaseAuth } from '@/lib/firebase/client';
import {
  deleteClientGoogleDriveFile,
  uploadFileToGoogleDrive,
} from '@/lib/drive/client';
import type { FirebaseVerifiedUser } from '@/lib/firebase/auth-server';
import type { FirebaseNoticeRecord } from '@/lib/firebase/notices';
import type {
  FirebaseEventRecord,
  FirebaseGalleryRecord,
  SparkMediaStats,
} from '@/lib/firebase/media-content';
import type {
  FirebaseAlumniApplicationRecord,
  FirebaseDonationConfirmationRecord,
} from '@/lib/firebase/alumni-donations';
import type { DonationQrConfig } from '@/types/database';
import {
  GoogleDriveStorageSection,
  UploadDestinationControl,
  type UploadDestinationMode,
} from '@/components/staff-portal/GoogleDriveStorageBar';
import { HeadmasterMobileConsole } from '@/components/staff-portal/HeadmasterMobileConsole';
import { StaffAlumniStudio } from '@/components/staff-portal/StaffAlumniStudio';
import { StaffDonationsStudio } from '@/components/staff-portal/StaffDonationsStudio';
import { StaffEventsStudio } from '@/components/staff-portal/StaffEventsStudio';
import { StaffGalleryStudio } from '@/components/staff-portal/StaffGalleryStudio';
import { StaffPwaInstallManager } from '@/components/staff-portal/StaffPwaInstallManager';
import { isRunningStandalone } from '@/lib/notifications/client';
import {
  NoticePdfPreviewFrame,
  toDownloadPdfUrl,
} from '@/components/shared/NoticePdfPreviewFrame';
import {
  FIREBASE_NOTICE_SECTIONS,
  getFirebaseSectionMeta,
  type FirebaseNoticeSectionId,
} from '@/lib/firebase/sections';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateIST, formatDateTimeIST, formatFileSize } from '@/lib/utils';

type DashboardStudioTab = 'notices' | 'events' | 'gallery' | 'alumni' | 'donations';

interface StaffDashboardClientProps {
  user: FirebaseVerifiedUser;
  initialNotices: FirebaseNoticeRecord[];
  initialEvents?: FirebaseEventRecord[];
  initialGalleryPhotos?: FirebaseGalleryRecord[];
  sparkStats?: SparkMediaStats;
  initialAlumniRequests?: FirebaseAlumniApplicationRecord[];
  initialDonationQrConfig?: DonationQrConfig;
  initialDonationConfirmations?: FirebaseDonationConfirmationRecord[];
}

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB (Free Spark-plan Firestore chunked upload)
const MAX_DRIVE_PDF_BYTES = 150 * 1024 * 1024; // 150 MB (5 TB Google Drive upload)
const CHUNK_SIZE_BYTES = 500 * 1024; // 500 KB per chunk

const DEFAULT_STAFF_QR_FALLBACK: DonationQrConfig = {
  enabled: true,
  qrImageUrl: null,
  qrStoragePath: null,
  payeeName: 'Jadavpur Vidyapith',
  upiId: null,
  bankDetails: null,
  instructions:
    'Scan the official QR code with any UPI app and submit the Payment Confirmation form below.',
  updatedAt: null,
  updatedByEmail: null,
};

function getTodayIstDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getDefaultScheduledIstDateTimeLocal(): string {
  const plusOneHour = new Date(Date.now() + 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(plusOneHour);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export function StaffDashboardClient({
  user,
  initialNotices,
  initialEvents = [],
  initialGalleryPhotos = [],
  sparkStats,
  initialAlumniRequests = [],
  initialDonationQrConfig = DEFAULT_STAFF_QR_FALLBACK,
  initialDonationConfirmations = [],
}: StaffDashboardClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [studioTab, setStudioTab] = useState<DashboardStudioTab>('notices');
  const [simpleAppMode, setSimpleAppMode] = useState<boolean>(user.role === 'headmaster');
  const [renderNowMs, setRenderNowMs] = useState(() => Date.now());
  const [notices, setNotices] = useState<FirebaseNoticeRecord[]>(initialNotices);
  const [events, setEvents] = useState<FirebaseEventRecord[]>(initialEvents);
  const [galleryPhotos, setGalleryPhotos] = useState<FirebaseGalleryRecord[]>(initialGalleryPhotos);
  const [alumniRequests, setAlumniRequests] =
    useState<FirebaseAlumniApplicationRecord[]>(initialAlumniRequests);
  const [donationQrConfig, setDonationQrConfig] =
    useState<DonationQrConfig>(initialDonationQrConfig);
  const [donationConfirmations, setDonationConfirmations] = useState<
    FirebaseDonationConfirmationRecord[]
  >(initialDonationConfirmations);
  const [activeSectionTab, setActiveSectionTab] = useState<'all' | FirebaseNoticeSectionId>('all');
  const [formSection, setFormSection] = useState<FirebaseNoticeSectionId>('general-notice');
  const [customNoticeType, setCustomNoticeType] = useState('');
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [tenderDeadline, setTenderDeadline] = useState('');
  const [publicationDate, setPublicationDate] = useState(() => getTodayIstDateString());
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledFor, setScheduledFor] = useState(() => getDefaultScheduledIstDateTimeLocal());
  const [isPinned, setIsPinned] = useState(false);
  const [showInTicker, setShowInTicker] = useState(true);
  const [noticeSortOrder, setNoticeSortOrder] = useState<'pinned-newest' | 'date-desc' | 'date-asc'>(
    'pinned-newest'
  );
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfUploadMode, setPdfUploadMode] = useState<UploadDestinationMode>('drive');
  const [externalPdfUrl, setExternalPdfUrl] = useState('');
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewNotice, setPreviewNotice] = useState<FirebaseNoticeRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const launchedAsStaffPwa = params.get('source') === 'staff-pwa' || isRunningStandalone();
    let storedPref: string | null = null;
    try {
      storedPref = window.localStorage.getItem('jv_staff_ui_mode');
    } catch {
      storedPref = null;
    }
    if (storedPref === 'simple' || (storedPref === null && (user.role === 'headmaster' || launchedAsStaffPwa))) {
      queueMicrotask(() => setSimpleAppMode(true));
    } else if (storedPref === 'full') {
      queueMicrotask(() => setSimpleAppMode(false));
    }
  }, [user.role]);

  function handleSetUiMode(useSimple: boolean) {
    setSimpleAppMode(useSimple);
    try {
      window.localStorage.setItem('jv_staff_ui_mode', useSimple ? 'simple' : 'full');
    } catch {
      // Ignore storage error
    }
  }

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: notices.length };
    for (const sec of FIREBASE_NOTICE_SECTIONS) {
      counts[sec.id] = 0;
    }
    for (const item of notices) {
      counts[item.section] = (counts[item.section] ?? 0) + 1;
    }
    return counts;
  }, [notices]);

  const pendingAlumniCount = useMemo(
    () => alumniRequests.filter((a) => a.status === 'pending').length,
    [alumniRequests]
  );

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notices.filter((item) => {
      if (activeSectionTab !== 'all' && item.section !== activeSectionTab) {
        return false;
      }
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
      if (noticeSortOrder === 'pinned-newest' && a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      const timeA = new Date(a.publishedAt).getTime();
      const timeB = new Date(b.publishedAt).getTime();
      return noticeSortOrder === 'date-asc' ? timeA - timeB : timeB - timeA;
    });
  }, [notices, activeSectionTab, searchQuery, noticeSortOrder]);

  function handleSelectSectionTab(sectionId: 'all' | FirebaseNoticeSectionId) {
    setActiveSectionTab(sectionId);
    if (sectionId !== 'all') {
      setFormSection(sectionId);
    }
  }

  async function uploadPdfToFirestoreChunks(
    file: File
  ): Promise<{ pdfUrl: string; storagePath: string; fileName: string; fileSizeBytes: number }> {
    const fileId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
    let finalPdfUrl = `/api/firebase/pdf/${fileId}`;

    for (let index = 0; index < totalChunks; index += 1) {
      const start = index * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const chunkBlob = file.slice(start, end, 'application/pdf');

      const form = new FormData();
      form.append('fileId', fileId);
      form.append('chunkIndex', String(index));
      form.append('totalChunks', String(totalChunks));
      form.append('fileName', file.name);
      form.append('fileSizeBytes', String(file.size));
      form.append('chunk', chunkBlob, file.name);

      const res = await fetch('/api/firebase/pdf/chunk', {
        method: 'POST',
        body: form,
      });

      const data = (await res.json()) as {
        ok: boolean;
        pdfUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? `PDF chunk upload failed at part ${index + 1}/${totalChunks}.`);
      }

      if (data.pdfUrl) {
        finalPdfUrl = data.pdfUrl;
      }

      setUploadProgress(Math.round(((index + 1) / totalChunks) * 100));
    }

    return {
      pdfUrl: finalPdfUrl,
      storagePath: `firestore-pdf:${fileId}`,
      fileName: file.name,
      fileSizeBytes: file.size,
    };
  }

  async function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);

    const trimmedExternalUrl = externalPdfUrl.trim();
    if (!pdfFile && !trimmedExternalUrl && !description.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Please upload a PDF file, paste a PDF link, or enter a text description.',
      });
      return;
    }

    if (pdfFile) {
      if (pdfFile.type !== 'application/pdf' && !pdfFile.name.toLowerCase().endsWith('.pdf')) {
        setStatusMessage({ type: 'error', text: 'Only PDF files (.pdf) are allowed.' });
        return;
      }
      const maxAllowed = pdfUploadMode === 'drive' ? MAX_DRIVE_PDF_BYTES : MAX_PDF_BYTES;
      if (pdfFile.size > maxAllowed) {
        setStatusMessage({
          type: 'error',
          text:
            pdfUploadMode === 'drive'
              ? 'PDF file exceeds the 150 MB Google Drive upload limit.'
              : 'PDF file exceeds the 10 MB Spark Firestore size limit. Switch to Google Drive (5 TB) above for larger files.',
        });
        return;
      }
    }

    setSubmitting(true);
    setUploadProgress(pdfFile ? 0 : null);
    setUploadStatusText(
      pdfFile
        ? pdfUploadMode === 'drive'
          ? 'Uploading PDF to 5 TB Google Drive...'
          : 'Uploading PDF to Spark Firestore...'
        : null
    );

    try {
      let uploaded: {
        pdfUrl: string;
        storagePath: string | null;
        fileName: string | null;
        fileSizeBytes: number | null;
      } | null = null;

      if (pdfFile) {
        if (pdfUploadMode === 'drive') {
          const driveAsset = await uploadFileToGoogleDrive(pdfFile, 'notices', (pct) => {
            setUploadProgress(pct);
          });
          uploaded = {
            pdfUrl: driveAsset.viewUrl,
            storagePath: driveAsset.storagePath,
            fileName: driveAsset.fileName,
            fileSizeBytes: driveAsset.fileSizeBytes,
          };
        } else {
          uploaded = await uploadPdfToFirestoreChunks(pdfFile);
        }
      } else if (trimmedExternalUrl) {
        uploaded = {
          pdfUrl: trimmedExternalUrl,
          storagePath: null,
          fileName: 'External PDF Link',
          fileSizeBytes: null,
        };
      }

      const deadlineIso =
        formSection === 'tender-notice' && tenderDeadline
          ? new Date(tenderDeadline).toISOString()
          : null;

      if (formSection === 'other' && customNoticeType.trim().length < 2) {
        setStatusMessage({
          type: 'error',
          text: 'Please specify a custom notice type label when "Other Notice Type" is selected.',
        });
        setSubmitting(false);
        return;
      }

      const scheduledForIso =
        scheduleEnabled && scheduledFor ? `${scheduledFor}:00+05:30` : null;

      const todayIst = getTodayIstDateString();
      const publishedAtIso = scheduledForIso
        ? scheduledForIso
        : publicationDate && publicationDate !== todayIst
          ? `${publicationDate}T12:00:00+05:30`
          : null;

      const res = await fetch('/api/firebase/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: formSection,
          customNoticeType: formSection === 'other' ? customNoticeType.trim() : null,
          title: title.trim(),
          titleBn: titleBn.trim() || null,
          description: description.trim() || null,
          descriptionBn: descriptionBn.trim() || null,
          pdfUrl: uploaded?.pdfUrl ?? null,
          storagePath: uploaded?.storagePath ?? null,
          fileName: uploaded?.fileName ?? null,
          fileSizeBytes: uploaded?.fileSizeBytes ?? null,
          isPinned,
          showInTicker,
          referenceNo: referenceNo.trim() || null,
          tenderDeadline: deadlineIso,
          publishedAt: publishedAtIso,
          scheduledFor: scheduledForIso,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        notice?: FirebaseNoticeRecord;
        notificationStats?: {
          total: number;
          sent: number;
        };
        error?: string;
      };

      if (!res.ok || !data.ok || !data.notice) {
        throw new Error(data.error ?? 'Failed to publish notice.');
      }

      setNotices((prev) => [data.notice!, ...prev]);
      setRenderNowMs(Date.now());
      setCustomNoticeType('');
      setTitle('');
      setTitleBn('');
      setDescription('');
      setDescriptionBn('');
      setReferenceNo('');
      setTenderDeadline('');
      setPublicationDate(getTodayIstDateString());
      setScheduleEnabled(false);
      setScheduledFor(getDefaultScheduledIstDateTimeLocal());
      setIsPinned(false);
      setShowInTicker(true);
      setPdfFile(null);
      setExternalPdfUrl('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      const secLabel =
        formSection === 'other' && data.notice.customNoticeType
          ? data.notice.customNoticeType
          : getFirebaseSectionMeta(formSection)?.label ?? formSection;
      const sentCount = data.notificationStats?.sent ?? 0;
      const isFutureScheduled =
        Boolean(scheduledForIso) && Date.parse(scheduledForIso!) > Date.now();
      setStatusMessage({
        type: 'success',
        text: isFutureScheduled
          ? `Scheduled "${data.notice.title}" (${secLabel}) for ${formatDateTimeIST(scheduledForIso!)} IST.`
          : sentCount > 0
            ? `Published to ${secLabel}, synced live, and pushed browser notifications to ${sentCount} device${sentCount === 1 ? '' : 's'}.`
            : `Published to ${secLabel} and synced live to the school website.`,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unexpected error publishing notice.',
      });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
      setUploadStatusText(null);
    }
  }

  async function handleTogglePin(item: FirebaseNoticeRecord) {
    const nextPinned = !item.isPinned;
    const res = await fetch(`/api/firebase/notices/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPinned: nextPinned }),
    });
    if (res.ok) {
      setNotices((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isPinned: nextPinned } : n))
      );
      router.refresh();
    }
  }

  async function handleToggleTicker(item: FirebaseNoticeRecord) {
    const nextTicker = !item.showInTicker;
    const res = await fetch(`/api/firebase/notices/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ showInTicker: nextTicker }),
    });
    if (res.ok) {
      setNotices((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, showInTicker: nextTicker } : n))
      );
      router.refresh();
    }
  }

  async function handleDelete(item: FirebaseNoticeRecord) {
    const confirmed = window.confirm(`Delete "${item.title}"? This also removes its attached PDF.`);
    if (!confirmed) return;

    const res = await fetch(`/api/firebase/notices/${item.id}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (res.ok && data.ok) {
      void deleteClientGoogleDriveFile(item.storagePath);
      setNotices((prev) => prev.filter((n) => n.id !== item.id));
      if (previewNotice?.id === item.id) {
        setPreviewNotice(null);
      }
      router.refresh();
    } else {
      setStatusMessage({ type: 'error', text: data.error ?? 'Failed to delete notice.' });
    }
  }

  async function handleSignOut() {
    try {
      await signOut(getFirebaseAuth());
    } catch {
      // Ignore client signout error
    }
    await fetch('/api/firebase/auth/session', { method: 'DELETE' });
    router.push('/staff-portal');
    router.refresh();
  }

  const classSections = FIREBASE_NOTICE_SECTIONS.filter((s) => s.group === 'classes');
  const institutionalSections = FIREBASE_NOTICE_SECTIONS.filter(
    (s) => s.group === 'institutional'
  );

  if (simpleAppMode) {
    return (
      <HeadmasterMobileConsole
        user={user}
        notices={notices}
        events={events}
        alumniRequests={alumniRequests}
        donationConfirmations={donationConfirmations}
        onSwitchToFullStudio={() => handleSetUiMode(false)}
        onNoticeCreated={(added) => setNotices((prev) => [added, ...prev])}
        onNoticeUpdated={(id, patch) =>
          setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)))
        }
        onNoticeDeleted={(id) => {
          setNotices((prev) => prev.filter((n) => n.id !== id));
          if (previewNotice?.id === id) setPreviewNotice(null);
        }}
        onEventCreated={(ev, syncedGallery) => {
          setEvents((prev) => [ev, ...prev]);
          if (syncedGallery && syncedGallery.length > 0) {
            setGalleryPhotos((prev) => [...syncedGallery, ...prev]);
          }
        }}
        onEventDeleted={(id) => setEvents((prev) => prev.filter((ev) => ev.id !== id))}
        onAlumniUpdated={(updated) =>
          setAlumniRequests((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
        }
        onDonationUpdated={(updated) =>
          setDonationConfirmations((prev) =>
            prev.map((d) => (d.id === updated.id ? updated : d))
          )
        }
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
            Firebase Institutional CMS • Notices (V–XII), Alumni, Donations &amp; Media
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-bold">
            Headmaster &amp; Admin Upload Studio
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        <StaffPwaInstallManager variant="dashboard" />

      {/* Verified Staff Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#438BC4]/25 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#12284B] text-[#FFF8E7]">
            {user.role === 'headmaster' ? (
              <UserCheck className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#0055A0]">
              {user.role === 'headmaster'
                ? 'Headmaster • Google Authenticated'
                : 'School Admin • Firebase Authenticated'}
            </p>
            <h2 className="font-editorial text-xl font-bold text-[#12284B]">
              {user.name}{' '}
              <span className="font-sans text-xs font-medium text-[#12284B]/65">
                ({user.email})
              </span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSetUiMode(true)}
            className="border-[#0055A0]/40 bg-[#FFF8E7] text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
          >
            <Smartphone className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Simple HM Mobile App View</span>
          </Button>
          <Link
            href="/staff-portal/notices"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#438BC4]/35 bg-[#FFF8E7] px-3.5 py-2 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>View Public Sections Board</span>
          </Link>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      {/* Studio Switcher + Spark Free Plan Storage Status */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-white p-3.5 shadow-xs sm:p-4 lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="Dashboard Publishing Studios"
          className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'notices'}
            onClick={() => setStudioTab('notices')}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 ${
              studioTab === 'notices'
                ? 'bg-[#12284B] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <FileText className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
            <span>Notices &amp; PDFs ({notices.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'events'}
            onClick={() => setStudioTab('events')}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 ${
              studioTab === 'events'
                ? 'bg-[#12284B] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <CalendarDays className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
            <span>Events &amp; Stories ({events.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'gallery'}
            onClick={() => setStudioTab('gallery')}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 ${
              studioTab === 'gallery'
                ? 'bg-[#12284B] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <Images className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
            <span>Website Gallery ({galleryPhotos.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'alumni'}
            onClick={() => setStudioTab('alumni')}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 ${
              studioTab === 'alumni'
                ? 'bg-[#12284B] text-white shadow-xs'
                : pendingAlumniCount > 0
                  ? 'border border-red-300 bg-red-50 text-red-900 hover:border-red-500'
                  : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <Users
              className={`h-4 w-4 ${pendingAlumniCount > 0 ? 'text-red-500' : 'text-[#8CC1E9]'}`}
              aria-hidden="true"
            />
            <span>Alumni Requests</span>
            {pendingAlumniCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                {pendingAlumniCount} Pending
              </span>
            ) : (
              <span>(0 pending)</span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'donations'}
            onClick={() => setStudioTab('donations')}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 ${
              studioTab === 'donations'
                ? 'bg-[#12284B] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <HeartHandshake className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
            <span>
              Donations &amp; QR (
              {donationConfirmations.filter((d) => d.status === 'pending').length} pending)
            </span>
          </button>
        </div>
      </div>

      {/* Prominent Red Alert when Alumni Registrations await HM / Admin Approval */}
      {pendingAlumniCount > 0 && studioTab !== 'alumni' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-xs text-red-950 shadow-xs"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
            <span>
              <strong>Pending Alumni Approvals ({pendingAlumniCount}):</strong>{' '}
              {pendingAlumniCount === 1
                ? '1 alumni registration request is'
                : `${pendingAlumniCount} alumni registration requests are`}{' '}
              waiting for Headmaster / Admin roll-number &amp; marksheet review.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setStudioTab('alumni')}
            className="h-8 bg-red-600 text-white hover:bg-red-700"
          >
            Review Pending Alumni &rarr;
          </Button>
        </div>
      )}

      {/* Unified 5 TB Google Drive Storage Connection & Fallback Quota Bar */}
      <GoogleDriveStorageSection sparkStats={sparkStats} />

      {studioTab === 'alumni' && (
        <div data-motion-skip-batch="true">
          <StaffAlumniStudio
            requests={alumniRequests}
            onRequestsChange={setAlumniRequests}
          />
        </div>
      )}

      {studioTab === 'donations' && (
        <div data-motion-skip-batch="true">
          <StaffDonationsStudio
            qrConfig={donationQrConfig}
            onQrConfigChange={setDonationQrConfig}
            confirmations={donationConfirmations}
            onConfirmationsChange={setDonationConfirmations}
          />
        </div>
      )}

      {studioTab === 'events' && (
        <div data-motion-skip-batch="true">
          <StaffEventsStudio
            events={events}
            onEventsChange={setEvents}
            onSyncedGalleryPhotos={(added) => setGalleryPhotos((prev) => [...added, ...prev])}
          />
        </div>
      )}

      {studioTab === 'gallery' && (
        <div data-motion-skip-batch="true">
          <StaffGalleryStudio photos={galleryPhotos} onPhotosChange={setGalleryPhotos} />
        </div>
      )}

      {studioTab === 'notices' && (
        <div data-motion-skip-batch="true" className="space-y-8">
          {/* 11-Section Navigation Strip */}
      <div className="space-y-3 rounded-2xl border border-[#438BC4]/25 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
              Notice &amp; Circular Sections (Classes V–XII, General, Public &amp; Tender)
            </h3>
            <p className="text-xs text-[#12284B]/65">
              Select a section below to filter notices and pre-select the upload target.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectSectionTab('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              activeSectionTab === 'all'
                ? 'bg-[#12284B] text-white'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            All Sections ({sectionCounts.all})
          </button>
        </div>

        <div className="space-y-2 pt-1">
          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {institutionalSections.map((sec) => {
              const active = activeSectionTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelectSectionTab(sec.id)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer sm:py-1.5 ${
                    active
                      ? 'bg-[#0055A0] text-white shadow-xs'
                      : 'border border-[#438BC4]/30 bg-[#FFF8E7]/75 text-[#12284B] hover:border-[#0055A0]'
                  }`}
                >
                  {sec.label} ({sectionCounts[sec.id] ?? 0})
                </button>
              );
            })}
          </div>

          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {classSections.map((sec) => {
              const active = activeSectionTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelectSectionTab(sec.id)}
                  className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:py-1.5 ${
                    active
                      ? 'bg-[#0055A0] text-white shadow-xs'
                      : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
                  }`}
                >
                  {sec.label} ({sectionCounts[sec.id] ?? 0})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Upload & Publish Form */}
        <Card className="lg:col-span-5">
          <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#FFF8E7]/70">
            <CardTitle className="font-editorial text-xl">
              Post PDF Notice &amp; Description
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {statusMessage && (
              <div
                role="alert"
                className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs font-semibold ${
                  statusMessage.type === 'success'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <form onSubmit={handlePublish} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fb-section">Target Section *</Label>
                <select
                  id="fb-section"
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value as FirebaseNoticeSectionId)}
                  className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                >
                  <optgroup label="Institutional Notices">
                    {institutionalSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.label} ({sec.labelBn})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Class-Wise Sections (Class 5 to Class 12)">
                    {classSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.label} ({sec.labelBn})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {formSection === 'other' && (
                <div className="space-y-1.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/55 p-3">
                  <Label htmlFor="fb-custom-type">Specify Notice Type (Others) *</Label>
                  <Input
                    id="fb-custom-type"
                    required
                    maxLength={80}
                    value={customNoticeType}
                    onChange={(e) => setCustomNoticeType(e.target.value)}
                    placeholder="e.g., Scholarship Circular, Annual Sports, PTM..."
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="fb-title">Notice Title *</Label>
                <Input
                  id="fb-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Class 10 Pre-Test Schedule & Syllabus"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-title-bn">Notice Title (বাংলা — Optional)</Label>
                <Input
                  id="fb-title-bn"
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="বাংলা শিরোনাম লিখুন"
                  className="font-bengali"
                />
              </div>

              {formSection === 'tender-notice' && (
                <div className="grid gap-3 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="fb-ref-no">Tender / NIQ Ref No.</Label>
                    <Input
                      id="fb-ref-no"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="JV/NIQ/2026-01"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fb-deadline">Submission Deadline</Label>
                    <Input
                      id="fb-deadline"
                      type="datetime-local"
                      value={tenderDeadline}
                      onChange={(e) => setTenderDeadline(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {formSection !== 'tender-notice' && (
                <div className="space-y-1.5">
                  <Label htmlFor="fb-ref-no-gen">Circular / Memo No. (Optional)</Label>
                  <Input
                    id="fb-ref-no-gen"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="e.g., JV/HM/2026/14"
                  />
                </div>
              )}

              {/* Publication Date Calendar + Future Scheduled Release */}
              <div className="space-y-3 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="fb-pub-date" className="flex items-center gap-1.5 text-xs font-bold">
                    <CalendarDays className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                    <span>Publication Date (Calendar)</span>
                  </Label>
                  <Input
                    id="fb-pub-date"
                    type="date"
                    disabled={scheduleEnabled}
                    value={publicationDate}
                    onChange={(e) => setPublicationDate(e.target.value)}
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#12284B]">
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(e) => setScheduleEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#0055A0]"
                  />
                  <Clock className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                  <span>Schedule notice publication for future date &amp; time</span>
                </label>

                {scheduleEnabled && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-scheduled-for" className="text-xs font-bold text-[#0055A0]">
                      Scheduled Publish Date &amp; Time (IST) *
                    </Label>
                    <Input
                      id="fb-scheduled-for"
                      type="datetime-local"
                      required
                      value={scheduledFor}
                      onChange={(e) => setScheduledFor(e.target.value)}
                    />
                    <p className="text-[11px] text-[#12284B]/75">
                      Stays hidden from public Notice Board and Top Rolling Ticker until this IST
                      time.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-desc">Description / Notice Text</Label>
                <Textarea
                  id="fb-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write detailed instructions or announcement text..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-desc-bn">Description (বাংলা — Optional)</Label>
                <Textarea
                  id="fb-desc-bn"
                  rows={3}
                  value={descriptionBn}
                  onChange={(e) => setDescriptionBn(e.target.value)}
                  placeholder="বাংলায় বিস্তারিত বিবরণ লিখুন..."
                  className="font-bengali"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fb-pdf">
                  Upload PDF Document (
                  {pdfUploadMode === 'drive'
                    ? '5 TB Google Drive — Shared Link on Website'
                    : 'Max 10 MB — Spark Firestore'}
                  )
                </Label>

                <UploadDestinationControl
                  mode={pdfUploadMode}
                  onModeChange={setPdfUploadMode}
                />

                <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-3.5">
                  <div className="flex items-center gap-3">
                    <FileUp className="h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <input
                      ref={fileInputRef}
                      id="fb-pdf"
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                      className="w-full text-xs text-[#12284B]"
                    />
                  </div>
                  {pdfFile && (
                    <p className="mt-2 text-[11px] font-semibold text-[#0055A0]">
                      Selected: {pdfFile.name} ({formatFileSize(pdfFile.size)})
                    </p>
                  )}
                  {uploadProgress !== null && (
                    <div className="mt-2.5 space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-[#12284B]">
                        <span>{uploadStatusText || 'Uploading PDF...'}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#438BC4]/20">
                        <div
                          className="h-full bg-[#0055A0] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fb-pdf-url">Or External PDF Link (Optional)</Label>
                <Input
                  id="fb-pdf-url"
                  type="url"
                  value={externalPdfUrl}
                  onChange={(e) => setExternalPdfUrl(e.target.value)}
                  placeholder="https://... (only if not uploading a file above)"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#12284B]">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 accent-[#0055A0]"
                />
                <Pin className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                <span>Pin this notice to top</span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/65 p-3 text-xs text-[#12284B]">
                <input
                  type="checkbox"
                  checked={showInTicker}
                  onChange={(e) => setShowInTicker(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#0055A0]"
                />
                <span className="space-y-0.5">
                  <span className="flex items-center gap-1.5 font-bold text-[#12284B]">
                    <Megaphone className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                    <span>Roll notice description &amp; body on top of all pages</span>
                  </span>
                  <span className="block text-[11px] font-medium text-[#12284B]/70">
                    When checked, the notice title and body text roll across the top announcement ticker of the website.
                  </span>
                </span>
              </label>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting
                  ? 'Uploading & Publishing...'
                  : scheduleEnabled
                    ? 'Schedule Notice Publication'
                    : 'Publish Notice to Section'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Published Notices List */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-[#438BC4]/15">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <CardTitle className="font-editorial text-xl">
                {activeSectionTab === 'all'
                  ? `All Published Notices (${filteredNotices.length})`
                  : `${getFirebaseSectionMeta(activeSectionTab)?.label ?? activeSectionTab} (${filteredNotices.length})`}
              </CardTitle>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <select
                  aria-label="Sort notices by date"
                  value={noticeSortOrder}
                  onChange={(e) =>
                    setNoticeSortOrder(
                      e.target.value as 'pinned-newest' | 'date-desc' | 'date-asc'
                    )
                  }
                  className="h-9 rounded-lg border border-[#438BC4]/40 bg-white px-2.5 text-xs font-semibold text-[#12284B]"
                >
                  <option value="pinned-newest">Pinned &amp; Latest Date</option>
                  <option value="date-desc">Date: Newest First ↓</option>
                  <option value="date-asc">Date: Oldest First ↑</option>
                </select>
                <div className="relative w-full min-w-0 sm:w-48">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#438BC4]"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search notices..."
                    className="h-9 pl-8 text-xs"
                  />
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="divide-y divide-[#438BC4]/15 p-6">
            {filteredNotices.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#12284B]/70">
                No notices published in this section yet. Use the form on the left to upload a PDF
                or post a text notice.
              </div>
            ) : (
              filteredNotices.map((item) => {
                const secMeta = getFirebaseSectionMeta(item.section);
                return (
                  <div key={item.id} className="space-y-2.5 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default" className="text-[10px]">
                            {item.section === 'other' && item.customNoticeType
                              ? item.customNoticeType
                              : secMeta?.label ?? item.section}
                          </Badge>
                          {item.scheduledFor && Date.parse(item.scheduledFor) > renderNowMs && (
                            <Badge
                              variant="clouds"
                              className="border border-amber-300 bg-amber-50 text-[10px] text-amber-900"
                            >
                              Scheduled: {formatDateTimeIST(item.scheduledFor)} IST
                            </Badge>
                          )}
                          {item.isPinned && (
                            <Badge variant="clouds" className="text-[10px]">
                              Pinned
                            </Badge>
                          )}
                          {item.showInTicker && (
                            <Badge variant="default" className="bg-[#0055A0] text-[10px] text-white">
                              Rolling on Top
                            </Badge>
                          )}
                          {item.pdfUrl && (
                            <Badge variant="sky" className="text-[10px]">
                              PDF ({formatFileSize(item.fileSizeBytes)})
                            </Badge>
                          )}
                          {item.referenceNo && (
                            <span className="font-mono text-[11px] font-semibold text-[#0055A0]">
                              {item.referenceNo}
                            </span>
                          )}
                          <span className="text-xs text-[#12284B]/60">
                            {formatDateIST(item.publishedAt)}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[#12284B]">{item.title}</h3>
                        {item.titleBn && (
                          <p className="font-bengali text-xs font-medium text-[#0055A0]">
                            {item.titleBn}
                          </p>
                        )}
                        {item.description && (
                          <p className="line-clamp-3 text-xs leading-relaxed text-[#12284B]/80">
                            {item.description}
                          </p>
                        )}
                        {item.section === 'tender-notice' && item.tenderDeadline && (
                          <p className="text-[11px] font-semibold text-[#0055A0]">
                            Deadline: {formatDateTimeIST(item.tenderDeadline)} IST
                          </p>
                        )}
                        <p className="text-[11px] text-[#12284B]/55">
                          Posted by {item.authorRole === 'headmaster' ? 'Headmaster' : 'Admin'} (
                          {item.authorEmail})
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.pdfUrl && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setPreviewNotice(item)}
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Preview</span>
                            </Button>
                            <a
                              href={toDownloadPdfUrl(item.pdfUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              aria-label={`Download PDF for ${item.title}`}
                              className="inline-flex h-8 items-center rounded-lg border border-[#438BC4]/35 bg-[#FFF8E7] px-2.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={
                            item.showInTicker
                              ? 'Stop rolling on top of website'
                              : 'Roll notice & description on top of website'
                          }
                          aria-label={
                            item.showInTicker
                              ? `Remove ${item.title} from top rolling ticker`
                              : `Roll ${item.title} on top of website`
                          }
                          onClick={() => handleToggleTicker(item)}
                          className={`h-8 w-8 ${
                            item.showInTicker
                              ? 'bg-[#0055A0]/15 text-[#0055A0]'
                              : 'text-[#12284B]/60 hover:text-[#0055A0]'
                          }`}
                        >
                          <Megaphone className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={item.isPinned ? 'Unpin notice' : 'Pin notice'}
                          onClick={() => handleTogglePin(item)}
                          className="h-8 w-8 text-[#0055A0]"
                        >
                          {item.isPinned ? (
                            <PinOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Pin className="h-4 w-4" aria-hidden="true" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => handleDelete(item)}
                          className="h-8 w-8 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Inline PDF Preview Drawer */}
      {previewNotice && previewNotice.pdfUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="PDF Notice Preview"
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

            <div data-lenis-prevent className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-5">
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
          </div>
        </div>
      )}
        </div>
      )}
      </div>
    </div>
  );
}
