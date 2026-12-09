import type { NoticeCategory } from '@/types/database';

export type FirebaseNoticeSectionId =
  | 'class-5'
  | 'class-6'
  | 'class-7'
  | 'class-8'
  | 'class-9'
  | 'class-10'
  | 'class-11'
  | 'class-12'
  | 'general-notice'
  | 'public-notice'
  | 'tender-notice'
  | 'other';

export interface FirebaseSectionMeta {
  id: FirebaseNoticeSectionId;
  label: string;
  labelBn: string;
  group: 'classes' | 'institutional';
  description: string;
  defaultCategory: NoticeCategory;
  mappedClassIds: string[];
}

export const FIREBASE_NOTICE_SECTIONS: FirebaseSectionMeta[] = [
  {
    id: 'class-5',
    label: 'Class 5',
    labelBn: 'পঞ্চম শ্রেণি',
    group: 'classes',
    description: 'Academic circulars, routines & PDFs for Class V (Bengali & English Medium).',
    defaultCategory: 'general',
    mappedClassIds: ['c-5-bn', 'c-5-en'],
  },
  {
    id: 'class-6',
    label: 'Class 6',
    labelBn: 'ষষ্ঠ শ্রেণি',
    group: 'classes',
    description: 'Academic circulars, routines & PDFs for Class VI.',
    defaultCategory: 'general',
    mappedClassIds: ['c-6-bn'],
  },
  {
    id: 'class-7',
    label: 'Class 7',
    labelBn: 'সপ্তম শ্রেণি',
    group: 'classes',
    description: 'Academic circulars, routines & PDFs for Class VII.',
    defaultCategory: 'general',
    mappedClassIds: ['c-7-bn'],
  },
  {
    id: 'class-8',
    label: 'Class 8',
    labelBn: 'অষ্টম শ্রেণি',
    group: 'classes',
    description: 'Academic circulars, routines & PDFs for Class VIII.',
    defaultCategory: 'general',
    mappedClassIds: ['c-8-bn'],
  },
  {
    id: 'class-9',
    label: 'Class 9',
    labelBn: 'নবম শ্রেণি',
    group: 'classes',
    description: 'Academic circulars, routines & registration notices for Class IX.',
    defaultCategory: 'general',
    mappedClassIds: ['c-9-bn'],
  },
  {
    id: 'class-10',
    label: 'Class 10',
    labelBn: 'দশম শ্রেণি (মাধ্যমিক)',
    group: 'classes',
    description: 'Madhyamik (WBBSE) circulars, test schedules & PDFs for Class X.',
    defaultCategory: 'exam',
    mappedClassIds: ['c-10-bn', 'c-10-en'],
  },
  {
    id: 'class-11',
    label: 'Class 11',
    labelBn: 'একাদশ শ্রেণি (উচ্চমাধ্যমিক)',
    group: 'classes',
    description: 'WBCHSE Class XI Science, Arts & Commerce circulars, admission & TC notices.',
    defaultCategory: 'general',
    mappedClassIds: ['c-11-sci', 'c-11-arts', 'c-11-com'],
  },
  {
    id: 'class-12',
    label: 'Class 12',
    labelBn: 'দ্বাদশ শ্রেণি (উচ্চমাধ্যমিক)',
    group: 'classes',
    description: 'Higher Secondary (WBCHSE) Class XII exam schedules, practicals & PDFs.',
    defaultCategory: 'exam',
    mappedClassIds: ['c-12-sci', 'c-12-arts', 'c-12-com'],
  },
  {
    id: 'general-notice',
    label: 'General Notice',
    labelBn: 'সাধারণ বিজ্ঞপ্তি',
    group: 'institutional',
    description: 'Whole-school general circulars, holidays, assemblies & office announcements.',
    defaultCategory: 'general',
    mappedClassIds: [],
  },
  {
    id: 'public-notice',
    label: 'Public Notice',
    labelBn: 'জনসাধারণের জন্য বিজ্ঞপ্তি',
    group: 'institutional',
    description: 'Public disclosures, guardian circulars, admission notifications & official memos.',
    defaultCategory: 'admission',
    mappedClassIds: [],
  },
  {
    id: 'tender-notice',
    label: 'Tender Notice',
    labelBn: 'টেন্ডার বিজ্ঞপ্তি',
    group: 'institutional',
    description: 'Government NIQ/NIT tender documents, quotation deadlines & procurement PDFs.',
    defaultCategory: 'general',
    mappedClassIds: [],
  },
  {
    id: 'other',
    label: 'Other Notice Type',
    labelBn: 'অন্যান্য বিজ্ঞপ্তি',
    group: 'institutional',
    description: 'Custom circular categories specified by Headmaster or School Admin.',
    defaultCategory: 'general',
    mappedClassIds: [],
  },
];

export const FIREBASE_SECTION_IDS = FIREBASE_NOTICE_SECTIONS.map((s) => s.id) as [
  FirebaseNoticeSectionId,
  ...FirebaseNoticeSectionId[],
];

export function getFirebaseSectionMeta(sectionId: string): FirebaseSectionMeta | undefined {
  return FIREBASE_NOTICE_SECTIONS.find((s) => s.id === sectionId);
}
