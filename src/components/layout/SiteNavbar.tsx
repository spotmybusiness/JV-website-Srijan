'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CalendarDays,
  Compass,
  FileText,
  GraduationCap,
  HeartHandshake,
  LayoutGrid,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';
import { UI_COPY } from '@/lib/data/school-seed';
import { cn } from '@/lib/utils';

const AccessibilityDrawer = dynamic(
  () =>
    import('@/components/layout/AccessibilityDrawer').then(
      (mod) => mod.AccessibilityDrawer
    ),
  { ssr: false }
);

export function SiteNavbar({ topOffsetClass = 'top-9' }: { topOffsetClass?: string }) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const { lang, toggleLang } = usePreferences();
  const copy = UI_COPY[lang];

  const [scrolled, setScrolled] = useState(false);
  const [hiddenByScroll, setHiddenByScroll] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 48);

      const delta = currentY - lastScrollYRef.current;
      if (currentY <= 120) {
        setHiddenByScroll(false);
      } else if (delta > 8) {
        setHiddenByScroll(true);
      } else if (delta < -8) {
        setHiddenByScroll(false);
      }
      lastScrollYRef.current = currentY;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navItems = [
    { label: copy.navTour, href: isHome ? '#tour' : '/#tour', icon: Compass },
    { label: copy.navAcademics, href: '/academics/calendar', icon: BookOpen },
    { label: copy.navAdmissions, href: '/admissions', icon: GraduationCap },
    { label: copy.navEvents, href: '/events', icon: CalendarDays },
    { label: copy.navNotices, href: '/notices', icon: FileText },
    { label: lang === 'bn' ? 'প্রাক্তনী' : 'Alumni', href: '/alumni', icon: Users },
    { label: lang === 'bn' ? 'অনুদান' : 'Donate', href: '/donate', icon: HeartHandshake },
    { label: copy.navPortal, href: '/portal', icon: LayoutGrid },
  ];

  const floatingOverHero = isHome && !scrolled;
  const showAdminLogin = pathname.startsWith('/portal') || pathname.startsWith('/notices');
  const shouldHideHeader = hiddenByScroll && !mobileOpen && !a11yOpen;

  return (
    <>
      <header
        className={cn(
          'z-40 w-full transition-all duration-300 will-change-transform',
          isHome ? 'fixed left-0 right-0' : 'sticky top-0',
          shouldHideHeader ? '-translate-y-full' : 'translate-y-0',
          floatingOverHero
            ? `${topOffsetClass} bg-transparent py-1`
            : 'top-0 border-b border-[#438BC4]/25 bg-[#12284B]/95 py-2.5 shadow-lg backdrop-blur-md'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          {/* Left: School Crest & Name */}
          <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <SchoolImagePlaceholder
              placeholderId="SCHOOL_CREST_EMBLEM"
              variant="crest"
              className="h-9 w-9 shrink-0 transition-transform group-hover:scale-105 sm:h-10 sm:w-10"
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-editorial text-[13px] font-bold tracking-wider text-white sm:text-base">
                {lang === 'bn' ? 'যাদবপুর বিদ্যাপীঠ' : 'JADAVPUR VIDYAPITH'}
              </div>
              <div className="truncate text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8CC1E9] sm:text-[10px] sm:tracking-[0.2em]">
                {lang === 'bn' ? 'স্থাপিত ১৯৫৭ • কলকাতা' : 'ESTD. 1957 • KOLKATA'}
              </div>
            </div>
          </Link>

          {/* Center: Floating Translucent Pill Navbar */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 rounded-full border border-white/15 bg-[#12284B]/60 px-2 py-1.5 backdrop-blur-md lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href !== '#tour' &&
                item.href !== '/#tour' &&
                pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors xl:px-3',
                    isActive
                      ? 'bg-[#0055A0] text-white'
                      : 'text-white/90 hover:bg-white/15 hover:text-[#FFF8E7]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Language Toggle & Accessibility */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={lang === 'en' ? 'Switch to Bengali' : 'Switch to English'}
              className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-[#12284B]/65 px-3 py-1.5 text-xs font-semibold text-[#FFF8E7] backdrop-blur-sm transition-colors hover:border-[#8CC1E9] hover:bg-[#0055A0] sm:inline-flex cursor-pointer"
            >
              <span className={lang === 'en' ? 'text-[#8CC1E9]' : 'opacity-70'}>EN</span>
              <span className="opacity-40">|</span>
              <span className={lang === 'bn' ? 'font-bengali text-[#8CC1E9]' : 'font-bengali opacity-80'}>
                বাংলা
              </span>
            </button>

            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              aria-label="Open accessibility controls"
              className="hidden rounded-full border border-white/25 bg-[#12284B]/65 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:border-[#8CC1E9] hover:bg-[#0055A0] sm:inline-flex cursor-pointer"
            >
              A+
            </button>

            {showAdminLogin && (
              <Link
                href="/staff-portal"
                data-motion="magnetic"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#8CC1E9]/50 bg-[#0055A0] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#438BC4] active:scale-[0.97] sm:px-3.5 sm:text-xs"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{lang === 'bn' ? 'লগইন' : 'Admin Login'}</span>
                <span className="hidden sm:inline">{copy.adminLoginBtn}</span>
              </Link>
            )}

            {/* Mobile & Tablet menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#12284B]/70 text-white lg:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Menu Drawer */}
        {mobileOpen && (
          <div
            data-lenis-prevent
            className="mx-3 mt-3 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-white/15 bg-[#12284B]/95 p-4 text-white shadow-2xl backdrop-blur-md sm:mx-6 lg:hidden"
          >
            <div className="grid gap-1 sm:grid-cols-2 sm:gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    <Icon className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {showAdminLogin && (
                <Link
                  href="/staff-portal"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#FFF8E7] hover:bg-white/10"
                >
                  <ShieldCheck className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
                  <span>{copy.adminLoginBtn}</span>
                </Link>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-white/15 pt-3">
              <button
                type="button"
                onClick={toggleLang}
                className="flex-1 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-[#FFF8E7] cursor-pointer"
              >
                {lang === 'en' ? 'বাংলায় দেখুন (BN)' : 'View in English (EN)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setA11yOpen(true);
                }}
                className="rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-[#8CC1E9] cursor-pointer"
              >
                A+ Contrast
              </button>
            </div>
          </div>
        )}
      </header>

      {a11yOpen && <AccessibilityDrawer open={a11yOpen} onClose={() => setA11yOpen(false)} />}
    </>
  );
}
