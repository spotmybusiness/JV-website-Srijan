'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowDown,
  Check,
  CheckCircle2,
  Copy,
  FileUp,
  HeartHandshake,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { optimizeImageForSparkPlan } from '@/lib/firebase/media-utils';
import type { DonationConfirmationStatus, DonationQrConfig } from '@/types/database';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateTimeIST } from '@/lib/utils';

interface ConfirmationReceipt {
  id: string;
  confirmationCode: string;
  donorName: string;
  amountInr: number;
  transactionRef: string;
  purpose: string;
  paymentDate: string;
  paymentMode: string;
  status: DonationConfirmationStatus;
  submittedAt: string;
  verifiedAt?: string | null;
}

const PURPOSE_OPTIONS = [
  'General School Development Fund',
  'Alumni Scholarship & Endowment',
  'Library & Science Laboratory Upgrade',
  'Campus Heritage & Infrastructure',
  'Student Cultural & Sports Welfare',
] as const;

const AFFILIATION_OPTIONS = [
  'Alumni (Ex-Student)',
  'Parent / Guardian',
  'Teacher / Staff',
  'Well-Wisher',
] as const;

const QUICK_AMOUNTS = [500, 1000, 2500, 5000] as const;

export function DonationPortalClient({ qrConfig }: { qrConfig: DonationQrConfig }) {
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const [copiedUpi, setCopiedUpi] = useState(false);

  const [donorName, setDonorName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [affiliation, setAffiliation] = useState<string>(AFFILIATION_OPTIONS[0]);
  const [batchYear, setBatchYear] = useState('');
  const [purpose, setPurpose] = useState<string>(PURPOSE_OPTIONS[0]);
  const [amountInr, setAmountInr] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI QR');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [remarks, setRemarks] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<ConfirmationReceipt | null>(null);

  // Status Lookup
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLast4, setLookupLast4] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<ConfirmationReceipt | null>(null);

  async function handleCopyUpi() {
    if (!qrConfig.upiId || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(qrConfig.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function uploadReceiptFile(
    rawFile: File
  ): Promise<{ url: string; fileId: string; fileName: string }> {
    let fileToUpload = rawFile;
    if (rawFile.type.startsWith('image/')) {
      const prepared = await optimizeImageForSparkPlan(rawFile);
      fileToUpload = prepared.file;
    }

    const form = new FormData();
    form.append('purpose', 'donation-receipt');
    form.append('file', fileToUpload, fileToUpload.name);

    const res = await fetch('/api/alumni/files', {
      method: 'POST',
      body: form,
    });
    const data = (await res.json()) as {
      ok: boolean;
      url?: string;
      fileId?: string;
      fileName?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.url || !data.fileId) {
      throw new Error(data.error ?? 'Failed to upload payment receipt.');
    }
    return {
      url: data.url,
      fileId: data.fileId,
      fileName: data.fileName ?? fileToUpload.name,
    };
  }

  async function handleSubmitConfirmation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    const numericAmount = Number(amountInr);
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg('Please enter the donated amount in INR (₹).');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedReceipt: { url: string; fileId: string; fileName: string } | null = null;
      if (receiptFile) {
        uploadedReceipt = await uploadReceiptFile(receiptFile);
      }

      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donorName: donorName.trim(),
          email: email.trim(),
          phone: cleanPhone,
          alumniAffiliation: affiliation,
          batchYear: batchYear.trim() || null,
          purpose,
          amountInr: numericAmount,
          transactionRef: transactionRef.trim(),
          paymentDate,
          paymentMode,
          receiptUrl: uploadedReceipt?.url ?? null,
          receiptFileId: uploadedReceipt?.fileId ?? null,
          receiptFileName: uploadedReceipt?.fileName ?? null,
          remarks: remarks.trim() || null,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        confirmation?: ConfirmationReceipt;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.confirmation) {
        throw new Error(data.error ?? 'Failed to submit payment confirmation.');
      }

      setConfirmedReceipt(data.confirmation);
      setDonorName('');
      setPhone('');
      setEmail('');
      setBatchYear('');
      setAmountInr('');
      setTransactionRef('');
      setReceiptFile(null);
      setRemarks('');
      if (receiptInputRef.current) {
        receiptInputRef.current.value = '';
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected submission error.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusLookup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    const code = lookupCode.trim().toUpperCase();
    const last4 = lookupLast4.replace(/\D/g, '');
    if (!code || last4.length !== 4) {
      setLookupError('Enter your Confirmation Code (e.g. JV-DON-...) and last 4 digits of mobile.');
      return;
    }

    setLookupBusy(true);
    try {
      const res = await fetch(
        `/api/donations?ref=${encodeURIComponent(code)}&last4=${encodeURIComponent(last4)}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as {
        ok: boolean;
        confirmation?: ConfirmationReceipt;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.confirmation) {
        throw new Error(data.error ?? 'No confirmation record found.');
      }
      setLookupResult(data.confirmation);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLookupBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/donate"
            className="inline-flex items-center gap-2 rounded-full bg-[#12284B] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
            <span>Donate &amp; Payment Confirmation</span>
          </Link>
          <Link
            href="/alumni"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Alumni Registration</span>
          </Link>
          <Link
            href="/alumni/membership"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <Users className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Membership Records</span>
          </Link>
        </div>

        <a
          href="#payment-confirmation"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0055A0] hover:underline"
        >
          <span>Skip to Payment Confirmation</span>
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* SECTION 1: QR Code Payment Box */}
      <section aria-labelledby="qr-payment-heading">
        <Card className="overflow-hidden border-[#438BC4]/30 shadow-sm">
          <CardHeader className="border-b border-[#438BC4]/15 bg-[#FFF8E7]/75 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="default" className="mb-2">
                  Step 1 • Scan &amp; Pay
                </Badge>
                <CardTitle id="qr-payment-heading" className="font-editorial text-2xl text-[#12284B]">
                  Official Donation QR Code &amp; Account Details
                </CardTitle>
              </div>
              <Badge variant={qrConfig.enabled && qrConfig.qrImageUrl ? 'sky' : 'clouds'}>
                {qrConfig.enabled && qrConfig.qrImageUrl
                  ? 'Active UPI / QR Counter'
                  : 'QR Setup Pending by Admin'}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-6 sm:p-8">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              {/* Left: High-Contrast QR Image Container */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#438BC4]/30 bg-[#FFF8E7]/55 p-6 text-center lg:col-span-5">
                {qrConfig.enabled && qrConfig.qrImageUrl ? (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-64 w-64 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#12284B]/15 bg-white p-3 shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrConfig.qrImageUrl}
                        alt={`Official Payment QR Code for ${qrConfig.payeeName}`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#12284B]">
                      {qrConfig.payeeName}
                    </p>
                    {qrConfig.upiId && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#12284B]">
                        <span className="font-mono">{qrConfig.upiId}</span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          aria-label="Copy UPI ID"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0055A0] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#12284B]"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 py-8">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#12284B] text-[#FFF8E7]">
                      <QrCode className="h-8 w-8 text-[#8CC1E9]" aria-hidden="true" />
                    </div>
                    <h3 className="font-editorial text-lg font-bold text-[#12284B]">
                      Official QR Code Will Appear Here
                    </h3>
                    <p className="mx-auto max-w-xs text-xs leading-relaxed text-[#12284B]/75">
                      School Admin or Headmaster can upload the official payment QR image anytime
                      from <strong>Staff Dashboard &rarr; Donations &amp; QR</strong>.
                    </p>
                  </div>
                )}
              </div>

              {/* Right: Instructions + Optional Bank Transfer Details */}
              <div className="space-y-5 lg:col-span-7">
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[#12284B]">
                    How to Contribute to Jadavpur Vidyapith
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#12284B]/80">
                    {qrConfig.instructions}
                  </p>
                </div>

                {qrConfig.bankDetails && (
                  <div className="rounded-xl border border-[#438BC4]/25 bg-slate-50 p-4 text-xs">
                    <p className="font-bold uppercase tracking-wider text-[#0055A0]">
                      Direct Bank Transfer Details (NEFT / IMPS)
                    </p>
                    <p className="mt-1.5 whitespace-pre-line font-mono text-xs leading-relaxed text-[#12284B]">
                      {qrConfig.bankDetails}
                    </p>
                  </div>
                )}

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/45 p-3.5">
                    <p className="font-bold text-[#12284B]">1. Scan &amp; Complete Payment</p>
                    <p className="mt-1 text-[#12284B]/75">
                      Pay via any UPI app using the QR code or UPI ID and save your 12-digit UTR /
                      Transaction ID.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/45 p-3.5">
                    <p className="font-bold text-[#12284B]">2. Submit Confirmation Below</p>
                    <p className="mt-1 text-[#12284B]/75">
                      Fill in the Payment Confirmation section below to receive a reference code for
                      Headmaster &amp; Admin verification.
                    </p>
                  </div>
                </div>

                <a
                  href="#payment-confirmation"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#12284B]"
                >
                  <span>Proceed to Payment Confirmation Section</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* SECTION 2 (BELOW): Payment Confirmation Section */}
      <section id="payment-confirmation" aria-labelledby="payment-confirmation-heading">
        <Card className="border-[#438BC4]/30 shadow-sm">
          <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#12284B] p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="clouds" className="mb-2">
                  Step 2 • Payment Confirmation Page
                </Badge>
                <CardTitle
                  id="payment-confirmation-heading"
                  className="font-editorial text-2xl text-white"
                >
                  Payment Confirmation &amp; Receipt Submission
                </CardTitle>
              </div>
              <span className="text-xs text-[#8CC1E9]">
                Verified by Headmaster &amp; School Admin
              </span>
            </div>
          </CardHeader>

          <CardContent className="p-6 sm:p-8">
            {confirmedReceipt ? (
              <div className="space-y-6">
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                          Payment Confirmation Recorded
                        </p>
                        <h3 className="mt-1 font-editorial text-2xl font-bold">
                          Thank You, {confirmedReceipt.donorName}!
                        </h3>
                        <p className="mt-1 text-sm text-emerald-900">
                          Your payment confirmation has been sent to the School Admin &amp;
                          Headmaster for ledger verification. Keep your Confirmation Code below.
                        </p>
                      </div>
                    </div>
                    <Badge variant="clouds" className="px-3 py-1 text-xs">
                      Status: Pending Office Verification
                    </Badge>
                  </div>

                  <div className="mt-5 grid gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">
                        Confirmation Code
                      </span>
                      <span className="mt-0.5 block font-mono text-sm font-bold text-[#12284B]">
                        {confirmedReceipt.confirmationCode}
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">Amount Paid</span>
                      <span className="mt-0.5 block text-sm font-bold text-[#12284B]">
                        ₹{confirmedReceipt.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">
                        Transaction / UTR Ref
                      </span>
                      <span className="mt-0.5 block font-mono font-bold text-[#12284B]">
                        {confirmedReceipt.transactionRef}
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">Purpose</span>
                      <span className="mt-0.5 block font-semibold text-[#12284B]">
                        {confirmedReceipt.purpose}
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">Payment Date</span>
                      <span className="mt-0.5 block font-semibold text-[#12284B]">
                        {confirmedReceipt.paymentDate} ({confirmedReceipt.paymentMode})
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[#0055A0]">Submitted At</span>
                      <span className="mt-0.5 block font-semibold text-[#12284B]">
                        {formatDateTimeIST(confirmedReceipt.submittedAt)} IST
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Button type="button" onClick={() => window.print()}>
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      <span>Print Confirmation Slip</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmedReceipt(null)}
                    >
                      Submit Another Payment Confirmation
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitConfirmation} className="space-y-6">
                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs font-semibold text-red-900"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="don-name">Donor Full Name *</Label>
                    <Input
                      id="don-name"
                      required
                      maxLength={100}
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Full name of contributor"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="don-phone">Mobile Number (10 digits) *</Label>
                    <Input
                      id="don-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10 digit mobile number"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="don-email">Email Address *</Label>
                    <Input
                      id="don-email"
                      type="email"
                      required
                      maxLength={120}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="For office acknowledgment"
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="don-affiliation">Affiliation *</Label>
                    <select
                      id="don-affiliation"
                      value={affiliation}
                      onChange={(e) => setAffiliation(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                    >
                      {AFFILIATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-batch">Batch / Passing Year (if Alumni)</Label>
                    <Input
                      id="don-batch"
                      maxLength={20}
                      value={batchYear}
                      onChange={(e) => setBatchYear(e.target.value)}
                      placeholder="e.g., 2008 Madhyamik"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-purpose">Contribution Purpose *</Label>
                    <select
                      id="don-purpose"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                    >
                      {PURPOSE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Amount + Payment Reference */}
                <div className="grid gap-5 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="don-amount">Amount Paid (INR ₹) *</Label>
                    <Input
                      id="don-amount"
                      type="number"
                      min={1}
                      step="1"
                      required
                      value={amountInr}
                      onChange={(e) => setAmountInr(e.target.value)}
                      placeholder="e.g., 1000"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setAmountInr(String(amt))}
                          className="cursor-pointer rounded-md border border-[#438BC4]/35 bg-white px-2 py-0.5 text-[11px] font-bold text-[#12284B] hover:bg-[#8CC1E9]/30"
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-mode">Payment Mode *</Label>
                    <select
                      id="don-mode"
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                    >
                      <option value="UPI QR">UPI QR Scan</option>
                      <option value="NEFT / IMPS / Bank Transfer">NEFT / IMPS / Bank Transfer</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-utr">Transaction ID / UTR No. *</Label>
                    <Input
                      id="don-utr"
                      required
                      maxLength={100}
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g., 429812345678"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-date">Payment Date *</Label>
                    <Input
                      id="don-date"
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-4">
                    <Label htmlFor="don-receipt" className="flex items-center gap-2 font-bold">
                      <FileUp className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                      <span>Payment Screenshot / Receipt (Optional, JPG/PNG/PDF)</span>
                    </Label>
                    <input
                      ref={receiptInputRef}
                      id="don-receipt"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
                      onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                      className="mt-2.5 w-full text-xs text-[#12284B]"
                    />
                    <p className="mt-1.5 text-[11px] text-[#12284B]/70">
                      {receiptFile
                        ? `Selected: ${receiptFile.name}`
                        : 'Accessible strictly to Headmaster & School Admin for matching your UTR.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="don-remarks">Remarks / Dedication Note (Optional)</Label>
                    <Textarea
                      id="don-remarks"
                      rows={3}
                      maxLength={400}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Optional note or tribute (e.g., in memory of batch or teacher)..."
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#438BC4]/15 pt-4">
                  <p className="flex items-center gap-2 text-xs text-[#12284B]/75">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <span>
                      Your confirmation is logged directly with the School Office for reconciliation.
                    </span>
                  </p>
                  <Button type="submit" disabled={submitting} className="w-full sm:w-auto sm:px-8">
                    {submitting
                      ? 'Submitting Payment Confirmation...'
                      : 'Confirm Donation Payment'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Check Existing Payment Confirmation Status */}
      <Card className="border-[#438BC4]/25 bg-slate-50/70">
        <CardContent className="p-5 sm:p-6">
          <form
            onSubmit={handleStatusLookup}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1">
              <Label htmlFor="lookup-code" className="text-xs font-bold">
                Verify Existing Payment Confirmation Status
              </Label>
              <Input
                id="lookup-code"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Confirmation Code (e.g., JV-DON-XXXXXX)"
              />
            </div>
            <div className="w-full space-y-1 sm:w-48">
              <Label htmlFor="lookup-last4" className="text-xs font-bold">
                Last 4 Digits of Mobile
              </Label>
              <Input
                id="lookup-last4"
                inputMode="numeric"
                maxLength={4}
                value={lookupLast4}
                onChange={(e) => setLookupLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="e.g., 4321"
              />
            </div>
            <Button type="submit" variant="outline" disabled={lookupBusy} className="h-10">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{lookupBusy ? 'Checking...' : 'Check Status'}</span>
            </Button>
          </form>

          {lookupError && (
            <p className="mt-3 text-xs font-semibold text-red-700">{lookupError}</p>
          )}
          {lookupResult && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#438BC4]/30 bg-white p-4 text-xs">
              <div>
                <p className="font-bold text-[#12284B]">
                  {lookupResult.donorName} • ₹{lookupResult.amountInr.toLocaleString('en-IN')}
                </p>
                <p className="text-[#12284B]/75">
                  Ref: <span className="font-mono">{lookupResult.confirmationCode}</span> • UTR:{' '}
                  <span className="font-mono">{lookupResult.transactionRef}</span>
                </p>
              </div>
              <Badge
                variant={
                  lookupResult.status === 'verified'
                    ? 'default'
                    : lookupResult.status === 'rejected'
                      ? 'clouds'
                      : 'sky'
                }
              >
                {lookupResult.status === 'verified'
                  ? 'Verified by School Office'
                  : lookupResult.status === 'rejected'
                    ? 'Unable to Match — Contact Office'
                    : 'Pending Office Verification'}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
