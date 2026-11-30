'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  LogOut,
  Pin,
  Trash2,
} from 'lucide-react';
import {
  createNoticeUploadUrlAction,
  deleteNoticeAction,
  publishNoticeAction,
} from '@/app/admin/notices/actions';
import { createClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateIST, formatFileSize } from '@/lib/utils';
import type { Notice, NoticeCategory, SchoolClass } from '@/types/database';

interface AdminNoticesClientProps {
  initialNotices: Notice[];
  classes: SchoolClass[];
  staffName: string;
  staffRole: string;
}

export function AdminNoticesClient({
  initialNotices,
  classes,
  staffName,
  staffRole,
}: AdminNoticesClientProps) {
  const router = useRouter();
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyBn, setBodyBn] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('general');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [isPinned, setIsPinned] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function toggleClassId(id: string) {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);
    setSubmitting(true);

    try {
      let attachmentPath: string | null = null;
      let attachmentSizeBytes: number | null = null;

      if (pdfFile) {
        if (pdfFile.type !== 'application/pdf') {
          setStatusMessage({ type: 'error', text: 'Only PDF attachments are permitted.' });
          setSubmitting(false);
          return;
        }
        if (pdfFile.size > 5 * 1024 * 1024) {
          setStatusMessage({ type: 'error', text: 'PDF file exceeds 5 MB limit.' });
          setSubmitting(false);
          return;
        }

        // 1. Mint Signed Upload URL via Server Action (never pass >1 MB bytes through Server Action)
        const signed = await createNoticeUploadUrlAction({
          fileName: pdfFile.name,
          contentType: 'application/pdf',
          fileSizeBytes: pdfFile.size,
        });

        if (!signed.ok) {
          setStatusMessage({ type: 'error', text: signed.error });
          setSubmitting(false);
          return;
        }

        // 2. Upload directly from browser -> Supabase Storage
        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from('public-media')
          .uploadToSignedUrl(signed.objectPath, signed.token, pdfFile);

        if (uploadError) {
          setStatusMessage({
            type: 'error',
            text: `Storage upload failed: ${uploadError.message}`,
          });
          setSubmitting(false);
          return;
        }

        attachmentPath = signed.objectPath;
        attachmentSizeBytes = pdfFile.size;
      }

      // 3. Commit notice metadata via Server Action + revalidatePath
      const published = await publishNoticeAction({
        title_en: titleEn,
        title_bn: titleBn || null,
        body_en: bodyEn || null,
        body_bn: bodyBn || null,
        category,
        target_class_ids: selectedClassIds.length > 0 ? selectedClassIds : null,
        attachment_path: attachmentPath,
        attachment_size_bytes: attachmentSizeBytes,
        is_pinned: isPinned,
      });

      if (!published.ok) {
        setStatusMessage({ type: 'error', text: published.error });
        setSubmitting(false);
        return;
      }

      setTitleEn('');
      setTitleBn('');
      setBodyEn('');
      setBodyBn('');
      setSelectedClassIds([]);
      setIsPinned(false);
      setPdfFile(null);
      setStatusMessage({
        type: 'success',
        text: 'Notice published and live on /notices.',
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Unexpected error while publishing notice.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteNoticeAction({ id });
    if (res.ok) {
      router.refresh();
    } else {
      setStatusMessage({ type: 'error', text: res.error });
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {/* Staff Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#438BC4]/25 bg-white p-5 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
            Verified AAL2 Session • {staffRole}
          </p>
          <h2 className="mt-0.5 font-editorial text-2xl font-bold text-[#12284B]">
            Welcome, {staffName}
          </h2>
        </div>
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Notice Publisher Form */}
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-[#438BC4]/15 bg-[#FFF8E7]/65 rounded-t-2xl">
            <CardTitle className="font-editorial text-xl">
              Publish Bilingual Official Notice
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
                <Label htmlFor="title-en">Title (English) *</Label>
                <Input
                  id="title-en"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g., Submission of BSP Portal TC for Class XI"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="title-bn">Title (বাংলা — Optional)</Label>
                <Input
                  id="title-bn"
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="বাংলা শিরোনাম লিখুন"
                  className="font-bengali"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="notice-category">Category *</Label>
                  <select
                    id="notice-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as NoticeCategory)}
                    className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-medium text-[#12284B]"
                  >
                    <option value="general">General</option>
                    <option value="urgent">Urgent</option>
                    <option value="admission">Admission</option>
                    <option value="exam">Exam</option>
                    <option value="holiday">Holiday</option>
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#12284B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                      className="h-4 w-4 accent-[#0055A0]"
                    />
                    <Pin className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                    <span>Pin to top of Notice Board</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="body-en">Circular Details (English)</Label>
                <Textarea
                  id="body-en"
                  value={bodyEn}
                  onChange={(e) => setBodyEn(e.target.value)}
                  placeholder="Full notice text..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="body-bn">Circular Details (বাংলা)</Label>
                <Textarea
                  id="body-bn"
                  value={bodyBn}
                  onChange={(e) => setBodyBn(e.target.value)}
                  placeholder="বাংলায় বিস্তারিত বিজ্ঞপ্তি..."
                  className="font-bengali"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Target Classes (Leave unchecked for Whole School)</Label>
                <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[#438BC4]/30 bg-slate-50 p-3 sm:grid-cols-2">
                  {classes.map((cls) => (
                    <label
                      key={cls.id}
                      className="flex items-center gap-2 text-xs text-[#12284B] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedClassIds.includes(cls.id)}
                        onChange={() => toggleClassId(cls.id)}
                        className="accent-[#0055A0]"
                      />
                      <span className="truncate">{cls.display_name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notice-pdf">Signed PDF Attachment (Max 5 MB)</Label>
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/40 p-3">
                  <FileUp className="h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                  <input
                    id="notice-pdf"
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                    className="w-full text-xs text-[#12284B]"
                  />
                </div>
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Uploading & Publishing...' : 'Publish Official Notice'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Published Notices List */}
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-[#438BC4]/15">
            <CardTitle className="font-editorial text-xl">
              Published Notices ({initialNotices.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#438BC4]/15 p-6">
            {initialNotices.length === 0 ? (
              <p className="text-sm text-[#12284B]/70">
                No notices published in Supabase yet. Use the form on the left to publish the first
                live circular.
              </p>
            ) : (
              initialNotices.map((notice) => (
                <div key={notice.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={notice.category === 'urgent' ? 'urgent' : 'default'}
                        className="uppercase text-[10px]"
                      >
                        {notice.category}
                      </Badge>
                      <span className="text-xs text-[#12284B]/60">
                        {formatDateIST(notice.published_at)}
                      </span>
                      {notice.attachment_path && (
                        <Badge variant="sky" className="text-[10px]">
                          PDF ({formatFileSize(notice.attachment_size_bytes)})
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#12284B]">{notice.title_en}</h3>
                    {notice.title_bn && (
                      <p className="font-bengali text-xs text-[#0055A0]">{notice.title_bn}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${notice.title_en}`}
                    onClick={() => handleDelete(notice.id)}
                    className="shrink-0 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
