'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { FirebaseAlumniApplicationRecord } from '@/lib/firebase/alumni-donations';
import type { AlumniRequestStatus } from '@/types/database';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDateTimeIST } from '@/lib/utils';

interface StaffAlumniStudioProps {
  requests: FirebaseAlumniApplicationRecord[];
  onRequestsChange: (
    updater: (prev: FirebaseAlumniApplicationRecord[]) => FirebaseAlumniApplicationRecord[]
  ) => void;
}

export function StaffAlumniStudio({ requests, onRequestsChange }: StaffAlumniStudioProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<'all' | AlumniRequestStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const counts = useMemo(() => {
    const res = { all: requests.length, pending: 0, approved: 0, rejected: 0 };
    for (const r of requests) {
      res[r.status] += 1;
    }
    return res;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.fullName,
          item.referenceCode,
          item.email,
          item.phone,
          item.enrolledYear,
          item.madhyamikYear,
          item.hsYear ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  async function handleDecision(item: FirebaseAlumniApplicationRecord, nextStatus: AlumniRequestStatus) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/staff/alumni/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        record?: FirebaseAlumniApplicationRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error ?? 'Failed to update alumni status.');
      }

      onRequestsChange((prev) => prev.map((r) => (r.id === item.id ? data.record! : r)));
      setFeedback({
        type: 'success',
        text:
          nextStatus === 'approved'
            ? `${item.fullName} approved and published to Alumni Membership Records.`
            : `${item.fullName} marked as ${nextStatus}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unexpected update error.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: FirebaseAlumniApplicationRecord) {
    const confirmed = window.confirm(
      `Permanently delete alumni application "${item.fullName}" (${item.referenceCode}) and uploaded verification files?`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/staff/alumni/${item.id}`, { method: 'DELETE' });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? 'Failed to delete alumni record.');
      }
      onRequestsChange((prev) => prev.filter((r) => r.id !== item.id));
      setFeedback({ type: 'success', text: `Deleted application for ${item.fullName}.` });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card className="border-[#438BC4]/25">
      <CardHeader className="border-b border-[#438BC4]/15 bg-[#FFF8E7]/65">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#0055A0]">
              Headmaster &amp; Admin Verification Queue
            </p>
            <CardTitle className="mt-0.5 font-editorial text-xl">
              Alumni Registration Approvals ({filtered.length})
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/alumni/membership"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#438BC4]/35 bg-white px-3 py-1.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/25"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
              <span>View Public Membership Page</span>
            </Link>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => {
              const isPendingTab = tab === 'pending' && counts.pending > 0;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                    statusFilter === tab
                      ? isPendingTab
                        ? 'bg-red-600 text-white'
                        : 'bg-[#12284B] text-white'
                      : isPendingTab
                        ? 'border border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                        : 'border border-[#438BC4]/30 bg-white text-[#12284B] hover:border-[#0055A0]'
                  }`}
                >
                  {isPendingTab && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        statusFilter === tab ? 'bg-white' : 'bg-red-600 animate-pulse'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {tab} ({counts[tab]})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#438BC4]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, batch..."
              className="h-9 pl-8 text-xs"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="divide-y divide-[#438BC4]/15 p-6">
        {feedback && (
          <div
            role="alert"
            className={`mb-5 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#12284B]/70">
            No alumni registration requests in this filter. Submissions from{' '}
            <Link href="/alumni" className="font-bold text-[#0055A0] underline">
              /alumni
            </Link>{' '}
            appear here for Headmaster &amp; Admin approval.
          </div>
        ) : (
          filtered.map((item) => {
            const isPending = item.status === 'pending';
            return (
              <div
                key={item.id}
                className={`space-y-4 py-5 first:pt-0 last:pb-0 ${
                  isPending ? 'rounded-xl border-l-4 border-l-red-600 bg-red-50/40 px-4 my-2 first:mt-0' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {item.photoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.photoUrl}
                        alt={item.fullName}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#438BC4]/35 object-cover"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                            Pending HM / Admin Approval
                          </span>
                        ) : (
                          <Badge
                            variant={item.status === 'approved' ? 'default' : 'clouds'}
                            className="text-[10px] uppercase"
                          >
                            {item.status}
                          </Badge>
                        )}
                        <span className="font-mono text-[11px] font-bold text-[#0055A0]">
                          {item.referenceCode}
                        </span>
                        <span className="text-xs text-[#12284B]/60">
                          Submitted {formatDateTimeIST(item.submittedAt)} IST
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#12284B]">{item.fullName}</h3>
                      <p className="text-xs font-semibold text-[#0055A0]">
                        Enrolled: {item.enrolledYear} ({item.yearsAtJv} yrs) • Madhyamik:{' '}
                        {item.madhyamikYear} ({item.madhyamikSchool})
                        {item.hsYear ? ` • H.S.: ${item.hsYear} (${item.hsSchool ?? 'JV'})` : ''}
                      </p>
                    </div>
                  </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.certificateUrl && (
                    <a
                      href={item.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#438BC4]/40 bg-[#FFF8E7] px-3 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                      <span>View Marksheet/Cert</span>
                    </a>
                  )}
                  {item.status !== 'approved' && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item, 'approved')}
                      className="h-8 bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </Button>
                  )}
                  {item.status !== 'rejected' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item, 'rejected')}
                      className="h-8 border-amber-300 text-amber-900 hover:bg-amber-50"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busyId === item.id}
                    aria-label={`Delete ${item.fullName}`}
                    onClick={() => handleDelete(item)}
                    className="h-8 w-8 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {/* Confidential Office-Only Verification Details */}
              <div className="grid gap-3 rounded-xl border border-[#438BC4]/20 bg-slate-50 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#0055A0]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Confidential Contact
                  </span>
                  <p className="mt-1 font-semibold text-[#12284B]">Mobile: {item.phone}</p>
                  <p className="text-[#12284B]/80">Email: {item.email}</p>
                  <p className="text-[#12284B]/80">DOB: {item.dob}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#0055A0]">
                    Permanent Address
                  </span>
                  <p className="mt-1 text-[#12284B]/85">{item.permanentAddress}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#0055A0]">
                    Mailing &amp; Occupation
                  </span>
                  <p className="mt-1 text-[#12284B]/85">{item.mailingAddress}</p>
                  {item.occupation && (
                    <p className="mt-0.5 font-medium text-[#0055A0]">Role: {item.occupation}</p>
                  )}
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#0055A0]">
                    JV Board Roll Numbers &amp; Memories
                  </span>
                  <p className="mt-1 font-semibold text-[#12284B]">
                    Class X (JV):{' '}
                    <span className="font-mono text-[#0055A0]">
                      {item.passedMadhyamikFromJv
                        ? `Yes • Roll: ${item.madhyamikRollNo || 'Not provided'}`
                        : `No (${item.madhyamikSchool})`}
                    </span>
                  </p>
                  <p className="font-semibold text-[#12284B]">
                    Class XII (JV):{' '}
                    <span className="font-mono text-[#0055A0]">
                      {item.passedHsFromJv
                        ? `Yes • Roll: ${item.hsRollNo || 'Not provided'}`
                        : item.hsYear
                          ? `No (${item.hsSchool || 'Other'})`
                          : 'N/A'}
                    </span>
                  </p>
                  {item.rememberedTeachers && (
                    <p className="mt-0.5 font-medium text-[#12284B]">
                      Teachers: {item.rememberedTeachers}
                    </p>
                  )}
                  <p className="mt-0.5 line-clamp-2 text-[#12284B]/80">
                    {item.memories || 'No memories written.'}
                  </p>
                </div>
              </div>

              {item.reviewedByEmail && (
                <p className="text-[11px] text-[#12284B]/60">
                  Last reviewed by {item.reviewedByRole === 'headmaster' ? 'Headmaster' : 'Admin'} (
                  {item.reviewedByEmail})
                  {item.reviewedAt ? ` on ${formatDateTimeIST(item.reviewedAt)} IST` : ''}
                </p>
              )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
