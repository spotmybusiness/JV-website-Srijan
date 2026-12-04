'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Expand, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export type GalleryCategory =
  | 'all'
  | 'classrooms'
  | 'murals'
  | 'auditorium'
  | 'campus_events';

export interface GalleryPhotoItem {
  src: string;
  title: string;
  category: Exclude<GalleryCategory, 'all'>;
  categoryLabel: string;
  objectPosition?: string;
}

const CATEGORY_TABS: { id: GalleryCategory; label: string }[] = [
  { id: 'all', label: 'All Photos' },
  { id: 'classrooms', label: 'Storytelling Classrooms' },
  { id: 'murals', label: 'Wall Murals & Folk Art' },
  { id: 'auditorium', label: 'Room 308 Auditorium' },
  { id: 'campus_events', label: 'Campus & Events' },
];

export const CAMPUS_GALLERY_PHOTOS: GalleryPhotoItem[] = [
  // Storytelling Heritage Classrooms (12 files + existing classroom engagement)
  {
    src: '/images/gallery/classrooms/cls-pother-panchali.jpg',
    title: 'Aajkaal Feature — Bibhutibhushan’s Pather Panchali Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls-tagore.jpg',
    title: 'Rabindranath Tagore & Jorasanko Heritage Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/campus/725690077_26897728439929101_3945425640744212099_n.jpg',
    title: 'Young Tagore & Santiniketan Wall Mural Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls-Najrul1.jpg',
    title: 'Kazi Nazrul Islam — Bidrohi Poet Classroom Mural',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls-najrul2.jpg',
    title: 'Kazi Nazrul Islam Poems & Children’s Anthology Columns',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls-sukumar-ray.jpg',
    title: 'Sukumar Ray & Abol Tabol Character Wall',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls5.jpg',
    title: 'Abol Tabol — Hasi Nishedh, Kumropatash & Obak Jolpan Wing',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls4.jpg',
    title: 'Sukumar Ray Hasi Nishedh Literary Corner',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls6.jpg',
    title: 'Baburam Sapure & Ramgorurer Chhana Illustrated Wall',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls-6.jpg',
    title: 'Pather Panchali Apu & Durga Black-and-White Ink Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls7.jpg',
    title: 'Pather Panchali Train Scene & Heritage Classroom Hall',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/cls3.jpg',
    title: 'Vidyasagar & Bengali Alphabet (Barnaparichay) Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/gallery/classrooms/730503613_26995932970108647_3804080091421338084_n.jpg',
    title: 'Independence Day Drawing Session inside Painted Classroom',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },
  {
    src: '/images/GALLERY_CLASSROOM_ENGAGEMENT.jpg',
    title: 'Bilingual Classroom Instruction & Interactive Learning',
    category: 'classrooms',
    categoryLabel: 'Storytelling Classroom',
  },

  // Wall Murals & Folk Art (22 files)
  {
    src: '/images/gallery/wall-painting/722314984_26842604752108137_8173417506163956275_n.jpg',
    title: 'Courtyard Crest Mural — Asato Ma Sadgamaya (Estd. 1957)',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/721377675_26842595728775706_3567570281422778084_n.jpg',
    title: 'Satyajit Ray’s Sandesh & Feluda Tribute Mural',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/721842690_26842621785439767_2459251890815310878_n.jpg',
    title: 'Satyajit Ray Heritage Cinema & Literary Wall',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/903426400_28791993967169196_7008266273498629891_n.jpg',
    title: 'Painted Heritage Reading & Classroom Interior',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/903333411_28791994347169158_45027536603649748_n.jpg',
    title: 'Ecology, Science & Space Mural in Classroom',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/903919057_28791994273835832_7687456731296935684_n.jpg',
    title: 'Earth, Water Cycle & Brain Geography Classroom Wall',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/502578522_9630776800384200_7486212207756135680_n.jpg',
    title: 'Literary & Patriotic Classroom Heritage Panel',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/723144644_26842619352106677_7574510987160662905_n.jpg',
    title: 'First-Floor Corridor Decorated with Warli Murals',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/719476310_26842618588773420_5922257602918313315_n.jpg',
    title: 'Indian Tribal & Folk Dance Warli Panel',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722132506_26842616945440251_6765965081419806358_n.jpg',
    title: 'Tree of Community Harmony Warli Artwork',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722296690_26842616038773675_8429920322472237277_n.jpg',
    title: 'Flowering Banyan & Folk Musicians Corridor Wall',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/720328551_26842605458774733_5129286624251520963_n.jpg',
    title: 'Campus Mural Painting Series — Rural Heritage',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/720805402_26842603635441582_7379097924141015575_n.jpg',
    title: 'Campus Mural Painting Series — Folk Expression',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/721441228_26842602082108404_6581553459695921935_n.jpg',
    title: 'Campus Mural Painting Series — Bengal Culture',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/721466925_26842622142106398_4484561348221380476_n.jpg',
    title: 'Campus Mural Painting Series — Hallway Border',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/721701266_26842605085441437_4246137620044217481_n.jpg',
    title: 'Campus Mural Painting Series — Traditional Craft',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722098289_26842607432107869_970941009272128682_n.jpg',
    title: 'Campus Mural Painting Series — Artistic Motif',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722183700_26842595195442426_1843426012788045222_n.jpg',
    title: 'Campus Mural Painting Series — Classroom Theme',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722245682_26842594762109136_3158733564506003296_n.jpg',
    title: 'Campus Mural Painting Series — Storybook Scene',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/722364739_26842595962109016_4578160190139436473_n.jpg',
    title: 'Campus Mural Painting Series — Illustrated Heritage',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/724505290_26897640059937939_7467506766800213249_n.jpg',
    title: 'Campus Mural Painting Series — Literary Corner',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },
  {
    src: '/images/gallery/wall-painting/724568875_26897641526604459_8384321796447488764_n.jpg',
    title: 'Campus Mural Painting Series — Vivid Courtyard Wall',
    category: 'murals',
    categoryLabel: 'Wall Murals & Folk Art',
  },

  // Room 308 "Ananda Parisar" Auditorium (5 files + clean Room 308 hall views)
  {
    src: '/images/gallery/campus/751738259_27289071050794836_1611598807179449221_n.jpg',
    title: 'Room 308 Ananda Parisar — Full Seminar Hall View',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    src: '/images/gallery/308/775798927_27611348891900382_4993024885516016571_n.jpg',
    title: 'Room 308 Ananda Parisar — Teachers & Students Assembly',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    src: '/images/gallery/308/786167199_27706422542393016_3820415763585062867_n.jpg',
    title: 'Room 308 Smart Hall — Academic Evolution Seminar',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    src: '/images/gallery/308/731023166_27037042425997701_3995914642868138410_n.jpg',
    title: 'Room 308 — Student House-Activity Workshop Floor',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    src: '/images/gallery/308/729518215_26991370123898265_3594284415500457768_n.jpg',
    title: 'Room 308 — Paschimbanga Divas Documentary Screening',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },
  {
    src: '/images/gallery/308/730487614_26991369697231641_3726132652505590546_n.jpg',
    title: 'Room 308 — Interactive Audio-Visual Presentation',
    category: 'auditorium',
    categoryLabel: 'Room 308 Auditorium',
  },

  // Campus & Event Highlights
  {
    src: '/images/gallery/events/nesha-mukti/729518211_27003558639346080_8983143310933975417_n.jpg',
    title: 'Nasha Mukt Bharat Abhiyan — Scouts & Students Pledge',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/789446298_27760143717020898_8295570046687686944_n.jpg',
    title: 'Independence Day Parade & Courtyard Cultural Performance',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/events/tv9-education-expo/903977657_28791078060594120_7512385875036568759_n.jpg',
    title: 'TV9 Bangla Education Expo 2025 Cultural Dance Troupe',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
    objectPosition: 'center 25%',
  },
  {
    src: '/images/gallery/events/abp-shobdo-jobdo/740286440_27161947320173877_5411536840663195430_n.jpg',
    title: 'Anandabazar.com Shobdo Jobdo 2026 Competition',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/robotics.jpg',
    title: 'Student Robotics & Electronics Hexapod Showcase',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/774667223_27606404982394773_780241280059157879_n.jpg',
    title: 'Teachers & Alumni Homecoming Celebration in Ananda Parisar',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/733342799_27061218376913439_350320387328326938_n.jpg',
    title: 'Consumer Affairs & Fair Business Practices Award Ceremony',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/750977735_27289071560794785_4021588693516030568_n.jpg',
    title: 'Aranya Saptaha 2026 — Eco Club Seminar & Assembly',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/772474275_27558805763821362_1965925427047022974_n.jpg',
    title: 'Inter-House Painting & Art Competition inside Heritage Room',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/campus/730598660_27037043292664281_1212135705502162124_n.jpg',
    title: 'Curtain Call Theatre Workshop — Student Ensemble Activity',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/events/yoga-day/730491266_27024298110605466_6126039940661503782_n.jpg',
    title: '12th International Day of Yoga 2026 — Red Road Delegation',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/events/aista-prize-distribution/746264205_27224496907252251_1200609513158185090_n.jpg',
    title: 'AISTA West Bengal 50th Annual Prize Distribution Ceremony',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
  {
    src: '/images/gallery/events/naktala-science-model-2025/904002600_28780018938366699_4088392841521541440_n.jpg',
    title: '2nd Prize — Greenhouse Garden Model (Naktala High School)',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
    objectPosition: 'center 25%',
  },
  {
    src: '/images/gallery/events/rakhi-bandhan/786916426_27717512584617345_559939801725245894_n.jpg',
    title: 'Rakhi Bandhan Handmade Floral & Tricolour Crafts',
    category: 'campus_events',
    categoryLabel: 'Campus & Events',
  },
];

export function CampusGalleryClient() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhotoItem | null>(null);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return CAMPUS_GALLERY_PHOTOS;
    return CAMPUS_GALLERY_PHOTOS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="space-y-8">
      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/45 p-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((tab) => {
            const active = activeCategory === tab.id;
            const count =
              tab.id === 'all'
                ? CAMPUS_GALLERY_PHOTOS.length
                : CAMPUS_GALLERY_PHOTOS.filter((p) => p.category === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#0055A0] text-white shadow-xs'
                    : 'border border-[#438BC4]/30 bg-white text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
        <span className="text-xs font-semibold text-[#12284B]/70">
          Showing {filteredPhotos.length} photographs
        </span>
      </div>

      {/* Photo Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPhotos.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => setSelectedPhoto(item)}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
          >
            <div className="relative h-60 w-full overflow-hidden bg-[#12284B]">
              <Image
                src={item.src}
                alt={item.title}
                fill
                unoptimized
                style={{ objectPosition: item.objectPosition ?? 'center center' }}
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#12284B]/75 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="space-y-1.5 p-4">
              <Badge variant="clouds" className="text-[10px]">
                {item.categoryLabel}
              </Badge>
              <div className="text-sm font-bold leading-snug text-[#12284B] group-hover:text-[#0055A0]">
                {item.title}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Photo Lightbox Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.title}
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12284B]/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#8CC1E9]/40 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#438BC4]/20 bg-[#12284B] px-5 py-3.5 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                  {selectedPhoto.categoryLabel}
                </p>
                <h2 className="text-sm font-bold text-white sm:text-base">{selectedPhoto.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label="Close photo preview"
                className="cursor-pointer rounded-lg border border-white/25 p-1.5 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-[16/10] w-full bg-[#12284B]">
              <Image
                src={selectedPhoto.src}
                alt={selectedPhoto.title}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
