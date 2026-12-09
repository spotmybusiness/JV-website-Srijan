export type ProfileRole =
  | 'super_admin'
  | 'headmaster'
  | 'office_admin'
  | 'teacher'
  | 'student';

export type MediumType = 'bengali' | 'english' | 'both';

export type NoticeCategory = 'general' | 'admission' | 'exam' | 'holiday' | 'urgent';

export type EventCategory = 'academic' | 'cultural' | 'sports' | 'ceremony' | 'media' | 'holiday';

export type EventAudience = 'all' | 'secondary' | 'higher_secondary' | 'parents' | 'alumni';

export interface Profile {
  id: string;
  full_name: string;
  role: ProfileRole;
  medium: MediumType;
  is_active: boolean;
  created_at: string;
}

export interface SchoolClass {
  id: string;
  grade: number;
  stream: 'general' | 'science' | 'arts' | 'commerce';
  section: string;
  medium: 'bengali' | 'english';
  display_name: string;
}

export interface Notice {
  id: string;
  title_en: string;
  title_bn: string | null;
  body_en: string | null;
  body_bn: string | null;
  category: NoticeCategory;
  target_class_ids: string[] | null;
  attachment_path: string | null;
  attachment_size_bytes: number | null;
  is_pinned: boolean;
  show_in_ticker?: boolean;
  published_at: string;
  expires_at: string | null;
  created_by: string | null;
  updated_at: string;
  /** Optional local/seed metadata */
  attachment_url?: string | null;
  reference_no?: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title_en: string;
  title_bn: string | null;
  summary_en: string;
  summary_bn: string | null;
  description_en: string | null;
  description_bn: string | null;
  category: EventCategory;
  audience: EventAudience;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  cover_image_path: string | null;
  is_featured: boolean;
  created_by: string | null;
  created_at: string;
  /** Optional placeholder ID and verification badge for seed data */
  placeholder_id?: string;
  needs_verification?: boolean;
  external_link?: string;
  source_label?: string;
  gallery_images?: string[];
}

export interface Tender {
  id: string;
  reference_no: string;
  title_en: string;
  title_bn: string | null;
  submission_deadline: string;
  attachment_path: string;
  status: 'open' | 'closed' | 'archived';
  created_by: string | null;
  created_at: string;
}

export interface Topper {
  id: string;
  student_name: string;
  exam_type: 'madhyamik' | 'hs';
  exam_year: number;
  state_rank: number | null;
  percentage: number | null;
  message: string | null;
  photo_path: string | null;
  placeholder_id?: string;
  secondary_achievement?: string;
}

export interface FacultyMember {
  id: string;
  full_name: string;
  designation: string;
  department: string;
  medium: MediumType;
  qualification: string | null;
  photo_path: string | null;
  sort_order: number;
  is_active: boolean;
  placeholder_id?: string;
}

export interface UrgentAlertConfig {
  enabled: boolean;
  message_en: string;
  message_bn: string;
  href: string;
}

export interface TickerNoticeItem {
  id: string;
  title_en: string;
  title_bn: string | null;
  body_en: string | null;
  body_bn: string | null;
  category: NoticeCategory;
  section_label?: string | null;
  reference_no?: string | null;
  href: string;
  published_at: string;
}

export type AlumniRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PublicAlumniMember {
  id: string;
  referenceCode: string;
  fullName: string;
  enrolledYear: string;
  yearsAtJv: number;
  madhyamikYear: string;
  madhyamikSchool: string;
  hsYear: string | null;
  hsSchool: string | null;
  rememberedTeachers: string | null;
  memories: string | null;
  photoUrl: string | null;
  approvedAt: string;
}

export interface DonationQrConfig {
  enabled: boolean;
  qrImageUrl: string | null;
  qrStoragePath: string | null;
  payeeName: string;
  upiId: string | null;
  bankDetails: string | null;
  instructions: string | null;
  updatedAt: string | null;
  updatedByEmail: string | null;
}

export type DonationConfirmationStatus = 'pending' | 'verified' | 'rejected';
