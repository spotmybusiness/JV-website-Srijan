'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  QrCode,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { FirebaseDonationConfirmationRecord } from '@/lib/firebase/alumni-donations';
import {
  isSupportedImageFile,
  MAX_RAW_IMAGE_BYTES,
  uploadImageToFirestoreChunks,
} from '@/lib/firebase/media-utils';
import type { DonationConfirmationStatus, DonationQrConfig } from '@/types/database';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateTimeIST } from '@/lib/utils';

interface StaffDonationsStudioProps {
  qrConfig: DonationQrConfig;
  onQrConfigChange: (next: DonationQrConfig) => void;
  confirmations: FirebaseDonationConfirmationRecord[];
  onConfirmationsChange: (
    updater: (prev: FirebaseDonationConfirmationRecord[]) => FirebaseDonationConfirmationRecord[]
  ) => void;
}

export function StaffDonationsStudio({
  qrConfig,
  onQrConfigChange,
  confirmations,
  onConfirmationsChange,
}: StaffDonationsStudioProps) {
  const router = useRouter();
  const qrFileInputRef = useRef<HTMLInputElement>(null);

  const [enabled, setEnabled] = useState(qrConfig.enabled);
  const [payeeName, setPayeeName] = useState(qrConfig.payeeName);
  const [upiId, setUpiId] = useState(qrConfig.upiId ?? '');
  const [bankDetails, setBankDetails] = useState(qrConfig.bankDetails ?? '');
  const [instructions, setInstructions] = useState(qrConfig.instructions ?? '');
  const [qrImageUrl, setQrImageUrl] = useState(qrConfig.qrImageUrl ?? '');
  const [qrStoragePath, setQrStoragePath] = useState<string | null>(qrConfig.qrStoragePath);
  const [selectedQrFile, setSelectedQrFile] = useState<File | null>(null);
  const [savingQr, setSavingQr] = useState(false);
  const [qrMessage, setQrMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [statusFilter, setStatusFilter] = useState<'all' | DonationConfirmationStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [listMessage, setListMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const counts = useMemo(() => {
    const res = { all: confirmations.length, pending: 0, verified: 0, rejected: 0 };
    for (const c of confirmations) {
      res[c.status] += 1;
    }
    return res;
  }, [confirmations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return confirmations.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.donorName,
          item.confirmationCode,
          item.transactionRef,
          item.email,
          item.phone,
          item.purpose,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [confirmations, statusFilter, searchQuery]);

  async function handleSaveQrConfig(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQrMessage(null);

    if (selectedQrFile) {
      if (!isSupportedImageFile(selectedQrFile)) {
        setQrMessage({ type: 'error', text: 'QR image must be a JPG, PNG, WebP, or GIF image.' });
        return;
      }
      if (selectedQrFile.size > MAX_RAW_IMAGE_BYTES) {
        setQrMessage({ type: 'error', text: 'QR image must be under 15 MB.' });
        return;
      }
    }

    setSavingQr(true);
    try {
      let nextImageUrl = qrImageUrl.trim() || null;
      let nextStoragePath = qrStoragePath;

      if (selectedQrFile) {
        const uploaded = await uploadImageToFirestoreChunks(selectedQrFile);
        nextImageUrl = uploaded.imageUrl;
        nextStoragePath = uploaded.storagePath;
        setQrImageUrl(uploaded.imageUrl);
        setQrStoragePath(uploaded.storagePath);
      }

      const res = await fetch('/api/staff/donations/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          payeeName: payeeName.trim() || 'Jadavpur Vidyapith',
          upiId: upiId.trim() || null,
          bankDetails: bankDetails.trim() || null,
          instructions: instructions.trim() || null,
          qrImageUrl: nextImageUrl,
          qrStoragePath: nextStoragePath,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        qrConfig?: DonationQrConfig;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.qrConfig) {
        throw new Error(data.error ?? 'Failed to save Donation QR configuration.');
      }

      onQrConfigChange(data.qrConfig);
      setSelectedQrFile(null);
      if (qrFileInputRef.current) qrFileInputRef.current.value = '';
      setQrMessage({
        type: 'success',
        text: 'Donation QR code and payment instructions published to /donate!',
      });
      router.refresh();
    } catch (err) {
      setQrMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save QR settings.',
      });
    } finally {
      setSavingQr(false);
    }
  }

  async function handleConfirmationStatus(
    item: FirebaseDonationConfirmationRecord,
    nextStatus: DonationConfirmationStatus
  ) {
    setBusyId(item.id);
    setListMessage(null);
    try {
      const res = await fetch(`/api/staff/donations/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        record?: FirebaseDonationConfirmationRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error ?? 'Failed to update confirmation status.');
      }

      onConfirmationsChange((prev) => prev.map((c) => (c.id === item.id ? data.record! : c)));
      setListMessage({
        type: 'success',
        text: `${item.confirmationCode} (${item.donorName}) marked as ${nextStatus}.`,
      });
      router.refresh();
    } catch (err) {
      setListMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirmation(item: FirebaseDonationConfirmationRecord) {
    const confirmed = window.confirm(
      `Delete payment confirmation ${item.confirmationCode} (${item.donorName})?`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setListMessage(null);
    try {
      const res = await fetch(`/api/staff/donations/${item.id}`, { method: 'DELETE' });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? 'Failed to delete confirmation.');
      }
      onConfirmationsChange((prev) => prev.filter((c) => c.id !== item.id));
      setListMessage({ type: 'success', text: `Deleted ${item.confirmationCode}.` });
      router.refresh();
    } catch (err) {
      setListMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: QR Code Setup Form */}
      <Card className="border-[#438BC4]/25 lg:col-span-5">
        <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#FFF8E7]/70">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="font-editorial text-xl">Official Payment QR Code</CardTitle>
            <Link
              href="/donate"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0055A0] hover:underline"
            >
              <span>Open /donate</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {qrMessage && (
            <div
              role="alert"
              className={`mb-4 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
                qrMessage.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-red-300 bg-red-50 text-red-900'
              }`}
            >
              {qrMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{qrMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveQrConfig} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3">
              <div>
                <p className="text-xs font-bold text-[#12284B]">Show QR Counter on /donate</p>
                <p className="text-[11px] text-[#12284B]/70">
                  Toggle public visibility of your payment QR code
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Enable public Donation QR code"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#0055A0]"
              />
            </div>

            {qrImageUrl && (
              <div className="flex flex-col items-center rounded-xl border border-[#438BC4]/30 bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrImageUrl}
                  alt="Current Uploaded Payment QR Code"
                  className="h-44 w-44 object-contain"
                />
                <span className="mt-2 text-[11px] font-semibold text-[#0055A0]">
                  Active QR Image
                </span>
              </div>
            )}

            <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-3.5">
              <Label htmlFor="qr-file" className="flex items-center gap-2 font-bold">
                <ImagePlus className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                <span>Upload / Replace QR Code Image (PNG/JPG/WebP)</span>
              </Label>
              <input
                ref={qrFileInputRef}
                id="qr-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => setSelectedQrFile(e.target.files?.[0] ?? null)}
                className="mt-2 w-full text-xs text-[#12284B]"
              />
              {selectedQrFile && (
                <p className="mt-1.5 text-[11px] font-semibold text-[#0055A0]">
                  Ready to upload: {selectedQrFile.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-payee">Payee / School Account Name *</Label>
              <Input
                id="qr-payee"
                required
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder="Jadavpur Vidyapith"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-upi">UPI ID (Optional)</Label>
              <Input
                id="qr-upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g., jadavpurvidyapith@sbi"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-bank">Bank / NEFT Account Details (Optional)</Label>
              <Textarea
                id="qr-bank"
                rows={3}
                value={bankDetails}
                onChange={(e) => setBankDetails(e.target.value)}
                placeholder="Bank Name, Account No., IFSC Code, Branch..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qr-inst">Donor Scanning Instructions</Label>
              <Textarea
                id="qr-inst"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={savingQr} className="w-full">
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>{savingQr ? 'Uploading & Saving QR...' : 'Save Official Donation QR'}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right: Payment Confirmations Verification Ledger */}
      <Card className="border-[#438BC4]/25 lg:col-span-7">
        <CardHeader className="border-b border-[#438BC4]/15">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="font-editorial text-xl">
              Payment Confirmations ({filtered.length})
            </CardTitle>
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#438BC4]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search donor, UTR, code..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(['pending', 'verified', 'rejected', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[#12284B] text-white'
                    : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-[#438BC4]/15 p-6">
          {listMessage && (
            <div
              role="alert"
              className={`mb-4 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
                listMessage.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-red-300 bg-red-50 text-red-900'
              }`}
            >
              {listMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{listMessage.text}</span>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#12284B]/70">
              No payment confirmations matching this filter yet.
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.status === 'verified'
                            ? 'default'
                            : item.status === 'rejected'
                              ? 'clouds'
                              : 'sky'
                        }
                        className="text-[10px] uppercase"
                      >
                        {item.status}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-[#0055A0]">
                        {item.confirmationCode}
                      </span>
                      <span className="text-sm font-bold text-[#12284B]">
                        ₹{item.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#12284B]">
                      {item.donorName}{' '}
                      <span className="font-normal text-[#12284B]/70">
                        ({item.alumniAffiliation}
                        {item.batchYear ? ` • ${item.batchYear}` : ''})
                      </span>
                    </h3>

                    <p className="text-xs text-[#12284B]/80">
                      <strong>UTR / Ref:</strong>{' '}
                      <span className="font-mono font-semibold text-[#0055A0]">
                        {item.transactionRef}
                      </span>{' '}
                      • Date: {item.paymentDate} ({item.paymentMode})
                    </p>
                    <p className="text-xs text-[#12284B]/75">
                      Purpose: {item.purpose} • Contact: {item.phone} • {item.email}
                    </p>
                    {item.remarks && (
                      <p className="text-xs italic text-[#12284B]/70">&ldquo;{item.remarks}&rdquo;</p>
                    )}
                    <p className="text-[11px] text-[#12284B]/55">
                      Submitted {formatDateTimeIST(item.submittedAt)} IST
                      {item.verifiedByEmail
                        ? ` • Reviewed by ${item.verifiedByRole === 'headmaster' ? 'Headmaster' : 'Admin'} (${item.verifiedByEmail})`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.receiptUrl && (
                      <a
                        href={item.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#438BC4]/40 bg-[#FFF8E7] px-2.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
                      >
                        <span>Receipt</span>
                        <ExternalLink className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
                      </a>
                    )}
                    {item.status !== 'verified' && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === item.id}
                        onClick={() => handleConfirmationStatus(item, 'verified')}
                        className="h-8 bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verify</span>
                      </Button>
                    )}
                    {item.status !== 'rejected' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === item.id}
                        onClick={() => handleConfirmationStatus(item, 'rejected')}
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
                      aria-label={`Delete ${item.confirmationCode}`}
                      onClick={() => handleDeleteConfirmation(item)}
                      className="h-8 w-8 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
