export interface PhotoPlaceholderEntry {
  id: string;
  slotLabel: string;
  recommendedAspect: string;
  recommendedSize: string;
  caption: string;
  captionBn: string;
  /**
   * Drop a real image into `/public/images/...` and set `src: '/images/...'`.
   * <SchoolImagePlaceholder /> will automatically switch from the architectural
   * placeholder card to `next/image`.
   */
  src: string | null;
  objectPosition?: string;
}

export interface HeroSlideshowSlide {
  src: string;
  altEn: string;
  altBn: string;
}

export const HERO_SLIDESHOW_IMAGES: HeroSlideshowSlide[] = [
  {
    src: '/images/home-hero-banner-1.jpg',
    altEn: 'Students standing in front of Jadavpur Vidyapith heritage main building',
    altBn: 'যাদবপুর বিদ্যাপীঠের ঐতিহ্যবাহী মূল ভবনের সামনে শিক্ষার্থীরা',
  },
  {
    src: '/images/home-hero-banner-2.jpg',
    altEn: 'Jadavpur Vidyapith cultural procession and Independence Day celebration',
    altBn: 'যাদবপুর বিদ্যাপীঠের স্বাধীনতা দিবস ও সাংস্কৃতিক শোভাযাত্রা',
  },
  {
    src: '/images/home-hero-banner-3.jpg',
    altEn: 'Jadavpur Vidyapith main campus gate and academic facade',
    altBn: 'যাদবপুর বিদ্যাপীঠের প্রধান প্রবেশদ্বার ও শিক্ষাভবন',
  },
  {
    src: '/images/home-hero-banner-4.jpg',
    altEn: 'News 18 Bangla Education Eminence honouring Jadavpur Vidyapith',
    altBn: 'নিউজ ১৮ বাংলা এডুকেশন এমিনেন্স সম্মাননা মঞ্চে যাদবপুর বিদ্যাপীঠ',
  },
  {
    src: '/images/home-hero-banner-5.jpg',
    altEn: 'Jadavpur Vidyapith students and teachers participating in Tiranga rally',
    altBn: 'জাতীয় পতাকা নিয়ে যাদবপুর বিদ্যাপীঠের পদযাত্রা',
  },
  {
    src: '/images/home-hero-banner-6.jpg',
    altEn: 'Inter-school recitation competition inside Jadavpur Vidyapith auditorium',
    altBn: 'যাদবপুর বিদ্যাপীঠের সভাগৃহে আন্তঃবিদ্যালয় আবৃত্তি প্রতিযোগিতা',
  },
  {
    src: '/images/home-hero-banner-7.jpg',
    altEn: 'Vibrant hand-painted heritage classroom inside Jadavpur Vidyapith',
    altBn: 'যাদবপুর বিদ্যাপীঠের শিল্পসজ্জিত শ্রেণিকক্ষ',
  },
];

export const PHOTO_PLACEHOLDERS = {
  HERO_MAIN_CAMPUS: {
    id: 'HERO_MAIN_CAMPUS',
    slotLabel: 'HERO_MAIN_CAMPUS',
    recommendedAspect: '16:9',
    recommendedSize: '1920x1080',
    caption: 'Main Heritage Campus Building & Courtyard, Jadavpur',
    captionBn: 'যাদবপুর বিদ্যাপীঠ মূল প্রাঙ্গণ ও ঐতিহ্যবাহী ভবন',
    src: '/images/home-hero-banner-1.jpg',
  },
  SCHOOL_CREST_EMBLEM: {
    id: 'SCHOOL_CREST_EMBLEM',
    slotLabel: 'SCHOOL_CREST_EMBLEM',
    recommendedAspect: '1:1',
    recommendedSize: '512x512',
    caption: 'Official Jadavpur Vidyapith School Crest',
    captionBn: 'যাদবপুর বিদ্যাপীঠের প্রাতিষ্ঠানিক প্রতীক',
    src: '/images/Jadavpur_Vidyapith_Logo.jpg',
  },
  EVENT_EDUCATION_EMINENCE_2023: {
    id: 'EVENT_EDUCATION_EMINENCE_2023',
    slotLabel: 'EVENT_EDUCATION_EMINENCE_2023',
    recommendedAspect: '16:10',
    recommendedSize: '1200x750',
    caption: 'News 18 Bangla Education Eminence 2023 Award Ceremony',
    captionBn: 'নিউজ ১৮ বাংলা এডুকেশন এমিনেন্স ২০২৩ সম্মাননা অনুষ্ঠান',
    src: null,
  },
  EVENT_EDUCATION_EMINENCE_2022: {
    id: 'EVENT_EDUCATION_EMINENCE_2022',
    slotLabel: 'EVENT_EDUCATION_EMINENCE_2022',
    recommendedAspect: '16:10',
    recommendedSize: '1200x750',
    caption: 'News 18 Bangla Education Eminence 2022 Feature',
    captionBn: 'নিউজ ১৮ বাংলা এডুকেশন এমিনেন্স ২০২২ বিশেষ সম্প্রচার',
    src: '/images/home-hero-banner-4.jpg',
    objectPosition: 'center 25%',
  },
  EVENT_RADHAKRISHNAN_AKASHVANI: {
    id: 'EVENT_RADHAKRISHNAN_AKASHVANI',
    slotLabel: 'EVENT_RADHAKRISHNAN_AKASHVANI',
    recommendedAspect: '16:10',
    recommendedSize: '1200x750',
    caption: 'Teachers Day Tribute — Akashvani Kolkata Gitanjali Broadcast',
    captionBn: 'ড. সর্বপল্লি রাধাকৃষ্ণন স্মরণ — আকাশবাণী কলকাতা গীতাঞ্জলি',
    src: null,
  },
  EVENT_SCIENCE_CULTURAL_EXPO: {
    id: 'EVENT_SCIENCE_CULTURAL_EXPO',
    slotLabel: 'EVENT_SCIENCE_CULTURAL_EXPO',
    recommendedAspect: '16:10',
    recommendedSize: '1200x750',
    caption: 'Annual Science Model Exhibition & Cultural Showcase',
    captionBn: 'বার্ষিক বিজ্ঞান প্রদর্শনী ও সাংস্কৃতিক অনুষ্ঠান',
    src: null,
  },
  EVENT_ANNUAL_SPORTS_MEET: {
    id: 'EVENT_ANNUAL_SPORTS_MEET',
    slotLabel: 'EVENT_ANNUAL_SPORTS_MEET',
    recommendedAspect: '16:10',
    recommendedSize: '1200x750',
    caption: 'Annual Inter-House Athletic & Sports Meet on School Ground',
    captionBn: 'বার্ষিক আন্তঃহাউস ক্রীড়া প্রতিযোগিতা',
    src: null,
  },
  INFRA_MAIN_BUILDING: {
    id: 'INFRA_MAIN_BUILDING',
    slotLabel: 'INFRA_MAIN_BUILDING',
    recommendedAspect: '16:10',
    recommendedSize: '1600x1000',
    caption: 'Historic Academic Block & Prayer Assembly Courtyard',
    captionBn: 'মূল শিক্ষাভবন ও প্রাতঃকালীন প্রার্থনা প্রাঙ্গণ',
    src: '/images/INFRA_MAIN_BUILDING.jpg',
    objectPosition: 'center center',
  },
  INFRA_SCIENCE_LABS: {
    id: 'INFRA_SCIENCE_LABS',
    slotLabel: 'INFRA_SCIENCE_LABS',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Higher Secondary Physics, Chemistry & Biology Laboratories',
    captionBn: 'উচ্চমাধ্যমিক পদার্থবিদ্যা, রসায়ন ও জীববিদ্যা পরীক্ষাগার',
    src: null,
  },
  INFRA_LIBRARY: {
    id: 'INFRA_LIBRARY',
    slotLabel: 'INFRA_LIBRARY',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Central School Library & Quiet Reading Room',
    captionBn: 'কেন্দ্রীয় গ্রন্থাগার ও পাঠকক্ষ',
    src: null,
  },
  INFRA_COMPUTER_LAB: {
    id: 'INFRA_COMPUTER_LAB',
    slotLabel: 'INFRA_COMPUTER_LAB',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'ICT & Computer Application Laboratory',
    captionBn: 'তথ্যপ্রযুক্তি ও কম্পিউটার ল্যাবরেটরি',
    src: null,
  },
  INFRA_PLAYGROUND: {
    id: 'INFRA_PLAYGROUND',
    slotLabel: 'INFRA_PLAYGROUND',
    recommendedAspect: '16:9',
    recommendedSize: '1600x900',
    caption: 'Campus Playground & Athletics Track',
    captionBn: 'বিদ্যালয়ের খেলার মাঠ ও অ্যাথলেটিক্স প্রাঙ্গণ',
    src: '/images/INFRA_PLAYGROUND.jpg',
    objectPosition: 'center center',
  },
  TOPPER_SWAPNONIL_NATH: {
    id: 'TOPPER_SWAPNONIL_NATH',
    slotLabel: 'TOPPER_SWAPNONIL_NATH',
    recommendedAspect: '3:4',
    recommendedSize: '1500x2000',
    caption: 'Swapnonil Nath — HS 2026 (16th in WB), WBJEE Rank 216, IIT Kharagpur',
    captionBn: 'স্বপ্ননীল নাথ — উচ্চমাধ্যমিক ২০২৬ (১৬তম), WBJEE র‍্যাঙ্ক ২১৬, আইআইটি খড়গপুর',
    src: '/images/toppers-alumni/SwapnonilNath.jpg',
    objectPosition: 'center center',
  },
  TOPPER_SRIJA_UPADHYAY: {
    id: 'TOPPER_SRIJA_UPADHYAY',
    slotLabel: 'TOPPER_SRIJA_UPADHYAY',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Srija Upadhyay — 7th in West Bengal (HS 2023)',
    captionBn: 'শ্রীজা উপাধ্যায় — পশ্চিমবঙ্গে ৭ম স্থান (উচ্চমাধ্যমিক ২০২৩)',
    src: '/images/toppers-alumni/SrijaUpadhyay.jpg',
    objectPosition: 'center top',
  },
  TOPPER_ANKIT_BHATTACHARJEE: {
    id: 'TOPPER_ANKIT_BHATTACHARJEE',
    slotLabel: 'TOPPER_ANKIT_BHATTACHARJEE',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Ankit Bhattacharjee — 10th in West Bengal (HS 2023)',
    captionBn: 'অঙ্কিত ভট্টাচার্য — পশ্চিমবঙ্গে ১০ম স্থান (উচ্চমাধ্যমিক ২০২৩)',
    src: '/images/toppers-alumni/AnkitBhattacharjee.jpg',
    objectPosition: 'center top',
  },
  TOPPER_INDRASABARNA_HARI: {
    id: 'TOPPER_INDRASABARNA_HARI',
    slotLabel: 'TOPPER_INDRASABARNA_HARI',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Indrasabarna Hari — 15th in West Bengal (HS 2023, 96.4%)',
    captionBn: 'ইন্দ্রসুবর্ণা হরি — পশ্চিমবঙ্গে ১৫তম স্থান (উচ্চমাধ্যমিক ২০২৩, ৯৬.৪%)',
    src: '/images/toppers-alumni/IndrasabarnaHari.jpg',
    objectPosition: 'center top',
  },
  TOPPER_SAPTASWA_SENGUPTA: {
    id: 'TOPPER_SAPTASWA_SENGUPTA',
    slotLabel: 'TOPPER_SAPTASWA_SENGUPTA',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Saptaswa Sengupta — 16th in West Bengal (HS 2023)',
    captionBn: 'সপ্তর্ষি/সপ্তস্ব সেনগুপ্ত — পশ্চিমবঙ্গে ১৬তম স্থান (উচ্চমাধ্যমিক ২০২৩)',
    src: '/images/toppers-alumni/SaptaswaSengupta.jpg',
    objectPosition: 'center top',
  },
  TOPPER_ISHA_ROY: {
    id: 'TOPPER_ISHA_ROY',
    slotLabel: 'TOPPER_ISHA_ROY',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Isha Roy — 12th in West Bengal & 1st in Kolkata (Madhyamik 2020)',
    captionBn: 'ঈশা রায় — পশ্চিমবঙ্গে ১২তম ও কলকাতায় প্রথম (মাধ্যমিক ২০২০)',
    src: '/images/toppers-alumni/Isha.jpg',
    objectPosition: 'center top',
  },
  TOPPER_SOUDEEP_BHADRA: {
    id: 'TOPPER_SOUDEEP_BHADRA',
    slotLabel: 'TOPPER_SOUDEEP_BHADRA',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Soudeep Bhadra — WB Merit Ranker (Madhyamik 2017 & HS 2019)',
    captionBn: 'সৌদীপ ভদ্র — মাধ্যমিক ২০১৭ ও উচ্চমাধ্যমিক ২০১৯ মেধা তালিকা',
    src: '/images/toppers-alumni/Soudeep.jpg',
    objectPosition: 'center top',
  },
  TOPPER_SOHAM_DAS: {
    id: 'TOPPER_SOHAM_DAS',
    slotLabel: 'TOPPER_SOHAM_DAS',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Soham Das — 9th in West Bengal (Madhyamik 2019)',
    captionBn: 'সোহম দাস — পশ্চিমবঙ্গে ৯ম স্থান (মাধ্যমিক ২০১৯)',
    src: '/images/toppers-alumni/Soham.jpg',
    objectPosition: 'center top',
  },
  TOPPER_SUCHISMITA_KARMAKAR: {
    id: 'TOPPER_SUCHISMITA_KARMAKAR',
    slotLabel: 'TOPPER_SUCHISMITA_KARMAKAR',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Suchismita Karmakar — 17th in West Bengal (Madhyamik 2018, 95.7%)',
    captionBn: 'সুচিস্মিতা কর্মকার — মাধ্যমিক ২০১৮ (৯৫.৭%, পশ্চিমবঙ্গে ১৭তম)',
    src: '/images/toppers-alumni/Suchismita.jpg',
    objectPosition: 'center top',
  },
  TOPPER_SOUMYAJIT_BASAK: {
    id: 'TOPPER_SOUMYAJIT_BASAK',
    slotLabel: 'TOPPER_SOUMYAJIT_BASAK',
    recommendedAspect: '3:4',
    recommendedSize: '750x1000',
    caption: 'Soumyajit Basak — 9th in West Bengal (Madhyamik 2017)',
    captionBn: 'সৌম্যজিৎ বসাক — পশ্চিমবঙ্গে ৯ম স্থান (মাধ্যমিক ২০১৭)',
    src: '/images/toppers-alumni/Soumyajit.jpg',
    objectPosition: 'center top',
  },
  FACULTY_HEADMASTER: {
    id: 'FACULTY_HEADMASTER',
    slotLabel: 'FACULTY_HEADMASTER',
    recommendedAspect: '4:5',
    recommendedSize: '800x1000',
    caption: 'Sri Partha Pratim Baidya — Headmaster, Jadavpur Vidyapith',
    captionBn: 'শ্রী পার্থ প্রতিম বৈদ্য — প্রধান শিক্ষক, যাদবপুর বিদ্যাপীঠ',
    src: '/images/FACULTY_HEADMASTER.jpg',
    objectPosition: 'center 18%',
  },
  FACULTY_SCIENCE_DEPT: {
    id: 'FACULTY_SCIENCE_DEPT',
    slotLabel: 'FACULTY_SCIENCE_DEPT',
    recommendedAspect: '4:5',
    recommendedSize: '800x1000',
    caption: 'Senior Faculty — Science Stream (Physics, Chemistry, Mathematics, Bio)',
    captionBn: 'বিজ্ঞান বিভাগের শিক্ষক-শিক্ষিকা বৃন্দ',
    src: '/images/faculty/IpsitaKundu.jpg',
    objectPosition: 'center top',
  },
  FACULTY_HUMANITIES_DEPT: {
    id: 'FACULTY_HUMANITIES_DEPT',
    slotLabel: 'FACULTY_HUMANITIES_DEPT',
    recommendedAspect: '4:5',
    recommendedSize: '800x1000',
    caption: 'Senior Faculty — Humanities, Languages & Social Sciences',
    captionBn: 'কলা ও ভাষা বিভাগের শিক্ষক-শিক্ষিকা বৃন্দ',
    src: '/images/faculty/AbantikaAdhikary.jpg',
    objectPosition: 'center top',
  },
  FACULTY_COMMERCE_DEPT: {
    id: 'FACULTY_COMMERCE_DEPT',
    slotLabel: 'FACULTY_COMMERCE_DEPT',
    recommendedAspect: '4:5',
    recommendedSize: '800x1000',
    caption: 'Senior Faculty — Economics, Commerce & Computer Science',
    captionBn: 'অর্থনীতি, বাণিজ্য ও কম্পিউটার বিভাগের শিক্ষক-শিক্ষিকা বৃন্দ',
    src: '/images/faculty/RimitaBasu.jpg',
    objectPosition: 'center top',
  },
  GALLERY_MORNING_ASSEMBLY: {
    id: 'GALLERY_MORNING_ASSEMBLY',
    slotLabel: 'GALLERY_MORNING_ASSEMBLY',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Morning Assembly & School Anthem',
    captionBn: 'প্রাতঃকালীন প্রার্থনা ও বিদ্যালয় সংগীত',
    src: null,
  },
  GALLERY_RABINDRA_JAYANTI: {
    id: 'GALLERY_RABINDRA_JAYANTI',
    slotLabel: 'GALLERY_RABINDRA_JAYANTI',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Rabindra Jayanti & Cultural Stage Performances',
    captionBn: 'রবীন্দ্র জয়ন্তী ও সাংস্কৃতিক অনুষ্ঠান',
    src: null,
  },
  GALLERY_NCC_SCOUTS: {
    id: 'GALLERY_NCC_SCOUTS',
    slotLabel: 'GALLERY_NCC_SCOUTS',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Independence Day Parade & Co-Curricular Squads',
    captionBn: 'স্বাধীনতা দিবস কুচকাওয়াজ ও সহ-পাঠ্যক্রমিক কার্যক্রম',
    src: null,
  },
  GALLERY_CLASSROOM_ENGAGEMENT: {
    id: 'GALLERY_CLASSROOM_ENGAGEMENT',
    slotLabel: 'GALLERY_CLASSROOM_ENGAGEMENT',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Bilingual Classroom Instruction (Bengali & English Medium)',
    captionBn: 'বাংলা ও ইংরেজি মাধ্যম শ্রেণিকক্ষ পাঠদান',
    src: '/images/GALLERY_CLASSROOM_ENGAGEMENT.jpg',
    objectPosition: 'center center',
  },
  GALLERY_BOOK_FAIR_SEMINAR: {
    id: 'GALLERY_BOOK_FAIR_SEMINAR',
    slotLabel: 'GALLERY_BOOK_FAIR_SEMINAR',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Academic Seminar & Student Literary Quiz',
    captionBn: 'বিদ্যায়তনিক আলোচনাসভা ও কুইজ প্রতিযোগিতা',
    src: null,
  },
  GALLERY_ALUMNI_REUNION: {
    id: 'GALLERY_ALUMNI_REUNION',
    slotLabel: 'GALLERY_ALUMNI_REUNION',
    recommendedAspect: '4:3',
    recommendedSize: '1200x900',
    caption: 'Alumni Homecoming & Foundation Day',
    captionBn: 'প্রাক্তনী পুনর্মিলন ও প্রতিষ্ঠা দিবস',
    src: null,
  },
} as const satisfies Record<string, PhotoPlaceholderEntry>;

export type PlaceholderId = keyof typeof PHOTO_PLACEHOLDERS;

export function getPlaceholderById(id?: string | null): PhotoPlaceholderEntry | null {
  if (!id) return null;
  if (id in PHOTO_PLACEHOLDERS) {
    return PHOTO_PLACEHOLDERS[id as PlaceholderId];
  }
  return null;
}

export const ALL_PLACEHOLDER_ENTRIES: PhotoPlaceholderEntry[] = Object.values(PHOTO_PLACEHOLDERS);
