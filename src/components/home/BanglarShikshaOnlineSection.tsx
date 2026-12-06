'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { BookOpen, Clock, ExternalLink, Loader2, RotateCcw, Search, X } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { MobileCardCarousel } from '@/components/shared/MobileCardCarousel';

interface OnlineClassVideo {
  id: string;
  youtubeId: string;
  title: string;
  classLabel: string;
  subject: string;
  channelName: string;
  duration?: string;
  views?: string;
  published?: string;
  summary: string;
}

const BANGLAR_SHIKSHA_CHANNEL_URL =
  'https://youtube.com/@banglarshikshaonline?si=DPbYyWB7X75rOHT5';

const QUICK_TOPICS = [
  'Class X Mathematics',
  'Physics',
  'Chemistry',
  'English Grammar',
  'Geography',
  'History',
  'Bengali',
] as const;

const FEATURED_CLASS_VIDEOS: OnlineClassVideo[] = [
  {
    id: 'bs-class-12-english',
    youtubeId: 'ni1AzTHGO3I',
    title: 'Class XII — English Grammar: Joining & Splitting of Sentences',
    classLabel: 'Class XII (WBCHSE)',
    subject: 'English Grammar',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'Higher Secondary English Grammar lesson covering clause combination, simple/complex/compound transformations, and sentence splitting for WBCHSE board exams.',
  },
  {
    id: 'bs-class-11-maths-line',
    youtubeId: '-EzGnWItjOQ',
    title: 'Class XI — Mathematics: Straight Line (2D), সরলরেখা (দ্বিমাত্রিক) Part 2',
    classLabel: 'Class XI (WBCHSE)',
    subject: 'Mathematics',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'Coordinate geometry lecture explaining equations of a straight line, slope-intercept forms, and worked WBCHSE problem sets.',
  },
  {
    id: 'bs-class-11-maths-binomial',
    youtubeId: '9cxElLWAV1U',
    title: 'Class XI — Mathematics: Binomial Theorem (দ্বিপদ উপপাদ্য), Part 2',
    classLabel: 'Class XI (WBCHSE)',
    subject: 'Mathematics',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'Algebra session on binomial expansions, general and middle terms, and coefficient problem solving for Class XI students.',
  },
  {
    id: 'bs-class-11-geography',
    youtubeId: 'I9FyTzH_pRg',
    title: 'একাদশ শ্রেণি • ভূগোল: বায়ুমণ্ডলীয় সঞ্চালন (Atmospheric Circulation)',
    classLabel: 'Class XI (WBCHSE)',
    subject: 'Geography',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'Detailed Geography class on planetary wind belts, pressure systems, and global atmospheric circulation in Bengali.',
  },
  {
    id: 'bs-class-8-science',
    youtubeId: 'Q2y__RMWJo8',
    title: 'অষ্টম শ্রেণি • পরিবেশ ও বিজ্ঞান: কয়েকটি গ্যাসের পরিচিতি (চতুর্থ পর্ব)',
    classLabel: 'Class VIII (WBBSE)',
    subject: 'Science & Environment',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'WBBSE Class VIII physical science lesson introducing laboratory preparation, properties, and daily uses of common gases.',
  },
  {
    id: 'bs-class-6-geography',
    youtubeId: 'fZ8R5i7Tgbw',
    title: 'ষষ্ঠ শ্রেণি • ভূগোল: আমাদের দেশ ভারত — ভারতের স্বাভাবিক উদ্ভিদ',
    classLabel: 'Class VI (WBBSE)',
    subject: 'Geography',
    channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
    summary:
      'Foundational Geography lesson exploring India’s major natural vegetation zones, climate relationships, and forest conservation.',
  },
];

function YoutubePlayGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export function BanglarShikshaOnlineSection() {
  const { lang } = usePreferences();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [videos, setVideos] = useState<OnlineClassVideo[]>(FEATURED_CLASS_VIDEOS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<OnlineClassVideo | null>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveVideo(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeVideo]);

  async function executeSearch(rawQuery: string) {
    const trimmed = rawQuery.trim();
    if (!trimmed) {
      handleResetSearch();
      return;
    }

    setSearching(true);
    setSearchNotice(null);
    setActiveQuery(trimmed);

    try {
      const res = await fetch(
        `/api/youtube/banglar-shiksha?q=${encodeURIComponent(trimmed)}`
      );
      const data = (await res.json()) as {
        ok: boolean;
        videos?: OnlineClassVideo[];
        source?: 'youtube-live' | 'fallback' | 'default';
      };

      if (data.ok && Array.isArray(data.videos) && data.videos.length > 0) {
        setVideos(data.videos);
        return;
      }

      // Clean fallback filter across featured lessons if YouTube returns zero hits
      const qLower = trimmed.toLowerCase();
      const localMatches = FEATURED_CLASS_VIDEOS.filter((item) =>
        `${item.title} ${item.classLabel} ${item.subject} ${item.summary}`
          .toLowerCase()
          .includes(qLower)
      );
      setVideos(localMatches);
      if (localMatches.length === 0) {
        setSearchNotice(
          lang === 'bn'
            ? `"${trimmed}" বিষয়ে কোনো ক্লাস পাওয়া যায়নি। অন্য বিষয় বা শ্রেণি দিয়ে খুঁজুন।`
            : `No recorded lessons found on @banglarshikshaonline for "${trimmed}". Try another subject or class.`
        );
      }
    } catch {
      setSearchNotice(
        lang === 'bn'
          ? 'এই মুহূর্তে ইউটিউব থেকে ভিডিও খোঁজা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।'
          : 'Could not reach YouTube search right now. Please try again in a moment.'
      );
    } finally {
      setSearching(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void executeSearch(searchInput);
  }

  function handleQuickTopic(topic: string) {
    setSearchInput(topic);
    void executeSearch(topic);
  }

  function handleResetSearch() {
    setSearchInput('');
    setActiveQuery(null);
    setSearchNotice(null);
    setVideos(FEATURED_CLASS_VIDEOS);
    setSearchOpen(false);
  }

  return (
    <section
      aria-label="Banglar Shiksha Online Classes"
      className="relative w-full overflow-hidden border-y border-[#438BC4]/25 bg-gradient-to-br from-[#12284B] via-[#143059] to-[#0055A0] px-4 py-14 text-white sm:px-6 sm:py-20 lg:px-8"
    >
      {/* Institutional Clear Skies & Blueberry Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8CC1E9]/15 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Section Header matching Theme Palette */}
        <div className="mb-6 flex flex-col justify-between gap-6 md:mb-8 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5">
                <div className="flex h-6 w-8 items-center justify-center rounded-lg bg-[#FF0000] shadow-md">
                  <svg
                    className="ml-0.5 h-3.5 w-3.5 text-white"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <span className="font-editorial text-lg font-extrabold tracking-tight text-white">
                  YouTube
                </span>
              </div>

              <span className="rounded-full border border-[#8CC1E9]/45 bg-[#FFF8E7]/10 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]">
                {lang === 'bn'
                  ? 'অনলাইন ক্লাস // বাংলার শিক্ষা পোর্টাল'
                  : 'ONLINE CLASSES // BANGLAR SHIKSHA'}
              </span>
            </div>

            <h2 className="font-editorial text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {lang === 'bn'
                ? 'বাংলার শিক্ষা অনলাইন ক্লাসসমূহ'
                : 'Banglar Shiksha Online Classes'}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#FFF8E7]/85">
              {lang === 'bn'
                ? 'পশ্চিমবঙ্গ বিদ্যালয় শিক্ষা দপ্তরের অফিশিয়াল ইউটিউব চ্যানেল থেকে বিষয়ভিত্তিক অনলাইন ক্লাস খুঁজুন ও সরাসরি দেখুন।'
                : 'Search and stream subject-wise recorded lessons for Classes V–XII directly from the official Banglar Shiksha Online YouTube channel.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-motion="magnetic"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen || Boolean(activeQuery)}
              aria-label={lang === 'bn' ? 'ক্লাস খুঁজুন' : 'Search classes'}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-lg transition-all hover:-translate-y-0.5 ${
                searchOpen || activeQuery
                  ? 'border-[#FFF8E7] bg-[#0055A0] text-white'
                  : 'border-[#8CC1E9]/45 bg-[#12284B]/80 text-[#FFF8E7] hover:border-[#FFF8E7] hover:bg-[#0055A0]'
              }`}
            >
              <Search className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'খুঁজুন' : 'Search'}</span>
            </button>

            <a
              href={BANGLAR_SHIKSHA_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-motion="magnetic"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFF8E7] px-4 py-2.5 text-xs font-bold text-[#12284B] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#8CC1E9]"
            >
              <YoutubePlayGlyph className="h-4 w-4 text-[#FF0000]" />
              <span>
                {lang === 'bn' ? 'চ্যানেল দেখুন (YouTube)' : 'Visit @banglarshikshaonline'}
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Collapsible Live Channel Search Bar (opened by the header Search button) */}
        {(searchOpen || activeQuery) && (
          <div className="mb-8 rounded-2xl border border-[#8CC1E9]/30 bg-white/10 p-3.5 backdrop-blur-md sm:p-4">
            <form
              onSubmit={handleFormSubmit}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8CC1E9]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search Banglar Shiksha Online classes"
                  placeholder={
                    lang === 'bn'
                      ? 'শ্রেণি বা বিষয় লিখুন (যেমন: Class X Maths, Physics, History)...'
                      : 'Search classes or subjects (e.g., Class X Maths, Physics, History, English)...'
                  }
                  className="h-11 w-full rounded-xl border border-[#8CC1E9]/40 bg-[#12284B]/80 pr-4 pl-10 text-sm text-white placeholder:text-[#FFF8E7]/80 focus:border-[#FFF8E7] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={searching}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FFF8E7] px-5 text-xs font-bold uppercase tracking-wider text-[#12284B] shadow-md transition-colors hover:bg-[#8CC1E9] disabled:opacity-65 sm:flex-none"
                >
                  {searching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#0055A0]" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'খোঁজা হচ্ছে...' : 'Fetching...'}</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'খুঁজুন' : 'Search Videos'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetSearch}
                  aria-label="Close and reset video search"
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-[#12284B]/70 px-3.5 text-xs font-bold text-[#FFF8E7] transition-colors hover:border-[#8CC1E9] hover:bg-[#0055A0]"
                >
                  {activeQuery ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">
                        {lang === 'bn' ? 'রিসেট' : 'Reset'}
                      </span>
                    </>
                  ) : (
                    <X className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </form>

            {/* Quick Subject Filter Chips */}
            <div className="no-scrollbar mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#8CC1E9]">
                {lang === 'bn' ? 'দ্রুত বাছাই:' : 'Quick Topics:'}
              </span>
              {QUICK_TOPICS.map((topic) => {
                const isSelected = activeQuery?.toLowerCase() === topic.toLowerCase();
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleQuickTopic(topic)}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-[#FFF8E7] text-[#12284B]'
                        : 'border border-white/20 bg-[#12284B]/60 text-[#FFF8E7]/90 hover:border-[#8CC1E9] hover:bg-[#0055A0]'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>

            {activeQuery && !searching && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-xs text-[#FFF8E7]/85">
                <span>
                  {lang === 'bn'
                    ? `"${activeQuery}" এর জন্য ${videos.length}টি ক্লাস দেখানো হচ্ছে`
                    : `Showing ${videos.length} video${videos.length === 1 ? '' : 's'} fetched for "${activeQuery}"`}
                </span>
                <button
                  type="button"
                  onClick={handleResetSearch}
                  className="cursor-pointer font-bold text-[#8CC1E9] hover:underline"
                >
                  {lang === 'bn' ? 'নির্বাচিত ক্লাসে ফিরুন' : 'Back to Featured Classes'}
                </button>
              </div>
            )}
          </div>
        )}

        {searchNotice && (
          <div className="mb-6 rounded-2xl border border-[#8CC1E9]/35 bg-[#12284B]/70 p-5 text-center text-sm text-[#FFF8E7]">
            {searchNotice}
          </div>
        )}

        {/* YouTube Video Cards: Mobile Swiping Carousel + Tablet/Desktop Grid */}
        {(() => {
          const videoCards = videos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => setActiveVideo(video)}
              aria-label={`Play online class: ${video.title}`}
              className="group flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#8CC1E9]/30 bg-white text-left text-[#12284B] shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#FFF8E7] hover:shadow-2xl"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#12284B]">
                <Image
                  src={`https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`}
                  alt={video.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12284B]/80 via-transparent to-transparent" />

                {/* Iconic YouTube Red Rounded Play Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-10 w-14 items-center justify-center rounded-[14px] bg-[#FF0000] text-white shadow-2xl shadow-black/60 transition-all duration-300 group-hover:scale-110 group-hover:bg-[#E60000] group-hover:shadow-[0_0_25px_rgba(255,0,0,0.55)] sm:h-11 sm:w-16">
                    <svg
                      className="ml-0.5 h-5 w-5 fill-white drop-shadow-xs sm:h-6 sm:w-6"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-md bg-[#12284B]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#FFF8E7] backdrop-blur-xs">
                  <YoutubePlayGlyph className="h-3 w-3 text-[#FF0000]" />
                  <span>{video.subject}</span>
                </span>

                <span className="absolute right-3 bottom-3 rounded-md border border-white/25 bg-[#12284B]/85 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FFF8E7]">
                  {video.duration ?? video.classLabel}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="mb-2 line-clamp-2 text-base font-bold text-[#12284B] transition-colors group-hover:text-[#0055A0] sm:text-lg">
                    {video.title}
                  </h3>
                  <p className="mb-1 text-xs font-bold text-[#0055A0]">
                    {video.classLabel}
                    {video.views ? ` • ${video.views} views` : ''}
                  </p>
                  <p className="mb-3 truncate text-[11px] text-[#12284B]/80">
                    {video.channelName}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#438BC4]/20 pt-3 text-xs text-[#12284B]/75">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <BookOpen className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
                    <span>{video.subject}</span>
                  </span>
                  <span className="flex items-center gap-1 font-bold text-[#0055A0] transition-transform group-hover:translate-x-1">
                    <span>{lang === 'bn' ? 'ক্লাস দেখুন' : 'Watch Class'}</span>
                    <span aria-hidden="true">→</span>
                  </span>
                </div>
              </div>
            </button>
          ));

          return (
            <>
              <MobileCardCarousel
                label="Banglar Shiksha online classes"
                theme="dark"
                resetKey={activeQuery ?? 'featured'}
                className="sm:hidden"
              >
                {videoCards}
              </MobileCardCarousel>

              <div
                data-motion-skip-batch="true"
                className="hidden grid-cols-1 gap-5 sm:grid sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
              >
                {videoCards}
              </div>
            </>
          );
        })()}
      </div>

      {/* Inline YouTube Video Player Modal */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
          onClick={() => setActiveVideo(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12284B]/80 p-3 backdrop-blur-xs sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#8CC1E9]/45 bg-white text-[#12284B] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#438BC4]/25 bg-[#12284B] px-4 py-3 text-white sm:px-6 sm:py-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#8CC1E9]" />
                <span className="truncate font-mono text-xs font-bold uppercase tracking-wider text-[#FFF8E7]">
                  BANGLAR SHIKSHA ONLINE · {activeVideo.classLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video player"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-[#0055A0]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative aspect-video w-full shrink-0 bg-[#12284B]">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0`}
                title={activeVideo.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div data-lenis-prevent className="overflow-y-auto bg-[#FFF8E7]/55 p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h3 className="font-editorial text-lg font-bold text-[#12284B] sm:text-xl">
                    {activeVideo.title}
                  </h3>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[#0055A0]">
                    <span>{activeVideo.channelName}</span>
                    {activeVideo.duration && (
                      <span className="inline-flex items-center gap-1 text-[#12284B]/70">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {activeVideo.duration}
                      </span>
                    )}
                  </p>
                </div>
                <a
                  href={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0055A0] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#12284B]"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#12284B]/80 sm:text-sm">
                {activeVideo.summary}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
