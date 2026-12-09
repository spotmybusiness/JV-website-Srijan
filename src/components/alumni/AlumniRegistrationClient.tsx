'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { optimizeImageForSparkPlan } from '@/lib/firebase/media-utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';

function createVerificationChallenge() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 2;
  return { a, b, answer: String(a + b) };
}

export function AlumniRegistrationClient() {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const certInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAsPermanent, setSameAsPermanent] = useState(false);
  const [mailingAddress, setMailingAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [enrolledYear, setEnrolledYear] = useState('');
  const [yearsAtJv, setYearsAtJv] = useState('');
  const [passedMadhyamikFromJv, setPassedMadhyamikFromJv] = useState(true);
  const [madhyamikYear, setMadhyamikYear] = useState('');
  const [madhyamikSchool, setMadhyamikSchool] = useState('Jadavpur Vidyapith');
  const [madhyamikRollNo, setMadhyamikRollNo] = useState('');
  const [passedHsFromJv, setPassedHsFromJv] = useState(false);
  const [hsYear, setHsYear] = useState('');
  const [hsSchool, setHsSchool] = useState('Jadavpur Vidyapith');
  const [hsRollNo, setHsRollNo] = useState('');
  const [rememberedTeachers, setRememberedTeachers] = useState('');
  const [memories, setMemories] = useState('');

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [certificateFile, setCertificateFile] = useState<File | null>(null);

  const [challenge, setChallenge] = useState(() => createVerificationChallenge());
  const [captchaInput, setCaptchaInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const effectiveMailingAddress = useMemo(
    () => (sameAsPermanent ? permanentAddress : mailingAddress),
    [sameAsPermanent, permanentAddress, mailingAddress]
  );

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    if (!file) {
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      return;
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  }

  async function uploadPublicFile(
    rawFile: File,
    purpose: 'alumni-photo' | 'alumni-certificate'
  ): Promise<{ url: string; fileId: string; fileName: string }> {
    let fileToUpload = rawFile;
    if (rawFile.type.startsWith('image/')) {
      const prepared = await optimizeImageForSparkPlan(rawFile);
      fileToUpload = prepared.file;
    }

    const form = new FormData();
    form.append('purpose', purpose);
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
      throw new Error(data.error ?? `Failed to upload ${purpose}.`);
    }
    return {
      url: data.url,
      fileId: data.fileId,
      fileName: data.fileName ?? fileToUpload.name,
    };
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (captchaInput.trim() !== challenge.answer) {
      setErrorMsg('Human verification check failed. Please solve the arithmetic question.');
      setChallenge(createVerificationChallenge());
      setCaptchaInput('');
      return;
    }

    if (!certificateFile) {
      setErrorMsg('Please attach your Certificate / Marksheet @ JV for office verification.');
      return;
    }

    if (passedMadhyamikFromJv && madhyamikRollNo.trim().length < 2) {
      setErrorMsg(
        'Please enter your Madhyamik Roll Number as you passed Class X from Jadavpur Vidyapith.'
      );
      return;
    }

    if (passedHsFromJv && (hsYear.trim().length !== 4 || hsRollNo.trim().length < 2)) {
      setErrorMsg(
        'Please enter both your Higher Secondary passing year and Roll Number for Class XII from Jadavpur Vidyapith.'
      );
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number without +91 or 0.');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedPhoto: { url: string; fileId: string; fileName: string } | null = null;
      if (photoFile) {
        uploadedPhoto = await uploadPublicFile(photoFile, 'alumni-photo');
      }

      const uploadedCert = await uploadPublicFile(certificateFile, 'alumni-certificate');

      const res = await fetch('/api/alumni', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dob,
          phone: cleanPhone,
          email: email.trim(),
          permanentAddress: permanentAddress.trim(),
          mailingAddress: effectiveMailingAddress.trim(),
          occupation: occupation.trim() || null,
          enrolledYear: enrolledYear.trim(),
          yearsAtJv: Number(yearsAtJv),
          passedMadhyamikFromJv,
          madhyamikYear: madhyamikYear.trim(),
          madhyamikSchool: passedMadhyamikFromJv ? 'Jadavpur Vidyapith' : madhyamikSchool.trim(),
          madhyamikRollNo: madhyamikRollNo.trim() || null,
          passedHsFromJv,
          hsYear: hsYear.trim() || null,
          hsSchool: passedHsFromJv
            ? 'Jadavpur Vidyapith'
            : hsYear.trim()
              ? hsSchool.trim() || 'Jadavpur Vidyapith'
              : null,
          hsRollNo: hsRollNo.trim() || null,
          rememberedTeachers: rememberedTeachers.trim() || null,
          memories: memories.trim() || null,
          photoUrl: uploadedPhoto?.url ?? null,
          photoFileId: uploadedPhoto?.fileId ?? null,
          certificateUrl: uploadedCert.url,
          certificateFileId: uploadedCert.fileId,
          certificateFileName: uploadedCert.fileName,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        referenceCode?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.referenceCode) {
        throw new Error(data.error ?? 'Unable to submit alumni registration.');
      }

      setSubmittedRef(data.referenceCode);
      setFullName('');
      setDob('');
      setPhone('');
      setEmail('');
      setPermanentAddress('');
      setMailingAddress('');
      setSameAsPermanent(false);
      setOccupation('');
      setEnrolledYear('');
      setYearsAtJv('');
      setPassedMadhyamikFromJv(true);
      setMadhyamikYear('');
      setMadhyamikSchool('Jadavpur Vidyapith');
      setMadhyamikRollNo('');
      setPassedHsFromJv(false);
      setHsYear('');
      setHsSchool('Jadavpur Vidyapith');
      setHsRollNo('');
      setRememberedTeachers('');
      setMemories('');
      setPhotoFile(null);
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      setPhotoPreviewUrl(null);
      setCertificateFile(null);
      setCaptchaInput('');
      setChallenge(createVerificationChallenge());
      if (photoInputRef.current) photoInputRef.current.value = '';
      if (certInputRef.current) certInputRef.current.value = '';
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected submission error.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/alumni"
            className="inline-flex items-center gap-2 rounded-full bg-[#12284B] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
            <span>Welcome Back • Register</span>
          </Link>
          <Link
            href="/alumni/membership"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <Users className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Membership Records</span>
          </Link>
          <Link
            href="/donate"
            className="inline-flex items-center gap-2 rounded-full border border-[#438BC4]/35 bg-white px-4 py-2 text-xs font-bold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/20"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Donate &amp; Support</span>
          </Link>
        </div>
        <span className="text-xs font-semibold text-[#0055A0]">
          Requests reviewed by Headmaster &amp; Admin
        </span>
      </div>

      {submittedRef && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950 shadow-xs"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  Registration Submitted for Approval
                </p>
                <h2 className="font-editorial text-xl font-bold">
                  Thank you for reconnecting with Jadavpur Vidyapith!
                </h2>
                <p className="text-sm leading-relaxed text-emerald-900">
                  Your Alumni Registration has been sent to the{' '}
                  <strong>Headmaster &amp; School Admin</strong> for document verification. Once
                  approved, your profile &amp; memories will appear in{' '}
                  <strong>Membership Records</strong>.
                </p>
                <p className="pt-1 font-mono text-xs font-bold text-emerald-950">
                  Application Reference ID: {submittedRef}
                </p>
              </div>
            </div>
            <Link
              href="/alumni/membership"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              View Membership Records &rarr;
            </Link>
          </div>
        </div>
      )}

      <Card className="border-[#438BC4]/30 shadow-sm">
        <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#FFF8E7]/75 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="default" className="mb-2">
                Alumnus&apos; Details Form
              </Badge>
              <CardTitle className="font-editorial text-2xl text-[#12284B]">
                Register in Jadavpur Vidyapith Alumni Association
              </CardTitle>
            </div>
            <span className="text-xs font-medium text-[#12284B]/70">
              Fields marked with * are required
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-6 sm:p-8">
          {errorMsg && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs font-semibold text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal & Confidential Contact Details */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alm-name">Name in full *</Label>
                <Input
                  id="alm-name"
                  required
                  maxLength={90}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name of registrant"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alm-dob">Date of Birth *</Label>
                <Input
                  id="alm-dob"
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alm-phone">Mobile number (10 digits) *</Label>
                <Input
                  id="alm-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10 digit number without +91"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alm-email">Email address *</Label>
                <Input
                  id="alm-email"
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alm-perm-addr">Permanent address *</Label>
                <Textarea
                  id="alm-perm-addr"
                  required
                  rows={3}
                  maxLength={300}
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                  placeholder="Enter permanent residential address"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="alm-mail-addr">Mailing address *</Label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0055A0]">
                    <input
                      type="checkbox"
                      checked={sameAsPermanent}
                      onChange={(e) => setSameAsPermanent(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#0055A0]"
                    />
                    <span>Same as Permanent Address</span>
                  </label>
                </div>
                <Textarea
                  id="alm-mail-addr"
                  required
                  rows={3}
                  maxLength={300}
                  disabled={sameAsPermanent}
                  value={effectiveMailingAddress}
                  onChange={(e) => setMailingAddress(e.target.value)}
                  placeholder="Address to which all communication should be sent"
                />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="alm-occupation">Present occupation</Label>
                <Input
                  id="alm-occupation"
                  maxLength={90}
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="Enter present occupation / role"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alm-enrolled">Year of enrolment (approx) *</Label>
                <Input
                  id="alm-enrolled"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={enrolledYear}
                  onChange={(e) => setEnrolledYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="e.g., 2004"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alm-years">Years as a student at JV *</Label>
                <Input
                  id="alm-years"
                  type="number"
                  min={1}
                  max={15}
                  required
                  value={yearsAtJv}
                  onChange={(e) => setYearsAtJv(e.target.value)}
                  placeholder="e.g., 8"
                />
              </div>
            </div>

            {/* Foolproof JV Academic Verification History */}
            <div className="space-y-5 rounded-2xl border border-[#438BC4]/30 bg-[#FFF8E7]/55 p-4 sm:p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0055A0]">
                  Academic Verification at Jadavpur Vidyapith
                </p>
                <p className="mt-0.5 text-[11px] text-[#12284B]/75">
                  Roll numbers are kept strictly confidential for Headmaster &amp; Admin records
                  verification and are never shown publicly.
                </p>
              </div>

              {/* Class X / Madhyamik check */}
              <div className="space-y-3 rounded-xl border border-[#438BC4]/25 bg-white p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <Label className="text-xs font-bold text-[#12284B]">
                    Did you pass Class X (Madhyamik) from Jadavpur Vidyapith? *
                  </Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPassedMadhyamikFromJv(true);
                        setMadhyamikSchool('Jadavpur Vidyapith');
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        passedMadhyamikFromJv
                          ? 'bg-[#0055A0] text-white'
                          : 'border border-[#438BC4]/35 bg-slate-50 text-[#12284B]'
                      }`}
                    >
                      Yes (From JV)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPassedMadhyamikFromJv(false);
                        setMadhyamikSchool('');
                        setMadhyamikRollNo('');
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        !passedMadhyamikFromJv
                          ? 'bg-[#12284B] text-white'
                          : 'border border-[#438BC4]/35 bg-slate-50 text-[#12284B]'
                      }`}
                    >
                      No (Other School)
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="alm-madhyamik-yr">Madhyamik passing year *</Label>
                    <Input
                      id="alm-madhyamik-yr"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={madhyamikYear}
                      onChange={(e) => setMadhyamikYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="e.g., 2010"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="alm-madhyamik-sch">Class X school name *</Label>
                    <Input
                      id="alm-madhyamik-sch"
                      required
                      maxLength={90}
                      readOnly={passedMadhyamikFromJv}
                      value={passedMadhyamikFromJv ? 'Jadavpur Vidyapith' : madhyamikSchool}
                      onChange={(e) => setMadhyamikSchool(e.target.value)}
                      placeholder="Enter Class X school name"
                      className={passedMadhyamikFromJv ? 'bg-slate-50 font-semibold' : ''}
                    />
                  </div>

                  {passedMadhyamikFromJv && (
                    <div className="space-y-1.5">
                      <Label htmlFor="alm-madhyamik-roll" className="text-[#0055A0]">
                        Madhyamik Roll Number @ JV *
                      </Label>
                      <Input
                        id="alm-madhyamik-roll"
                        required
                        maxLength={50}
                        value={madhyamikRollNo}
                        onChange={(e) => setMadhyamikRollNo(e.target.value)}
                        placeholder="e.g., 123456N 0042"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Class XII / H.S. check */}
              <div className="space-y-3 rounded-xl border border-[#438BC4]/25 bg-white p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <Label className="text-xs font-bold text-[#12284B]">
                    Did you pass Class XII (Higher Secondary) from Jadavpur Vidyapith? *
                  </Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPassedHsFromJv(true);
                        setHsSchool('Jadavpur Vidyapith');
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        passedHsFromJv
                          ? 'bg-[#0055A0] text-white'
                          : 'border border-[#438BC4]/35 bg-slate-50 text-[#12284B]'
                      }`}
                    >
                      Yes (From JV)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPassedHsFromJv(false);
                        setHsRollNo('');
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        !passedHsFromJv
                          ? 'bg-[#12284B] text-white'
                          : 'border border-[#438BC4]/35 bg-slate-50 text-[#12284B]'
                      }`}
                    >
                      No / Different School
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="alm-hs-yr">
                      Higher Secondary (H.S.) year {passedHsFromJv ? '*' : '(Optional)'}
                    </Label>
                    <Input
                      id="alm-hs-yr"
                      inputMode="numeric"
                      maxLength={4}
                      required={passedHsFromJv}
                      value={hsYear}
                      onChange={(e) => setHsYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="e.g., 2012"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="alm-hs-sch">
                      Class XII school name {passedHsFromJv ? '*' : '(Optional)'}
                    </Label>
                    <Input
                      id="alm-hs-sch"
                      maxLength={90}
                      readOnly={passedHsFromJv}
                      value={passedHsFromJv ? 'Jadavpur Vidyapith' : hsSchool}
                      onChange={(e) => setHsSchool(e.target.value)}
                      placeholder="Leave blank if N/A"
                      className={passedHsFromJv ? 'bg-slate-50 font-semibold' : ''}
                    />
                  </div>

                  {passedHsFromJv && (
                    <div className="space-y-1.5">
                      <Label htmlFor="alm-hs-roll" className="text-[#0055A0]">
                        H.S. Roll Number @ JV *
                      </Label>
                      <Input
                        id="alm-hs-roll"
                        required
                        maxLength={50}
                        value={hsRollNo}
                        onChange={(e) => setHsRollNo(e.target.value)}
                        placeholder="e.g., 400112 089"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Memories & Remembered Teachers */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="alm-teachers">
                  Names of some teachers that you happen to remember
                </Label>
                <Input
                  id="alm-teachers"
                  maxLength={180}
                  value={rememberedTeachers}
                  onChange={(e) => setRememberedTeachers(e.target.value)}
                  placeholder="Enter names of teachers (optional)"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="alm-memories">
                    A few lines about your memories of Jadavpur Vidyapith
                  </Label>
                  <span className="text-[11px] font-medium text-[#12284B]/60">
                    {memories.length} / 400
                  </span>
                </div>
                <Textarea
                  id="alm-memories"
                  rows={3}
                  maxLength={400}
                  value={memories}
                  onChange={(e) => setMemories(e.target.value)}
                  placeholder="Share memorable moments from classrooms, teachers, annual sports, or friends..."
                />
              </div>
            </div>

            {/* Uploads: Recent Photo + Verification Certificate / Marksheet */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-4">
                <Label htmlFor="alm-photo" className="flex items-center gap-2 font-bold">
                  <ImagePlus className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                  <span>Recent photograph (Optional, JPG/PNG/WebP)</span>
                </Label>
                <input
                  ref={photoInputRef}
                  id="alm-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="mt-2.5 w-full text-xs text-[#12284B]"
                />
                {photoPreviewUrl && (
                  <div className="mt-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreviewUrl}
                      alt="Selected alumnus preview"
                      className="h-14 w-14 rounded-xl border border-[#438BC4]/35 object-cover"
                    />
                    <span className="text-xs font-medium text-[#0055A0]">
                      {photoFile?.name} (shown in directory once approved)
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-4">
                <Label htmlFor="alm-cert" className="flex items-center gap-2 font-bold">
                  <FileCheck2 className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                  <span>Certificate / Marksheet @ JV * (JPG/PNG/PDF, max 4 MB)</span>
                </Label>
                <input
                  ref={certInputRef}
                  id="alm-cert"
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
                  onChange={(e) => setCertificateFile(e.target.files?.[0] ?? null)}
                  className="mt-2.5 w-full text-xs text-[#12284B]"
                />
                <p className="mt-2 text-[11px] text-[#12284B]/70">
                  {certificateFile
                    ? `Selected: ${certificateFile.name}`
                    : 'Used strictly by Headmaster & School Admin for identity verification.'}
                </p>
              </div>
            </div>

            {/* Human Verification + Privacy N.B. */}
            <div className="grid gap-5 rounded-2xl border border-[#438BC4]/25 bg-slate-50 p-4 sm:grid-cols-12 sm:items-center sm:p-5">
              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="alm-captcha">
                  Human Verification: What is {challenge.a} + {challenge.b}? *
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="alm-captcha"
                    inputMode="numeric"
                    required
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="Enter sum"
                    className="max-w-32"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setChallenge(createVerificationChallenge());
                      setCaptchaInput('');
                    }}
                    aria-label="Refresh verification question"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#12284B]/80 sm:col-span-7">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                <p>
                  <strong>N.B:</strong> Confidential information (telephone number, email address,
                  address, occupation, and uploaded marksheet/certificate) will{' '}
                  <strong>not</strong> be publicly visible. People wishing to connect with an alumnus
                  write to the school, which forwards requests in confidence.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto sm:px-8">
                {submitting
                  ? 'Uploading Documents & Sending Request...'
                  : 'Submit Alumni Registration Request'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
