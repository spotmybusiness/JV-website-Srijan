import type {
  EventItem,
  FacultyMember,
  Notice,
  SchoolClass,
  Tender,
  Topper,
  UrgentAlertConfig,
} from '@/types/database';

export const SCHOOL_IDENTITY = {
  nameEn: 'Jadavpur Vidyapith',
  nameBn: 'যাদবপুর বিদ্যাপীঠ',
  estd: '1957',
  cityEn: 'Jadavpur, Kolkata',
  cityBn: 'যাদবপুর, কলকাতা',
  affiliationEn:
    'Govt.-Sponsored Co-Ed Higher Secondary School • Bengali & English Medium (Classes V–XII)',
  affiliationBn:
    'সরকারি পোষিত সহ-শিক্ষা উচ্চমাধ্যমিক বিদ্যালয় • বাংলা ও ইংরেজি মাধ্যম (পঞ্চম–দ্বাদশ শ্রেণি)',
  youtubeChannelUrl: 'https://www.youtube.com/channel/UC1LjjWld52EM-vVC3akHorg/videos',
  addressEn: '188, Raja Subodh Chandra Mallick Road, Jadavpur, Kolkata – 700032, West Bengal',
  addressBn: '১৮৮, রাজা সুবোধ চন্দ্র মল্লিক রোড, যাদবপুর, কলকাতা – ৭০০০৩২, পশ্চিমবঙ্গ',
  email: 'office@jadavpurvidyapith.ac.in',
  phone: '+91 (033) 2414-XXXX [Verify Office Number]',
  udiseNote: 'WB Govt. Sponsored H.S. Institution • WBBSE & WBCHSE',
} as const;

export const SEED_URGENT_ALERT: UrgentAlertConfig = {
  enabled: true,
  message_en:
    'Urgent Notice: Submission of BSP Portal-Generated Transfer Certificate (TC) mandatory for Class XI Registration.',
  message_bn:
    'জরুরি বিজ্ঞপ্তি: একাদশ শ্রেণির রেজিস্ট্রেশনের জন্য BSP পোর্টাল-জেনারেটেড ট্রান্সফার সার্টিফিকেট (TC) জমা দেওয়া বাধ্যতামূলক।',
  href: '/notices',
};

export const SEED_CLASSES: SchoolClass[] = [
  { id: 'c-5-bn', grade: 5, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class V (Bengali Medium)' },
  { id: 'c-5-en', grade: 5, stream: 'general', section: 'A', medium: 'english', display_name: 'Class V (English Medium)' },
  { id: 'c-6-bn', grade: 6, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class VI (Bengali Medium)' },
  { id: 'c-7-bn', grade: 7, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class VII (Bengali Medium)' },
  { id: 'c-8-bn', grade: 8, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class VIII (Bengali Medium)' },
  { id: 'c-9-bn', grade: 9, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class IX (Bengali Medium)' },
  { id: 'c-10-bn', grade: 10, stream: 'general', section: 'A', medium: 'bengali', display_name: 'Class X - Madhyamik (Bengali)' },
  { id: 'c-10-en', grade: 10, stream: 'general', section: 'A', medium: 'english', display_name: 'Class X - Madhyamik (English)' },
  { id: 'c-11-sci', grade: 11, stream: 'science', section: 'A', medium: 'english', display_name: 'Class XI Science' },
  { id: 'c-11-arts', grade: 11, stream: 'arts', section: 'A', medium: 'bengali', display_name: 'Class XI Arts' },
  { id: 'c-11-com', grade: 11, stream: 'commerce', section: 'A', medium: 'english', display_name: 'Class XI Commerce' },
  { id: 'c-12-sci', grade: 12, stream: 'science', section: 'A', medium: 'english', display_name: 'Class XII Science' },
  { id: 'c-12-arts', grade: 12, stream: 'arts', section: 'A', medium: 'bengali', display_name: 'Class XII Arts' },
  { id: 'c-12-com', grade: 12, stream: 'commerce', section: 'A', medium: 'english', display_name: 'Class XII Commerce' },
];

export const SEED_NOTICES: Notice[] = [
  {
    id: 'seed-notice-bsp-tc',
    reference_no: 'JV/HS/REG/BSP-TC-01',
    title_en:
      'Urgent Submission of BSP Portal-Generated Transfer Certificate (TC) for Class XI Registration',
    title_bn:
      'একাদশ শ্রেণির রেজিস্ট্রেশনের জন্য BSP পোর্টাল-জেনারেটেড ট্রান্সফার সার্টিফিকেট (TC) জরুরি জমা প্রসঙ্গে',
    body_en:
      'All newly admitted students of Class XI (Science, Arts, and Commerce — Bengali & English Medium) who transferred from other WBBSE/recognized schools are strictly instructed to submit their Banglar Shiksha Portal (BSP) generated online Transfer Certificate (TC) at the School Office Counter within working hours (11:00 AM – 2:30 PM). Failure to submit the BSP TC will stall WBCHSE Class XI Registration.',
    body_bn:
      'অন্যান্য বিদ্যালয় থেকে আগত একাদশ শ্রেণির (বিজ্ঞান, কলা ও বাণিজ্য — বাংলা এবং ইংরেজি মাধ্যম) সকল নব-ভর্তি ছাত্র-ছাত্রীদের জানানো হচ্ছে যে, উচ্চমাধ্যমিক সংসদের (WBCHSE) রেজিস্ট্রেশনের জন্য বাংলার শিক্ষা পোর্টাল (BSP) থেকে প্রাপ্ত অনলাইন ট্রান্সফার সার্টিফিকেট (TC) অবিলম্বে বিদ্যালয় অফিসে (সকাল ১১টা – দুপুর ২:৩০) জমা দিতে হবে।',
    category: 'urgent',
    target_class_ids: ['c-11-sci', 'c-11-arts', 'c-11-com'],
    attachment_path: null,
    attachment_size_bytes: null,
    is_pinned: true,
    published_at: '2026-07-18T05:30:00.000Z',
    expires_at: null,
    created_by: null,
    updated_at: '2026-07-18T05:30:00.000Z',
  },
  {
    id: 'seed-notice-nasha-mukt',
    reference_no: 'JV/GEN/NMB-2026',
    title_en: 'Participation Notice: Nasha Mukt Bharat Abhiyan Awareness Pledge & Programme',
    title_bn: 'নেশা মুক্ত ভারত (Nasha Mukt Bharat) অভিযানে অংশগ্রহণ সংক্রান্ত বিজ্ঞপ্তি',
    body_en:
      'In accordance with the School Education Department directive, all students from Classes VIII to XII and teaching staff are requested to participate in the Nasha Mukt Bharat Abhiyan awareness assembly and pledge ceremony in the Main Prayer Courtyard following the morning bell.',
    body_bn:
      'বিদ্যালয় শিক্ষা দপ্তরের নির্দেশানুযায়ী অষ্টম থেকে দ্বাদশ শ্রেণির সকল শিক্ষার্থী ও শিক্ষক-শিক্ষিকাদের "নেশা মুক্ত ভারত অভিযান" সচেতনতা কর্মসূচি ও শপথ গ্রহণ অনুষ্ঠানে উপস্থিত থাকার জন্য অনুরোধ করা হচ্ছে।',
    category: 'general',
    target_class_ids: null,
    attachment_path: null,
    attachment_size_bytes: null,
    is_pinned: false,
    published_at: '2026-07-12T06:00:00.000Z',
    expires_at: null,
    created_by: null,
    updated_at: '2026-07-12T06:00:00.000Z',
  },
  {
    id: 'seed-notice-xi-admission',
    reference_no: 'JV/ADM/XI-2026',
    title_en: 'Higher Secondary (Class XI) Admission Guidelines & Document Verification Schedule',
    title_bn: 'উচ্চমাধ্যমিক (একাদশ শ্রেণি) ভর্তি নির্দেশিকা ও নথিপত্র যাচাই সূচি',
    body_en:
      'Provisional merit-listed candidates for Class XI (Science, Arts & Commerce — Bengali & English Medium) must carry original Madhyamik Marksheet, Admit Card, Caste/PH Certificate (if applicable), Aadhaar copy, two passport photographs, and BSP Transfer Certificate for verification at the Academic Block.',
    body_bn:
      'একাদশ শ্রেণির মেধা তালিকায় স্থানপ্রাপ্ত প্রার্থীদের মূল মাধ্যমিক মার্কশিট, অ্যাডমিট কার্ড, জাতিগত শংসাপত্র (প্রযোজ্য ক্ষেত্রে), আধার কার্ডের প্রতিলিপি, দুই কপি পাসপোর্ট ছবি এবং BSP ট্রান্সফার সার্টিফিকেট সহ নির্ধারিত দিনে নথি যাচাইয়ের জন্য উপস্থিত থাকতে হবে।',
    category: 'admission',
    target_class_ids: ['c-11-sci', 'c-11-arts', 'c-11-com'],
    attachment_path: null,
    attachment_size_bytes: null,
    is_pinned: true,
    published_at: '2026-06-05T05:00:00.000Z',
    expires_at: null,
    created_by: null,
    updated_at: '2026-06-05T05:00:00.000Z',
  },
  {
    id: 'seed-notice-summative-exam',
    reference_no: 'JV/EXAM/2ND-SUM-2026',
    title_en: 'Second Summative Evaluation Schedule (Classes V to X — Bengali & English Medium)',
    title_bn: 'দ্বিতীয় পর্যায়ক্রমিক মূল্যায়ন সূচি (পঞ্চম থেকে দশম শ্রেণি)',
    body_en:
      'Detailed subject-wise timetable and seating plan for the Second Summative Evaluation (Classes V–X) under WBBSE guidelines. Students must report 20 minutes prior to commencement in complete school uniform with school diary.',
    body_bn:
      'পশ্চিমবঙ্গ মধ্যশিক্ষা পর্ষদের (WBBSE) নির্দেশিকা অনুযায়ী পঞ্চম থেকে দশম শ্রেণির দ্বিতীয় পর্যায়ক্রমিক মূল্যায়নের সময়সূচি ও আসন বিন্যাস প্রকাশিত হয়েছে।',
    category: 'exam',
    target_class_ids: ['c-5-bn', 'c-5-en', 'c-6-bn', 'c-7-bn', 'c-8-bn', 'c-9-bn', 'c-10-bn', 'c-10-en'],
    attachment_path: null,
    attachment_size_bytes: null,
    is_pinned: false,
    published_at: '2026-07-02T05:30:00.000Z',
    expires_at: null,
    created_by: null,
    updated_at: '2026-07-02T05:30:00.000Z',
  },
  {
    id: 'seed-notice-puja-holiday',
    reference_no: 'JV/HOL/ACADEMIC-CAL',
    title_en: 'School Holiday Notification & Annual Academic Calendar Observance',
    title_bn: 'বিদ্যালয়ের ছুটির বিজ্ঞপ্তি ও বাৎসরিক শিক্ষাপঞ্জি অনুসরণ',
    body_en:
      'Notification regarding scheduled gazetted holidays and seasonal vacation closures as per the West Bengal Board of Secondary Education and WBCHSE academic calendar. Office remains open on notified administrative working days.',
    body_bn:
      'পর্ষদ ও সংসদের শিক্ষাপঞ্জি অনুযায়ী বিদ্যালয়ের নির্ধারিত ছুটি সংক্রান্ত বিজ্ঞপ্তি।',
    category: 'holiday',
    target_class_ids: null,
    attachment_path: null,
    attachment_size_bytes: null,
    is_pinned: false,
    published_at: '2026-06-20T05:30:00.000Z',
    expires_at: null,
    created_by: null,
    updated_at: '2026-06-20T05:30:00.000Z',
  },
];

export const SEED_EVENTS: EventItem[] = [
  {
    id: 'seed-event-1',
    slug: 'education-eminence-2023',
    title_en: 'Education Eminence 2023 — Best Public School for Academic Excellence',
    title_bn: 'এডুকেশন এমিনেন্স ২০২৩ — শিক্ষাগত উৎকর্ষে সেরা সরকারি বিদ্যালয় সম্মাননা',
    summary_en:
      'Honoured by News 18 Bangla for consistent Madhyamik & Higher Secondary state merit ranks.',
    summary_bn:
      'মাধ্যমিক ও উচ্চমাধ্যমিকে ধারাবাহিক রাজ্য মেধা তালিকার জন্য নিউজ ১৮ বাংলার বিশেষ সম্মাননা।',
    description_en:
      'Jadavpur Vidyapith received the Education Eminence 2023 honour presented by News 18 Bangla on 30 May 2023, recognizing the institution as one of West Bengal’s premier government-sponsored public schools for sustained academic rigour across both Bengali and English media.',
    description_bn:
      '৩০ মে ২০২৩ তারিখে নিউজ ১৮ বাংলা আয়োজিত এডুকেশন এমিনেন্স ২০২৩ অনুষ্ঠানে যাদবপুর বিদ্যাপীঠকে শিক্ষাগত উৎকর্ষের জন্য সেরা সরকারি পোষিত বিদ্যালয় হিসেবে সম্মানিত করা হয়।',
    category: 'media',
    audience: 'all',
    starts_at: '2023-05-30T11:00:00.000Z',
    ends_at: null,
    location: 'Kolkata • Broadcast on News 18 Bangla',
    cover_image_path: null,
    is_featured: true,
    created_by: null,
    created_at: '2023-05-30T11:00:00.000Z',
    placeholder_id: 'EVENT_EDUCATION_EMINENCE_2023',
    source_label: 'News 18 বাংলা',
    external_link: SCHOOL_IDENTITY.youtubeChannelUrl,
  },
  {
    id: 'seed-event-2',
    slug: 'education-eminence-2022',
    title_en: 'Education Eminence 2022 Feature — Heritage of Public Education',
    title_bn: 'এডুকেশন এমিনেন্স ২০২২ বিশেষ প্রতিবেদন — সরকারি শিক্ষার ঐতিহ্য',
    summary_en:
      'Special television spotlight on faculty mentorship, laboratories, and co-ed campus culture.',
    summary_bn:
      'শিক্ষক-শিক্ষিকাদের নিষ্ঠা, গবেষণাগার ও সহ-শিক্ষামূলক পরিবেশ নিয়ে বিশেষ প্রতিবেদন।',
    description_en:
      'Featured on News 18 Bangla on 20 May 2022, showcasing how Jadavpur Vidyapith bridges accessible government-sponsored education with state-topping academic outcomes since its founding in 1957.',
    description_bn:
      '২০ মে ২০২২ তারিখে নিউজ ১৮ বাংলায় সম্প্রচারিত বিশেষ প্রতিবেদনে ১৯৫৭ সাল থেকে যাদবপুর বিদ্যাপীঠের ঐতিহ্য ও শিক্ষাগত মান তুলে ধরা হয়।',
    category: 'media',
    audience: 'all',
    starts_at: '2022-05-20T11:00:00.000Z',
    ends_at: null,
    location: 'Jadavpur Campus • News 18 Bangla',
    cover_image_path: null,
    is_featured: true,
    created_by: null,
    created_at: '2022-05-20T11:00:00.000Z',
    placeholder_id: 'EVENT_EDUCATION_EMINENCE_2022',
    source_label: 'News 18 বাংলা',
    external_link: SCHOOL_IDENTITY.youtubeChannelUrl,
  },
  {
    id: 'seed-event-3',
    slug: 'dr-radhakrishnan-smaran-akashvani',
    title_en: 'Dr. Sarvepalli Radhakrishnan Smaran — Akashvani Kolkata Gitanjali',
    title_bn: 'ড. সর্বপল্লি রাধাকৃষ্ণন স্মরণ (আকাশবাণী কলকাতা গীতাঞ্জলি)',
    summary_en:
      'Teachers’ Day cultural & literary tribute broadcast with student choral participation.',
    summary_bn:
      'শিক্ষক দিবস উপলক্ষে আকাশবাণী কলকাতা গীতাঞ্জলিতে পরিবেশিত বিশেষ শ্রদ্ধাঞ্জলি অনুষ্ঠান।',
    description_en:
      'Broadcast on 5 September 2022 over Akashvani Kolkata Gitanjali, Jadavpur Vidyapith students and teachers presented recitations, songs, and reflections honouring Dr. Sarvepalli Radhakrishnan and the enduring Guru–Shishya tradition.',
    description_bn:
      '৫ সেপ্টেম্বর ২০২২ তারিখে আকাশবাণী কলকাতা গীতাঞ্জলি চ্যানেলে যাদবপুর বিদ্যাপীঠের ছাত্রছাত্রী ও শিক্ষকদের অংশগ্রহণে ড. সর্বপল্লি রাধাকৃষ্ণন স্মরণ অনুষ্ঠান সম্প্রচারিত হয়।',
    category: 'cultural',
    audience: 'all',
    starts_at: '2022-09-05T07:30:00.000Z',
    ends_at: null,
    location: 'Akashvani Kolkata Gitanjali & Main Hall',
    cover_image_path: null,
    is_featured: true,
    created_by: null,
    created_at: '2022-09-05T07:30:00.000Z',
    placeholder_id: 'EVENT_RADHAKRISHNAN_AKASHVANI',
    source_label: 'Akashvani Kolkata',
  },
  {
    id: 'seed-event-4',
    slug: 'annual-science-cultural-exhibition',
    title_en: 'Annual Science & Cultural Exhibition [Verify Date]',
    title_bn: 'বার্ষিক বিজ্ঞান ও সাংস্কৃতিক প্রদর্শনী [তারিখ যাচাইযোগ্য]',
    summary_en:
      'Student-built working STEM models, robotics, literary wall magazines, and fine arts.',
    summary_bn:
      'শিক্ষার্থীদের তৈরি বিজ্ঞানের মডেল, দেয়াল পত্রিকা ও চারুকলা প্রদর্শনী।',
    description_en:
      'Annual campus-wide exhibition where Secondary and Higher Secondary students demonstrate experimental physics, environmental sustainability projects, mathematical puzzles, and Bengali/English literary exhibits. Placeholder event pending final office date confirmation.',
    description_bn:
      'মাধ্যমিক ও উচ্চমাধ্যমিক স্তরের শিক্ষার্থীদের বিজ্ঞান মডেল, পরিবেশ সচেতনতা প্রকল্প এবং সাহিত্য প্রদর্শনী। চূড়ান্ত তারিখ বিদ্যালয় অফিস থেকে নিশ্চিত করা হবে।',
    category: 'academic',
    audience: 'all',
    starts_at: '2026-12-18T05:00:00.000Z',
    ends_at: '2026-12-19T10:30:00.000Z',
    location: 'Main Academic Block & Science Wing',
    cover_image_path: null,
    is_featured: true,
    created_by: null,
    created_at: '2026-11-01T05:00:00.000Z',
    placeholder_id: 'EVENT_SCIENCE_CULTURAL_EXPO',
    needs_verification: true,
  },
  {
    id: 'seed-event-5',
    slug: 'annual-sports-meet',
    title_en: 'Annual Inter-House Athletic & Sports Meet [Verify Date]',
    title_bn: 'বার্ষিক আন্তঃহাউস ক্রীড়া ও অ্যাথলেটিক্স প্রতিযোগিতা [তারিখ যাচাইযোগ্য]',
    summary_en:
      'Track and field events, march-past parade, and inter-house championship.',
    summary_bn:
      'কুচকাওয়াজ, দৌড় ও বিভিন্ন ক্রীড়া প্রতিযোগিতা নিয়ে বার্ষিক ক্রীড়া উৎসব।',
    description_en:
      'A spirited day of track races, relays, high jump, shot put, and disciplined house march-past on the school playground encouraging teamwork and sportsmanship across Classes V to XII. Placeholder event pending annual sports committee date confirmation.',
    description_bn:
      'পঞ্চম থেকে দ্বাদশ শ্রেণির শিক্ষার্থীদের নিয়ে বিদ্যালয়ের মাঠে কুচকাওয়াজ ও আন্তঃহাউস ক্রীড়া প্রতিযোগিতা। চূড়ান্ত তারিখ ক্রীড়া কমিটি কর্তৃক নিশ্চিত হবে।',
    category: 'sports',
    audience: 'all',
    starts_at: '2027-01-22T04:00:00.000Z',
    ends_at: '2027-01-22T11:00:00.000Z',
    location: 'Jadavpur Vidyapith Playground',
    cover_image_path: null,
    is_featured: true,
    created_by: null,
    created_at: '2026-11-01T05:00:00.000Z',
    placeholder_id: 'EVENT_ANNUAL_SPORTS_MEET',
    needs_verification: true,
  },
];

export const SEED_TOPPERS: Topper[] = [
  {
    id: 'topper-srija',
    student_name: 'Srija Upadhyay',
    exam_type: 'hs',
    exam_year: 2023,
    state_rank: 7,
    percentage: null,
    message:
      'JV is not only a school but has played the role of a great support throughout my journey.',
    photo_path: null,
    placeholder_id: 'TOPPER_SRIJA_UPADHYAY',
    secondary_achievement: 'Class XII (Higher Secondary) • WBCHSE Merit List',
  },
  {
    id: 'topper-soudeep',
    student_name: 'Soudeep Bhadra',
    exam_type: 'hs',
    exam_year: 2019,
    state_rank: 16,
    percentage: null,
    message:
      'The days were eventful and full of enjoyment that inspired me in my study and gathering personality.',
    photo_path: null,
    placeholder_id: 'TOPPER_SOUDEEP_BHADRA',
    secondary_achievement: '17th in West Bengal (Madhyamik 2017) & 16th in West Bengal (HS 2019)',
  },
  {
    id: 'topper-suchismita',
    student_name: 'Suchismita Karmakar',
    exam_type: 'madhyamik',
    exam_year: 2018,
    state_rank: 17,
    percentage: 95.7,
    message:
      '1st in School in Madhyamik 2018 with 95.7% aggregate, later graduating in the HS 2020 batch.',
    photo_path: null,
    placeholder_id: 'TOPPER_SUCHISMITA_KARMAKAR',
    secondary_achievement: '95.7% • 1st in School (Madhyamik 2018) & HS 2020 Batch',
  },
];

export const SEED_FACULTY: FacultyMember[] = [
  {
    id: 'fac-hm',
    full_name: 'Office of the Headmaster [Verify Name]',
    designation: 'Headmaster',
    department: 'Institutional Leadership',
    medium: 'both',
    qualification: 'M.Sc., B.Ed. [Verify Qualifications]',
    photo_path: null,
    sort_order: 1,
    is_active: true,
    placeholder_id: 'FACULTY_HEADMASTER',
  },
  {
    id: 'fac-sci',
    full_name: 'Department of Physical & Life Sciences',
    designation: 'Assistant Teachers & H.S. Faculty',
    department: 'Physics, Chemistry, Mathematics & Biology',
    medium: 'both',
    qualification: 'WBSSC / WBCHSE Appointed Faculty',
    photo_path: null,
    sort_order: 2,
    is_active: true,
    placeholder_id: 'FACULTY_SCIENCE_DEPT',
  },
  {
    id: 'fac-hum',
    full_name: 'Department of Languages & Humanities',
    designation: 'Assistant Teachers & H.S. Faculty',
    department: 'Bengali, English, History, Geography & Pol. Sc.',
    medium: 'both',
    qualification: 'WBSSC / WBCHSE Appointed Faculty',
    photo_path: null,
    sort_order: 3,
    is_active: true,
    placeholder_id: 'FACULTY_HUMANITIES_DEPT',
  },
  {
    id: 'fac-com',
    full_name: 'Department of Commerce & ICT',
    designation: 'Assistant Teachers & H.S. Faculty',
    department: 'Accountancy, Business Studies & Computer Appl.',
    medium: 'both',
    qualification: 'WBSSC / WBCHSE Appointed Faculty',
    photo_path: null,
    sort_order: 4,
    is_active: true,
    placeholder_id: 'FACULTY_COMMERCE_DEPT',
  },
];

export const SEED_TENDERS: Tender[] = [
  {
    id: 'tender-lab-2026',
    reference_no: 'JV/NIQ/2026-27/SCI-01 [Sample]',
    title_en:
      'Notice Inviting Quotation for Laboratory Apparatus & Reagent Replenishment (Physics & Chemistry)',
    title_bn:
      'পদার্থবিদ্যা ও রসায়ন পরীক্ষাগারের যন্ত্রপাতি ও উপকরণ সরবরাহের দরপত্র বিজ্ঞপ্তি [নমুনা]',
    submission_deadline: '2026-12-28T09:30:00.000Z',
    attachment_path: '',
    status: 'open',
    created_by: null,
    created_at: '2026-11-20T05:30:00.000Z',
  },
  {
    id: 'tender-library-2026',
    reference_no: 'JV/NIQ/2026-27/LIB-02 [Sample]',
    title_en:
      'Procurement of Bilingual Reference Books & WBCHSE Curriculum Volumes for Central Library',
    title_bn:
      'কেন্দ্রীয় গ্রন্থাগারের জন্য বাংলা ও ইংরেজি মাধ্যম পাঠ্য ও সহায়ক পুস্তক ক্রয়ের দরপত্র [নমুনা]',
    submission_deadline: '2026-10-15T09:30:00.000Z',
    attachment_path: '',
    status: 'closed',
    created_by: null,
    created_at: '2026-09-25T05:30:00.000Z',
  },
];

export const SEED_CALENDAR_ITEMS = [
  {
    id: 'cal-1',
    date: '2026-05-09',
    titleEn: 'Rabindra Jayanti Cultural Observance',
    titleBn: 'রবীন্দ্র জয়ন্তী উদযাপন',
    category: 'cultural',
    medium: 'Both',
  },
  {
    id: 'cal-2',
    date: '2026-08-15',
    titleEn: 'Independence Day Flag Hoisting & Parade',
    titleBn: 'স্বাধীনতা দিবস পতাকা উত্তোলন ও কুচকাওয়াজ',
    category: 'ceremony',
    medium: 'Both',
  },
  {
    id: 'cal-3',
    date: '2026-09-05',
    titleEn: 'Teachers’ Day — Dr. S. Radhakrishnan Smaran',
    titleBn: 'শিক্ষক দিবস — ড. সর্বপল্লি রাধাকৃষ্ণন স্মরণ',
    category: 'cultural',
    medium: 'Both',
  },
  {
    id: 'cal-4',
    date: '2026-12-18',
    titleEn: 'Annual Science & Cultural Exhibition [Verify Date]',
    titleBn: 'বার্ষিক বিজ্ঞান ও সাংস্কৃতিক প্রদর্শনী',
    category: 'academic',
    medium: 'Both',
  },
  {
    id: 'cal-5',
    date: '2027-01-23',
    titleEn: 'Netaji Subhas Chandra Bose Jayanti',
    titleBn: 'নেতাজি সুভাষচন্দ্র বসু জন্মজয়ন্তী',
    category: 'ceremony',
    medium: 'Both',
  },
] as const;

export const UI_COPY = {
  en: {
    navTour: 'TOUR',
    navAcademics: 'ACADEMICS',
    navAdmissions: 'ADMISSIONS',
    navCampusLife: 'CAMPUS LIFE',
    navPortal: 'PORTAL',
    loginBtn: 'LOGIN',
    heroEyebrowTop: 'ESTD. 1957 • JADAVPUR, KOLKATA',
    heroEyebrowSub:
      'GOVT.-SPONSORED CO-ED HIGHER SECONDARY • BENGALI & ENGLISH MEDIUM',
    heroHeadline: 'LEGACY OF EXCELLENCE.',
    heroSubheadline:
      'Nurturing inquisitive minds from Class V to XII with state-leading Madhyamik & Higher Secondary distinction in the heart of Jadavpur.',
    ctaTour: 'Take a Tour',
    ctaPortal: 'Official Portal',
    eventsLabel: 'EVENTS',
    allEvents: 'All Events',
    impactItems: [
      'Estd. 1957 • Heritage Campus',
      'State Board Merit Rankers',
      'Bengali & English Medium',
      'Co-Ed H.S. (Sci • Arts • Com)',
    ],
    tourEyebrow: 'PORTION 1 • CAMPUS TOUR',
    tourInfraTitle: 'Designed for Discovery & Discipline',
    tourToppersTitle: 'Scholars Who Made Bengal Proud',
    tourFacultyTitle: 'Guided by Dedicated Educators',
    tourLifeTitle: 'Culture, Media & Everyday Campus Spirit',
    portalCalloutTitle: 'The Official Institutional Portal',
    portalCalloutSubtitle:
      'Access live bilingual circulars, BSP Transfer Certificate updates, government tenders, academic calendars, and role-based portals for Administration, Headmaster, Faculty, and Students.',
  },
  bn: {
    navTour: 'ভ্রমণ',
    navAcademics: 'শিক্ষা',
    navAdmissions: 'ভর্তি',
    navCampusLife: 'প্রাঙ্গণ',
    navPortal: 'পোর্টাল',
    loginBtn: 'লগইন',
    heroEyebrowTop: 'স্থাপিত ১৯৫৭ • যাদবপুর, কলকাতা',
    heroEyebrowSub:
      'সরকারি পোষিত সহ-শিক্ষা উচ্চমাধ্যমিক বিদ্যালয় • বাংলা ও ইংরেজি মাধ্যম',
    heroHeadline: 'উৎকর্ষের ঐতিহ্য।',
    heroSubheadline:
      'পঞ্চম থেকে দ্বাদশ শ্রেণি পর্যন্ত বাংলা ও ইংরেজি মাধ্যমে মাধ্যমিক ও উচ্চমাধ্যমিক রাজ্য মেধা তালিকায় উজ্জ্বল উপস্থিতি।',
    ctaTour: 'ক্যাম্পাস ভ্রমণ',
    ctaPortal: 'অফিশিয়াল পোর্টাল',
    eventsLabel: 'অনুষ্ঠান',
    allEvents: 'সকল অনুষ্ঠান',
    impactItems: [
      'স্থাপিত ১৯৫৭ • ঐতিহ্যবাহী প্রাঙ্গণ',
      'রাজ্য মেধা তালিকায় কৃতী শিক্ষার্থী',
      'বাংলা ও ইংরেজি মাধ্যম',
      'উচ্চমাধ্যমিক (বিজ্ঞান • কলা • বাণিজ্য)',
    ],
    tourEyebrow: 'প্রথম অংশ • ক্যাম্পাস ভ্রমণ',
    tourInfraTitle: 'অনুসন্ধান ও শৃঙ্খলার উপযোগী পরিকাঠামো',
    tourToppersTitle: 'রাজ্য মেধা তালিকায় আমাদের কৃতী মুখ',
    tourFacultyTitle: 'নিবেদিতপ্রাণ শিক্ষক-শিক্ষিকাবৃন্দের তত্ত্বাবধান',
    tourLifeTitle: 'সংস্কৃতি, গণমাধ্যম ও প্রাঙ্গণের প্রাণবন্ত পরিবেশ',
    portalCalloutTitle: 'অফিশিয়াল প্রাতিষ্ঠানিক পোর্টাল',
    portalCalloutSubtitle:
      'দ্বিভাষিক বিজ্ঞপ্তি, BSP ট্রান্সফার সার্টিফিকেট আপডেট, সরকারি দরপত্র, শিক্ষাপঞ্জি এবং অ্যাডমিন, প্রধান শিক্ষক, শিক্ষক ও শিক্ষার্থী পোর্টালে প্রবেশ করুন।',
  },
} as const;
