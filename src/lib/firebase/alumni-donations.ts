import 'server-only';

import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import type {
  AlumniRequestStatus,
  DonationConfirmationStatus,
  DonationQrConfig,
  PublicAlumniMember,
} from '@/types/database';

export const FIREBASE_ALUMNI_COLLECTION = 'firebase_alumni_requests';
export const FIREBASE_ALUMNI_FILES_COLLECTION = 'firebase_alumni_files';
export const FIREBASE_DONATIONS_COLLECTION = 'firebase_donation_confirmations';
export const FIREBASE_SITE_CONFIG_COLLECTION = 'firebase_site_config';
export const DONATION_QR_DOC_ID = 'donation_qr';

export interface FirebaseAlumniApplicationRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  dob: string;
  phone: string;
  email: string;
  permanentAddress: string;
  mailingAddress: string;
  occupation: string | null;
  enrolledYear: string;
  yearsAtJv: number;
  passedMadhyamikFromJv: boolean;
  madhyamikYear: string;
  madhyamikSchool: string;
  madhyamikRollNo: string | null;
  passedHsFromJv: boolean;
  hsYear: string | null;
  hsSchool: string | null;
  hsRollNo: string | null;
  rememberedTeachers: string | null;
  memories: string | null;
  photoUrl: string | null;
  photoFileId: string | null;
  certificateUrl: string | null;
  certificateFileId: string | null;
  certificateFileName: string | null;
  status: AlumniRequestStatus;
  reviewedByEmail: string | null;
  reviewedByRole: 'headmaster' | 'admin' | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  submittedAt: string;
  updatedAt: string;
}

export interface CreateAlumniApplicationInput {
  fullName: string;
  dob: string;
  phone: string;
  email: string;
  permanentAddress: string;
  mailingAddress: string;
  occupation?: string | null;
  enrolledYear: string;
  yearsAtJv: number;
  passedMadhyamikFromJv?: boolean;
  madhyamikYear: string;
  madhyamikSchool: string;
  madhyamikRollNo?: string | null;
  passedHsFromJv?: boolean;
  hsYear?: string | null;
  hsSchool?: string | null;
  hsRollNo?: string | null;
  rememberedTeachers?: string | null;
  memories?: string | null;
  photoUrl?: string | null;
  photoFileId?: string | null;
  certificateUrl?: string | null;
  certificateFileId?: string | null;
  certificateFileName?: string | null;
}

export interface FirebaseDonationConfirmationRecord {
  id: string;
  confirmationCode: string;
  donorName: string;
  email: string;
  phone: string;
  alumniAffiliation: string;
  batchYear: string | null;
  purpose: string;
  amountInr: number;
  transactionRef: string;
  paymentDate: string;
  paymentMode: string;
  receiptUrl: string | null;
  receiptFileId: string | null;
  receiptFileName: string | null;
  remarks: string | null;
  status: DonationConfirmationStatus;
  verifiedByEmail: string | null;
  verifiedByRole: 'headmaster' | 'admin' | null;
  verifiedAt: string | null;
  reviewNotes: string | null;
  submittedAt: string;
  updatedAt: string;
}

export interface CreateDonationConfirmationInput {
  donorName: string;
  email: string;
  phone: string;
  alumniAffiliation: string;
  batchYear?: string | null;
  purpose: string;
  amountInr: number;
  transactionRef: string;
  paymentDate: string;
  paymentMode: string;
  receiptUrl?: string | null;
  receiptFileId?: string | null;
  receiptFileName?: string | null;
  remarks?: string | null;
}

export const DEFAULT_DONATION_QR_CONFIG: DonationQrConfig = {
  enabled: true,
  qrImageUrl: null,
  qrStoragePath: null,
  payeeName: 'Jadavpur Vidyapith',
  upiId: null,
  bankDetails: null,
  instructions:
    'Scan the official QR code with any UPI app (PhonePe, Google Pay, Paytm, BHIM). After completing your payment, submit the confirmation form below to log your UTR / Transaction Reference ID.',
  updatedAt: null,
  updatedByEmail: null,
};

function toIsoString(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function generateReferenceCode(prefix: string): string {
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${stamp}${rand}`;
}

function mapDocToAlumniRecord(
  id: string,
  data: Record<string, unknown>
): FirebaseAlumniApplicationRecord {
  const statusRaw = String(data.status ?? 'pending');
  const status: AlumniRequestStatus =
    statusRaw === 'approved' || statusRaw === 'rejected' ? statusRaw : 'pending';

  return {
    id,
    referenceCode: String(data.referenceCode ?? `JV-ALM-${id.slice(0, 6).toUpperCase()}`),
    fullName: String(data.fullName ?? ''),
    dob: String(data.dob ?? ''),
    phone: String(data.phone ?? ''),
    email: String(data.email ?? ''),
    permanentAddress: String(data.permanentAddress ?? ''),
    mailingAddress: String(data.mailingAddress ?? ''),
    occupation: data.occupation ? String(data.occupation) : null,
    enrolledYear: String(data.enrolledYear ?? ''),
    yearsAtJv: typeof data.yearsAtJv === 'number' ? data.yearsAtJv : Number(data.yearsAtJv ?? 0),
    passedMadhyamikFromJv:
      typeof data.passedMadhyamikFromJv === 'boolean'
        ? data.passedMadhyamikFromJv
        : String(data.madhyamikSchool ?? '').toLowerCase().includes('jadavpur vidyapith'),
    madhyamikYear: String(data.madhyamikYear ?? ''),
    madhyamikSchool: String(data.madhyamikSchool ?? 'Jadavpur Vidyapith'),
    madhyamikRollNo: data.madhyamikRollNo ? String(data.madhyamikRollNo) : null,
    passedHsFromJv:
      typeof data.passedHsFromJv === 'boolean'
        ? data.passedHsFromJv
        : Boolean(
            data.hsYear &&
              String(data.hsSchool ?? '').toLowerCase().includes('jadavpur vidyapith')
          ),
    hsYear: data.hsYear ? String(data.hsYear) : null,
    hsSchool: data.hsSchool ? String(data.hsSchool) : null,
    hsRollNo: data.hsRollNo ? String(data.hsRollNo) : null,
    rememberedTeachers: data.rememberedTeachers ? String(data.rememberedTeachers) : null,
    memories: data.memories ? String(data.memories) : null,
    photoUrl: data.photoUrl ? String(data.photoUrl) : null,
    photoFileId: data.photoFileId ? String(data.photoFileId) : null,
    certificateUrl: data.certificateUrl ? String(data.certificateUrl) : null,
    certificateFileId: data.certificateFileId ? String(data.certificateFileId) : null,
    certificateFileName: data.certificateFileName ? String(data.certificateFileName) : null,
    status,
    reviewedByEmail: data.reviewedByEmail ? String(data.reviewedByEmail) : null,
    reviewedByRole:
      data.reviewedByRole === 'headmaster' || data.reviewedByRole === 'admin'
        ? data.reviewedByRole
        : null,
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : null,
    reviewNotes: data.reviewNotes ? String(data.reviewNotes) : null,
    submittedAt: toIsoString(data.submittedAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function mapAlumniRecordToPublicMember(
  record: FirebaseAlumniApplicationRecord
): PublicAlumniMember {
  return {
    id: record.id,
    referenceCode: record.referenceCode,
    fullName: record.fullName,
    enrolledYear: record.enrolledYear,
    yearsAtJv: record.yearsAtJv,
    madhyamikYear: record.madhyamikYear,
    madhyamikSchool: record.madhyamikSchool,
    hsYear: record.hsYear,
    hsSchool: record.hsSchool,
    rememberedTeachers: record.rememberedTeachers,
    memories: record.memories,
    photoUrl: record.photoUrl,
    approvedAt: record.reviewedAt || record.submittedAt,
  };
}

export async function createAlumniApplication(
  input: CreateAlumniApplicationInput
): Promise<FirebaseAlumniApplicationRecord> {
  const [{ Timestamp }, { getAdminDb }] = await Promise.all([
    import('firebase-admin/firestore'),
    import('@/lib/firebase/admin'),
  ]);
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const payload = {
    referenceCode: generateReferenceCode('JV-ALM'),
    fullName: input.fullName,
    dob: input.dob,
    phone: input.phone,
    email: input.email,
    permanentAddress: input.permanentAddress,
    mailingAddress: input.mailingAddress,
    occupation: input.occupation || null,
    enrolledYear: input.enrolledYear,
    yearsAtJv: input.yearsAtJv,
    passedMadhyamikFromJv: Boolean(input.passedMadhyamikFromJv),
    madhyamikYear: input.madhyamikYear,
    madhyamikSchool: input.madhyamikSchool,
    madhyamikRollNo: input.madhyamikRollNo || null,
    passedHsFromJv: Boolean(input.passedHsFromJv),
    hsYear: input.hsYear || null,
    hsSchool: input.hsSchool || null,
    hsRollNo: input.hsRollNo || null,
    rememberedTeachers: input.rememberedTeachers || null,
    memories: input.memories || null,
    photoUrl: input.photoUrl || null,
    photoFileId: input.photoFileId || null,
    certificateUrl: input.certificateUrl || null,
    certificateFileId: input.certificateFileId || null,
    certificateFileName: input.certificateFileName || null,
    status: 'pending' as AlumniRequestStatus,
    reviewedByEmail: null,
    reviewedByRole: null,
    reviewedAt: null,
    reviewNotes: null,
    submittedAt: nowIso,
    updatedAt: nowIso,
    submittedAtTs: Timestamp.now(),
  };

  const ref = await db.collection(FIREBASE_ALUMNI_COLLECTION).add(payload);
  return mapDocToAlumniRecord(ref.id, payload);
}

export async function listAllAlumniApplications(
  maxItems = 300
): Promise<FirebaseAlumniApplicationRecord[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb()
      .collection(FIREBASE_ALUMNI_COLLECTION)
      .orderBy('submittedAt', 'desc')
      .limit(maxItems)
      .get();

    return snap.docs.map((doc) => mapDocToAlumniRecord(doc.id, doc.data()));
  } catch {
    return [];
  }
}

export async function listApprovedPublicAlumniMembers(
  maxItems = 400
): Promise<PublicAlumniMember[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb()
      .collection(FIREBASE_ALUMNI_COLLECTION)
      .where('status', '==', 'approved')
      .limit(maxItems)
      .get();

    const records = snap.docs
      .map((doc) => mapDocToAlumniRecord(doc.id, doc.data()))
      .sort(
        (a, b) =>
          new Date(b.reviewedAt || b.submittedAt).getTime() -
          new Date(a.reviewedAt || a.submittedAt).getTime()
      );

    return records.map(mapAlumniRecordToPublicMember);
  } catch {
    return [];
  }
}

export async function updateAlumniApplicationStatus(
  id: string,
  updates: {
    status: AlumniRequestStatus;
    reviewedByEmail: string;
    reviewedByRole: 'headmaster' | 'admin';
    reviewNotes?: string | null;
  }
): Promise<FirebaseAlumniApplicationRecord | null> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_ALUMNI_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const patch = {
    status: updates.status,
    reviewedByEmail: updates.reviewedByEmail,
    reviewedByRole: updates.reviewedByRole,
    reviewedAt: nowIso,
    reviewNotes: updates.reviewNotes ?? null,
    updatedAt: nowIso,
  };

  await ref.update(patch);
  const updatedSnap = await ref.get();
  return mapDocToAlumniRecord(updatedSnap.id, updatedSnap.data() ?? {});
}

async function deleteStoredAlumniFile(fileId: string | null | undefined): Promise<void> {
  if (!fileId) return;
  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const fileRef = db.collection(FIREBASE_ALUMNI_FILES_COLLECTION).doc(fileId);
    const chunksSnap = await fileRef.collection('chunks').get();
    if (!chunksSnap.empty) {
      const batch = db.batch();
      chunksSnap.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }
    await fileRef.delete();
  } catch {
    // Ignore file cleanup errors so document deletion still succeeds
  }
}

export async function deleteAlumniApplication(id: string): Promise<boolean> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_ALUMNI_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }

  const data = snap.data() as { photoFileId?: string; certificateFileId?: string } | undefined;
  await ref.delete();
  await Promise.all([
    deleteStoredAlumniFile(data?.photoFileId),
    deleteStoredAlumniFile(data?.certificateFileId),
  ]);
  return true;
}

export async function getDonationQrConfig(): Promise<DonationQrConfig> {
  if (!isFirebaseAdminConfigured()) {
    return DEFAULT_DONATION_QR_CONFIG;
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb()
      .collection(FIREBASE_SITE_CONFIG_COLLECTION)
      .doc(DONATION_QR_DOC_ID)
      .get();

    if (!snap.exists) {
      return DEFAULT_DONATION_QR_CONFIG;
    }

    const data = snap.data() ?? {};
    return {
      enabled: data.enabled !== false,
      qrImageUrl: data.qrImageUrl ? String(data.qrImageUrl) : null,
      qrStoragePath: data.qrStoragePath ? String(data.qrStoragePath) : null,
      payeeName: data.payeeName ? String(data.payeeName) : 'Jadavpur Vidyapith',
      upiId: data.upiId ? String(data.upiId) : null,
      bankDetails: data.bankDetails ? String(data.bankDetails) : null,
      instructions: data.instructions
        ? String(data.instructions)
        : DEFAULT_DONATION_QR_CONFIG.instructions,
      updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : null,
      updatedByEmail: data.updatedByEmail ? String(data.updatedByEmail) : null,
    };
  } catch {
    return DEFAULT_DONATION_QR_CONFIG;
  }
}

export async function updateDonationQrConfig(
  updates: Partial<{
    enabled: boolean;
    qrImageUrl: string | null;
    qrStoragePath: string | null;
    payeeName: string;
    upiId: string | null;
    bankDetails: string | null;
    instructions: string | null;
  }>,
  updatedByEmail: string
): Promise<DonationQrConfig> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_SITE_CONFIG_COLLECTION).doc(DONATION_QR_DOC_ID);
  const nowIso = new Date().toISOString();

  await ref.set(
    {
      ...updates,
      updatedAt: nowIso,
      updatedByEmail,
    },
    { merge: true }
  );

  return getDonationQrConfig();
}

function mapDocToDonationRecord(
  id: string,
  data: Record<string, unknown>
): FirebaseDonationConfirmationRecord {
  const statusRaw = String(data.status ?? 'pending');
  const status: DonationConfirmationStatus =
    statusRaw === 'verified' || statusRaw === 'rejected' ? statusRaw : 'pending';

  return {
    id,
    confirmationCode: String(
      data.confirmationCode ?? `JV-DON-${id.slice(0, 6).toUpperCase()}`
    ),
    donorName: String(data.donorName ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    alumniAffiliation: String(data.alumniAffiliation ?? 'Well-Wisher'),
    batchYear: data.batchYear ? String(data.batchYear) : null,
    purpose: String(data.purpose ?? 'General School Development Fund'),
    amountInr: typeof data.amountInr === 'number' ? data.amountInr : Number(data.amountInr ?? 0),
    transactionRef: String(data.transactionRef ?? ''),
    paymentDate: String(data.paymentDate ?? ''),
    paymentMode: String(data.paymentMode ?? 'UPI QR'),
    receiptUrl: data.receiptUrl ? String(data.receiptUrl) : null,
    receiptFileId: data.receiptFileId ? String(data.receiptFileId) : null,
    receiptFileName: data.receiptFileName ? String(data.receiptFileName) : null,
    remarks: data.remarks ? String(data.remarks) : null,
    status,
    verifiedByEmail: data.verifiedByEmail ? String(data.verifiedByEmail) : null,
    verifiedByRole:
      data.verifiedByRole === 'headmaster' || data.verifiedByRole === 'admin'
        ? data.verifiedByRole
        : null,
    verifiedAt: data.verifiedAt ? toIsoString(data.verifiedAt) : null,
    reviewNotes: data.reviewNotes ? String(data.reviewNotes) : null,
    submittedAt: toIsoString(data.submittedAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function createDonationConfirmation(
  input: CreateDonationConfirmationInput
): Promise<FirebaseDonationConfirmationRecord> {
  const [{ Timestamp }, { getAdminDb }] = await Promise.all([
    import('firebase-admin/firestore'),
    import('@/lib/firebase/admin'),
  ]);
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const payload = {
    confirmationCode: generateReferenceCode('JV-DON'),
    donorName: input.donorName,
    email: input.email,
    phone: input.phone,
    alumniAffiliation: input.alumniAffiliation,
    batchYear: input.batchYear || null,
    purpose: input.purpose,
    amountInr: input.amountInr,
    transactionRef: input.transactionRef,
    paymentDate: input.paymentDate,
    paymentMode: input.paymentMode,
    receiptUrl: input.receiptUrl || null,
    receiptFileId: input.receiptFileId || null,
    receiptFileName: input.receiptFileName || null,
    remarks: input.remarks || null,
    status: 'pending' as DonationConfirmationStatus,
    verifiedByEmail: null,
    verifiedByRole: null,
    verifiedAt: null,
    reviewNotes: null,
    submittedAt: nowIso,
    updatedAt: nowIso,
    submittedAtTs: Timestamp.now(),
  };

  const ref = await db.collection(FIREBASE_DONATIONS_COLLECTION).add(payload);
  return mapDocToDonationRecord(ref.id, payload);
}

export async function listAllDonationConfirmations(
  maxItems = 300
): Promise<FirebaseDonationConfirmationRecord[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb()
      .collection(FIREBASE_DONATIONS_COLLECTION)
      .orderBy('submittedAt', 'desc')
      .limit(maxItems)
      .get();

    return snap.docs.map((doc) => mapDocToDonationRecord(doc.id, doc.data()));
  } catch {
    return [];
  }
}

export async function lookupDonationConfirmation(
  confirmationCode: string,
  phoneLast4: string
): Promise<{
  confirmationCode: string;
  donorName: string;
  amountInr: number;
  transactionRef: string;
  purpose: string;
  paymentDate: string;
  status: DonationConfirmationStatus;
  submittedAt: string;
  verifiedAt: string | null;
} | null> {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const snap = await getAdminDb()
      .collection(FIREBASE_DONATIONS_COLLECTION)
      .where('confirmationCode', '==', confirmationCode.trim().toUpperCase())
      .limit(1)
      .get();

    if (snap.empty) return null;
    const record = mapDocToDonationRecord(snap.docs[0].id, snap.docs[0].data());
    const normalizedPhone = record.phone.replace(/\D/g, '');
    if (!normalizedPhone.endsWith(phoneLast4.trim())) {
      return null;
    }

    return {
      confirmationCode: record.confirmationCode,
      donorName: record.donorName,
      amountInr: record.amountInr,
      transactionRef: record.transactionRef,
      purpose: record.purpose,
      paymentDate: record.paymentDate,
      status: record.status,
      submittedAt: record.submittedAt,
      verifiedAt: record.verifiedAt,
    };
  } catch {
    return null;
  }
}

export async function updateDonationConfirmationStatus(
  id: string,
  updates: {
    status: DonationConfirmationStatus;
    verifiedByEmail: string;
    verifiedByRole: 'headmaster' | 'admin';
    reviewNotes?: string | null;
  }
): Promise<FirebaseDonationConfirmationRecord | null> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_DONATIONS_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return null;
  }

  const nowIso = new Date().toISOString();
  await ref.update({
    status: updates.status,
    verifiedByEmail: updates.verifiedByEmail,
    verifiedByRole: updates.verifiedByRole,
    verifiedAt: nowIso,
    reviewNotes: updates.reviewNotes ?? null,
    updatedAt: nowIso,
  });

  const updatedSnap = await ref.get();
  return mapDocToDonationRecord(updatedSnap.id, updatedSnap.data() ?? {});
}

export async function deleteDonationConfirmation(id: string): Promise<boolean> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_DONATIONS_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }

  const data = snap.data() as { receiptFileId?: string } | undefined;
  await ref.delete();
  await deleteStoredAlumniFile(data?.receiptFileId);
  return true;
}
