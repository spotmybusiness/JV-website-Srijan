'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Camera,
  ExternalLink,
  FileText,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
  PlaySquare,
} from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { MobileCardCarousel } from '@/components/shared/MobileCardCarousel';
import { Badge } from '@/components/ui/badge';
import { SCHOOL_IDENTITY, UI_COPY } from '@/lib/data/school-seed';
import type { PlaceholderId } from '@/lib/media/placeholders';
import { formatDateIST } from '@/lib/utils';
import type { FacultyMember, Notice, Topper } from '@/types/database';

const AlumniSpotlightSlider = dynamic(
  () =>
    import('@/components/home/AlumniSpotlightSlider').then(
      (mod) => mod.AlumniSpotlightSlider
    ),
  {
    loading: () => (
      <div className="mt-8 h-72 animate-pulse rounded-2xl border border-[#438BC4]/25 bg-white" />
    ),
  }
);

const BanglarShikshaOnlineSection = dynamic(
  () =>
    import('@/components/home/BanglarShikshaOnlineSection').then(
      (mod) => mod.BanglarShikshaOnlineSection
    ),
  {
    loading: () => <div className="h-[520px] bg-[#12284B]" />,
  }
);

interface HomeTourChaptersProps {
  toppers: Topper[];
  faculty: FacultyMember[];
  latestNotices: Notice[];
}

export function HomeTourChapters({
  toppers,
  faculty,
  latestNotices,
}: HomeTourChaptersProps) {
  const { lang } = usePreferences();
  const copy = UI_COPY[lang];

  const facultyCards = faculty.slice(0, 4).map((member, idx) => {
    const fallbackSlots: PlaceholderId[] = [
      'FACULTY_HEADMASTER',
      'FACULTY_SCIENCE_DEPT',
      'FACULTY_HUMANITIES_DEPT',
      'FACULTY_COMMERCE_DEPT',
    ];
    const slot =
      (member.placeholder_id as PlaceholderId | undefined) ??
      fallbackSlots[idx % fallbackSlots.length];

    return (
      <div
        key={member.id}
        className="h-full overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm"
      >
        <SchoolImagePlaceholder
          placeholderId={slot}
          overrideSrc={member.photo_path}
          objectPosition={idx === 0 ? 'center 18%' : 'center top'}
          className="aspect-[4/5] w-full"
        />
        <div className="p-4">
          <Badge variant="clouds" className="mb-2">
            {member.designation}
          </Badge>
          <h3 className="text-sm font-bold text-[#12284B]">{member.full_name}</h3>
          <p className="mt-1 text-xs text-[#0055A0]">{member.department}</p>
          {member.qualification && (
            <p className="mt-1.5 text-[11px] text-[#12284B]/80">{member.qualification}</p>
          )}
        </div>
      </div>
    );
  });

  const cultureMediaCards = (
    [
      { id: 'GALLERY_MORNING_ASSEMBLY', title: 'Morning Assembly & School Anthem' },
      { id: 'GALLERY_RABINDRA_JAYANTI', title: 'Rabindra Jayanti & Cultural Stage' },
      { id: 'GALLERY_NCC_SCOUTS', title: 'Independence Day Parade & Squads' },
      { id: 'GALLERY_CLASSROOM_ENGAGEMENT', title: 'Bengali & English Medium Classrooms' },
      { id: 'GALLERY_BOOK_FAIR_SEMINAR', title: 'Academic Seminars & Literary Quiz' },
      { id: 'GALLERY_ALUMNI_REUNION', title: 'Alumni Homecoming & Foundation Day' },
    ] satisfies { id: PlaceholderId; title: string }[]
  ).map((item) => (
    <Link
      key={item.id}
      href="/gallery"
      className="group block h-full overflow-hidden rounded-2xl border border-[#438BC4]/25 bg-white shadow-sm"
    >
      <SchoolImagePlaceholder
        placeholderId={item.id}
        className="h-52 w-full transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm font-bold text-[#12284B] group-hover:text-[#0055A0]">
          {item.title}
        </span>
        <Sparkles className="h-4 w-4 text-[#438BC4]" aria-hidden="true" />
      </div>
    </Link>
  ));

  return (
    <>
      {/* Proof-Led Impact Bar */}
      <section
        aria-label="Institutional Highlights"
        className="border-b border-[#438BC4]/20 bg-[#FFF8E7]"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#438BC4]/20 px-4 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4 lg:divide-x">
          {copy.impactItems.map((item, idx) => (
            <div key={item} className="flex items-center gap-3 px-2 py-4 lg:px-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0055A0] text-xs font-bold text-white">
                0{idx + 1}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#12284B]">
                {item}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* PORTION 1: TAKE A TOUR CHAPTERS */}
      <div id="tour" className="scroll-mt-20 bg-white">
        {/* Chapter 1: Infrastructure Bento Grid */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0055A0]">
                {copy.tourEyebrow} • 01
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-bold text-[#12284B] sm:text-4xl">
                {copy.tourInfraTitle}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#12284B]/75 sm:text-base">
                {lang === 'bn'
                  ? '১৯৫৭ সালে প্রতিষ্ঠিত ঐতিহ্যবাহী শিক্ষাভবন, আধুনিক বিজ্ঞান গবেষণাগার, কেন্দ্রীয় গ্রন্থাগার, কম্পিউটার ল্যাব ও খেলার মাঠ।'
                  : 'From our heritage 1957 academic block and WBBSE/WBCHSE science laboratories to our central library, ICT room, and campus playground.'}
              </p>
            </div>
            <Link
              href="/infrastructure"
              data-motion="magnetic"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#438BC4]/35 bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#12284B] transition-colors hover:bg-[#8CC1E9]"
            >
              <Building2 className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>Explore Full Infrastructure</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* 5-Slot Infrastructure Bento Grid */}
          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 md:grid-cols-12">
            <Link
              href="/infrastructure#main-building"
              data-motion="media"
              className="group relative overflow-hidden rounded-2xl border border-[#438BC4]/25 sm:col-span-2 md:col-span-7 md:row-span-2"
            >
              <div data-motion="parallax-media" className="h-64 w-full sm:h-72 md:h-full md:min-h-[420px]">
                <SchoolImagePlaceholder
                  placeholderId="INFRA_MAIN_BUILDING"
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#12284B] via-[#12284B]/80 to-transparent p-4 text-white sm:p-6">
                <Badge variant="sky" className="mb-2">
                  Heritage Block
                </Badge>
                <h3 className="font-editorial text-xl font-bold sm:text-2xl">
                  Main Academic Building &amp; Assembly Courtyard
                </h3>
                <p className="mt-1 text-xs text-white/85">
                  Classes V–XII classrooms across Bengali &amp; English Medium wings.
                </p>
              </div>
            </Link>

            <Link
              href="/infrastructure#science-labs"
              className="group relative overflow-hidden rounded-2xl border border-[#438BC4]/25 sm:col-span-1 md:col-span-5"
            >
              <SchoolImagePlaceholder
                placeholderId="INFRA_SCIENCE_LABS"
                className="h-52 w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="bg-white p-4">
                <h3 className="font-bold text-[#12284B] group-hover:text-[#0055A0]">
                  Physics, Chemistry &amp; Biology Labs
                </h3>
                <p className="mt-1 text-xs text-[#12284B]/70">
                  Dedicated H.S. practical laboratories equipped for WBCHSE curriculum.
                </p>
              </div>
            </Link>

            <Link
              href="/infrastructure#library"
              className="group relative overflow-hidden rounded-2xl border border-[#438BC4]/25 sm:col-span-1 md:col-span-5"
            >
              <SchoolImagePlaceholder
                placeholderId="INFRA_LIBRARY"
                className="h-52 w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="bg-white p-4">
                <h3 className="font-bold text-[#12284B] group-hover:text-[#0055A0]">
                  Central Library &amp; Reading Room
                </h3>
                <p className="mt-1 text-xs text-[#12284B]/70">
                  Bilingual academic reference collection, periodicals &amp; quiet study hall.
                </p>
              </div>
            </Link>

            <Link
              href="/infrastructure#computer-lab"
              className="group relative overflow-hidden rounded-2xl border border-[#438BC4]/25 sm:col-span-1 md:col-span-6"
            >
              <SchoolImagePlaceholder
                placeholderId="INFRA_COMPUTER_LAB"
                className="h-52 w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="bg-white p-4">
                <h3 className="font-bold text-[#12284B] group-hover:text-[#0055A0]">
                  ICT &amp; Computer Application Lab
                </h3>
                <p className="mt-1 text-xs text-[#12284B]/70">
                  Digital literacy and Higher Secondary computer coursework workstations.
                </p>
              </div>
            </Link>

            <Link
              href="/infrastructure#playground"
              className="group relative overflow-hidden rounded-2xl border border-[#438BC4]/25 sm:col-span-1 md:col-span-6"
            >
              <SchoolImagePlaceholder
                placeholderId="INFRA_PLAYGROUND"
                className="h-52 w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="bg-white p-4">
                <h3 className="font-bold text-[#12284B] group-hover:text-[#0055A0]">
                  Campus Playground &amp; Athletics Track
                </h3>
                <p className="mt-1 text-xs text-[#12284B]/70">
                  Annual sports meets, drill parades, and inter-school tournaments.
                </p>
              </div>
            </Link>
          </div>
        </section>

        {/* Chapter 2: Board Toppers Spotlight */}
        <section className="border-y border-[#438BC4]/20 bg-[#FFF8E7]/65 py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0055A0]">
                  {copy.tourEyebrow} • 02
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-bold text-[#12284B] sm:text-4xl">
                  {copy.tourToppersTitle}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[#12284B]/75">
                  Verified Madhyamik (WBBSE) and Higher Secondary (WBCHSE) state merit rankers from
                  Jadavpur Vidyapith.
                </p>
              </div>
              <Link
                href="/toppers"
                data-motion="magnetic"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#12284B]"
              >
                <Award className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                <span>View Toppers Archive</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div data-motion-skip-batch="true">
              <AlumniSpotlightSlider scholars={toppers} />
            </div>
          </div>
        </section>

        {/* Chapter 3: Headmaster & Faculty Preview */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0055A0]">
                {copy.tourEyebrow} • 03
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-bold text-[#12284B] sm:text-4xl">
                {copy.tourFacultyTitle}
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/about/headmaster"
                className="inline-flex items-center gap-2 rounded-xl border border-[#438BC4]/35 bg-white px-4 py-2.5 text-sm font-bold text-[#12284B] hover:bg-[#FFF8E7]"
              >
                <span>Headmaster&apos;s Desk</span>
              </Link>
              <Link
                href="/faculty"
                data-motion="magnetic"
                className="inline-flex items-center gap-2 rounded-xl bg-[#12284B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0055A0]"
              >
                <Users className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                <span>Full Faculty Directory</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <MobileCardCarousel
            label="Faculty spotlight"
            theme="light"
            autoAdvanceMs={5000}
            className="mt-8 sm:hidden"
          >
            {facultyCards}
          </MobileCardCarousel>

          <div className="mt-10 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-4">
            {facultyCards}
          </div>
        </section>

        {/* Online Classes Section: Banglar Shiksha Official YouTube Channel */}
        <BanglarShikshaOnlineSection />

        {/* Chapter 4: Campus Life, Cultural Mosaic & Media Highlights */}
        <section className="border-t border-[#438BC4]/20 bg-[#12284B]/[0.03] py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0055A0]">
                  {copy.tourEyebrow} • 04
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-bold text-[#12284B] sm:text-4xl">
                  {copy.tourLifeTitle}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[#12284B]/75">
                  Morning assemblies, Rabindra Jayanti, Akashvani Kolkata broadcasts, News 18 বাংলা
                  recognitions, and co-curricular life.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={SCHOOL_IDENTITY.youtubeChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#438BC4]/35 bg-white px-4 py-2.5 text-sm font-bold text-[#12284B] hover:border-[#0055A0]"
                >
                  <PlaySquare className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                  <span>Watch on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <Link
                  href="/gallery"
                  data-motion="magnetic"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
                >
                  <Camera className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                  <span>Open Gallery</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <MobileCardCarousel
              label="Campus life, culture and media highlights"
              theme="light"
              autoAdvanceMs={5200}
              className="mt-8 sm:hidden"
            >
              {cultureMediaCards}
            </MobileCardCarousel>

            <div className="mt-10 hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3">
              {cultureMediaCards}
            </div>
          </div>
        </section>
      </div>

      {/* PORTION 2 CALLOUT STRIP: OFFICIAL PORTAL */}
      <section
        aria-label="Official Institutional Portal Callout"
        className="border-t border-[#438BC4]/30 bg-[#12284B] py-16 text-white lg:py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#8CC1E9]/40 bg-[#0055A0]/45 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#FFF8E7]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
              <span>Portion 2 • Official Institutional Utility</span>
            </div>

            <h2 className="font-editorial text-3xl font-bold text-white sm:text-4xl">
              {copy.portalCalloutTitle}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#8CC1E9]/95 sm:text-base">
              {copy.portalCalloutSubtitle}
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <Link
                href="/portal"
                data-motion="magnetic"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFF8E7] px-6 py-3 text-sm font-bold text-[#12284B] transition-colors hover:bg-[#8CC1E9] sm:w-auto"
              >
                <span>Enter Official Portal</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/notices"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0055A0] sm:w-auto"
              >
                <FileText className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                <span>Notice Board</span>
              </Link>
              <Link
                href="/admissions"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0055A0] sm:w-auto"
              >
                <GraduationCap className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                <span>Admissions</span>
              </Link>
            </div>
          </div>

          {/* Live Latest Notices Snapshot Card */}
          <div className="rounded-2xl border border-white/15 bg-white p-6 text-[#12284B] shadow-2xl lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#438BC4]/20 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#12284B]">
                  Latest Circulars
                </h3>
              </div>
              <Link href="/notices" className="text-xs font-bold text-[#0055A0] hover:underline">
                View All →
              </Link>
            </div>

            <div className="mt-4 divide-y divide-[#438BC4]/15">
              {latestNotices.slice(0, 3).map((notice) => (
                <Link
                  key={notice.id}
                  href="/notices"
                  className="block py-3 transition-colors hover:bg-[#FFF8E7]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={notice.category === 'urgent' ? 'urgent' : 'default'}
                      className="uppercase text-[10px]"
                    >
                      {notice.category}
                    </Badge>
                    <span className="text-[11px] font-medium text-[#12284B]/80">
                      {formatDateIST(notice.published_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-[#12284B]">
                    {lang === 'bn' && notice.title_bn ? notice.title_bn : notice.title_en}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
