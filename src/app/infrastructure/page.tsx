import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  FlaskConical,
  Laptop,
  Library,
  Palette,
  Presentation,
  Trophy,
} from 'lucide-react';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { Badge } from '@/components/ui/badge';
import type { PlaceholderId } from '@/lib/media/placeholders';

export const revalidate = 300;
export const metadata = { title: 'Campus Infrastructure & Laboratories' };

const FACILITIES: {
  anchor: string;
  slot: PlaceholderId;
  title: string;
  tag: string;
  desc: string;
  icon: typeof Building2;
  gallery?: { src: string; label: string }[];
}[] = [
  {
    anchor: 'main-building',
    slot: 'INFRA_MAIN_BUILDING',
    title: 'Main Heritage Academic Building',
    tag: 'Established 1957',
    desc: 'Spacious ventilated classrooms across Secondary (V–X) and Higher Secondary (XI–XII) Bengali & English Medium sections.',
    icon: Building2,
  },
  {
    anchor: 'science-labs',
    slot: 'INFRA_SCIENCE_LABS',
    title: 'Physics, Chemistry & Biology Laboratories',
    tag: 'WBCHSE Practical Wing',
    desc: 'Separate equipped laboratories enabling hands-on Higher Secondary practical examinations and scientific inquiry.',
    icon: FlaskConical,
  },
  {
    anchor: 'library',
    slot: 'INFRA_LIBRARY',
    title: 'Central School Library & Reading Room',
    tag: 'Bilingual Collection',
    desc: 'Academic reference volumes, Bengali & English literature, board exam archives, and quiet study space.',
    icon: Library,
  },
  {
    anchor: 'computer-lab',
    slot: 'INFRA_COMPUTER_LAB',
    title: 'ICT & Computer Application Laboratory',
    tag: 'Digital Learning',
    desc: 'Dedicated desktop workstations for Computer Science, Computer Application, and school-wide digital literacy.',
    icon: Laptop,
  },
  {
    anchor: 'playground',
    slot: 'INFRA_PLAYGROUND',
    title: 'Campus Playground & Athletics Track',
    tag: 'Sports & Drill',
    desc: 'Open-air grounds hosting physical education classes, annual sports meets, and morning assembly parades.',
    icon: Trophy,
  },
  {
    anchor: 'themed-classrooms',
    slot: 'INFRA_THEMED_CLASSROOMS',
    title: 'Storytelling Heritage Classrooms (প্রতিটা ক্লাস রুম বলছে একেকটা গল্প)',
    tag: 'Featured in Aajkaal',
    desc: 'Every classroom wall is hand-painted with iconic scenes from Bengali literature, culture, and science—featuring Rabindranath Tagore, Kazi Nazrul Islam, Sukumar Ray’s Abol Tabol, Bibhutibhushan’s Pather Panchali, Satyajit Ray’s Sandesh, Vidyasagar’s Barnaparichay, and cosmic geography.',
    icon: BookOpen,
    gallery: [
      { src: '/images/gallery/classrooms/cls-pother-panchali.jpg', label: 'Aajkaal Feature — Pather Panchali' },
      { src: '/images/gallery/classrooms/cls-sukumar-ray.jpg', label: 'Sukumar Ray Abol Tabol Wing' },
      { src: '/images/gallery/classrooms/cls-Najrul1.jpg', label: 'Kazi Nazrul Islam Poetry Room' },
      { src: '/images/gallery/classrooms/cls7.jpg', label: 'Ishwar Chandra Vidyasagar Room' },
    ],
  },
  {
    anchor: 'room-308-auditorium',
    slot: 'INFRA_ROOM_308_AUDITORIUM',
    title: 'Room 308 - Smart Seminar Hall & Auditorium',
    tag: 'Air-Conditioned AV Hall',
    desc: 'Modern air-conditioned multi-purpose auditorium and audio-visual seminar hall decorated with traditional Bengal Patachitra murals, interactive flat-panel display, podium, and tiered seating for academic seminars, competitions, and cultural workshops.',
    icon: Presentation,
    gallery: [
      { src: '/images/gallery/campus/751738259_27289071050794836_1611598807179449221_n.jpg', label: 'NSS Seminar View' },
      { src: '/images/gallery/308/775798927_27611348891900382_4993024885516016571_n.jpg', label: 'Independence Day Gathering' },
      { src: '/images/gallery/308/786167199_27706422542393016_3820415763585062867_n.jpg', label: 'Academic Talk Session' },
      { src: '/images/gallery/308/731023166_27037042425997701_3995914642868138410_n.jpg', label: 'Curtain Call Stage' },
    ],
  },
  {
    anchor: 'campus-murals',
    slot: 'INFRA_CAMPUS_MURALS',
    title: 'Folk Art Corridors & Institutional Motto Murals',
    tag: 'Warli & Pata Heritage',
    desc: 'Campus corridors, stairwells, and the courtyard display Warli folk motifs, literary vignettes, environmental art, and the hand-painted Jadavpur Vidyapith crest bearing the Upanishadic motto “অসতো মা সদ্গময়, তমসো মা জ্যোতির্গময়”.',
    icon: Palette,
    gallery: [
      { src: '/images/gallery/wall-painting/722314984_26842604752108137_8173417506163956275_n.jpg', label: 'School Crest Courtyard Mural' },
      { src: '/images/gallery/wall-painting/723144644_26842619352106677_7574510987160662905_n.jpg', label: 'Warli Heritage Corridor' },
      { src: '/images/gallery/wall-painting/721377675_26842595728775706_3567570281422778084_n.jpg', label: 'Sandesh Literary Mural' },
      { src: '/images/gallery/wall-painting/719476310_26842618588773420_5922257602918313315_n.jpg', label: 'Folk Symphony Panel' },
    ],
  },
];

export default function InfrastructurePage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Portion 1 • Campus Infrastructure
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Campus, Laboratories &amp; Facilities
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#FFF8E7]/85 sm:text-base">
            Explore the learning spaces supporting Classes V–XII across Bengali and English Medium
            streams in Jadavpur.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6">
        {FACILITIES.map((fac, idx) => {
          const Icon = fac.icon;
          return (
            <div
              key={fac.anchor}
              id={fac.anchor}
              className="grid scroll-mt-24 items-center gap-8 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/35 p-5 sm:p-8 lg:grid-cols-12"
            >
              <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <SchoolImagePlaceholder
                  placeholderId={fac.slot}
                  className="h-64 w-full rounded-xl sm:h-80"
                />
              </div>
              <div className="space-y-4 lg:col-span-6">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0055A0] text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <Badge variant="sky">{fac.tag}</Badge>
                </div>
                <h2 className="font-editorial text-2xl font-bold text-[#12284B] sm:text-3xl">
                  {fac.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#12284B]/80 sm:text-base">
                  {fac.desc}
                </p>
                {fac.gallery && fac.gallery.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                    {fac.gallery.map((photo) => (
                      <div
                        key={photo.src}
                        className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#438BC4]/25 bg-[#12284B]"
                        title={photo.label}
                      >
                        <Image
                          src={photo.src}
                          alt={photo.label}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        <div className="flex justify-center pt-4">
          <Link
            href="/admissions"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0055A0] px-6 py-3 text-sm font-bold text-white hover:bg-[#12284B]"
          >
            <span>Explore Admissions &amp; Streams</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
