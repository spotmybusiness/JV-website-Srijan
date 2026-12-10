'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Mail, MapPin, Phone, PlaySquare } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { isRunningStandalone } from '@/lib/notifications/client';
import { SCHOOL_IDENTITY } from '@/lib/data/school-seed';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export function SiteFooter({ usingSeedFallback }: { usingSeedFallback: boolean }) {
  const { lang } = usePreferences();
  const [hiddenInPwa, setHiddenInPwa] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const launchedAsPwa = params.get('source') === 'pwa' || params.get('source') === 'staff-pwa';
    if (launchedAsPwa) {
      try {
        window.sessionStorage.setItem('jv_pwa_session', '1');
      } catch {
        // Ignore sessionStorage errors
      }
    }

    let inPwaSession = false;
    try {
      inPwaSession = window.sessionStorage.getItem('jv_pwa_session') === '1';
    } catch {
      inPwaSession = false;
    }

    if (isRunningStandalone() || launchedAsPwa || inPwaSession) {
      queueMicrotask(() => setHiddenInPwa(true));
    }
  }, []);

  if (hiddenInPwa) {
    return null;
  }

  return (
    <footer className="jv-hide-in-pwa border-t border-[#438BC4]/25 bg-[#12284B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <SchoolImagePlaceholder
                placeholderId="SCHOOL_CREST_EMBLEM"
                variant="crest"
                className="h-11 w-11 shrink-0"
              />
              <div>
                <h2 className="font-editorial text-lg font-bold tracking-wide text-white">
                  {lang === 'bn' ? SCHOOL_IDENTITY.nameBn : SCHOOL_IDENTITY.nameEn}
                </h2>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#8CC1E9]">
                  Estd. {SCHOOL_IDENTITY.estd} • Kolkata
                </p>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-white/20 bg-[#0d1e3a] shadow-sm">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3686.1295178250466!2d88.3673384107868!3d22.499323279458565!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a02713c79d78f65%3A0x15027f2261ae38b!2sJadavpur%20Vidyapith!5e0!3m2!1sen!2sin!4v1796482670980!5m2!1sen!2sin"
                title="Jadavpur Vidyapith Location Map"
                className="h-40 w-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <p className="text-sm leading-relaxed text-white/80">
              {lang === 'bn' ? SCHOOL_IDENTITY.affiliationBn : SCHOOL_IDENTITY.affiliationEn}
            </p>
            <a
              href={SCHOOL_IDENTITY.youtubeChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-[#FFF8E7] transition-colors hover:border-[#8CC1E9] hover:bg-[#0055A0]"
            >
              <PlaySquare className="h-4 w-4 text-[#8CC1E9]" aria-hidden="true" />
              <span>Official YouTube Channel</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
          </div>

          {/* Portion 1: Campus Tour */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
              {lang === 'bn' ? 'ক্যাম্পাস ভ্রমণ' : 'Portion 1 • Campus Tour'}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li>
                <Link href="/about" className="hover:text-[#8CC1E9]">
                  School at a Glance &amp; Vision
                </Link>
              </li>
              <li>
                <Link href="/about/headmaster" className="hover:text-[#8CC1E9]">
                  Headmaster&apos;s Desk
                </Link>
              </li>
              <li>
                <Link href="/infrastructure" className="hover:text-[#8CC1E9]">
                  Campus &amp; Laboratories
                </Link>
              </li>
              <li>
                <Link href="/toppers" className="hover:text-[#8CC1E9]">
                  Board Toppers Archive
                </Link>
              </li>
              <li>
                <Link href="/faculty" className="hover:text-[#8CC1E9]">
                  Faculty Directory
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-[#8CC1E9]">
                  Events &amp; Media Highlights
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#8CC1E9]">
                  Photo Gallery &amp; Activities
                </Link>
              </li>
            </ul>
          </div>

          {/* Portion 2: Official Portal */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
              {lang === 'bn' ? 'অফিশিয়াল পোর্টাল' : 'Portion 2 • Official Portal'}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li>
                <Link href="/portal" className="font-semibold text-[#FFF8E7] hover:text-[#8CC1E9]">
                  Official Portal Hub
                </Link>
              </li>
              <li>
                <Link href="/notices" className="hover:text-[#8CC1E9]">
                  Bilingual Notice Board
                </Link>
              </li>
              <li>
                <Link href="/tenders" className="hover:text-[#8CC1E9]">
                  Government Tenders
                </Link>
              </li>
              <li>
                <Link href="/admissions" className="hover:text-[#8CC1E9]">
                  Admissions (Classes V–XI)
                </Link>
              </li>
              <li>
                <Link href="/academics/calendar" className="hover:text-[#8CC1E9]">
                  Academic Calendar (.ics)
                </Link>
              </li>
              <li>
                <Link href="/academics/rules" className="hover:text-[#8CC1E9]">
                  Rules &amp; Regulations
                </Link>
              </li>
              <li>
                <Link href="/alumni" className="hover:text-[#8CC1E9]">
                  Alumni Registration
                </Link>
              </li>
              <li>
                <Link href="/alumni/membership" className="hover:text-[#8CC1E9]">
                  Alumni Membership Records
                </Link>
              </li>
              <li>
                <Link href="/donate" className="hover:text-[#8CC1E9]">
                  Donate &amp; Payment Confirmation
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Campus Location */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
              {lang === 'bn' ? 'যোগাযোগ' : 'Campus & Office'}
            </h3>
            <div className="space-y-2.5 text-sm text-white/85">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
                <span>{lang === 'bn' ? SCHOOL_IDENTITY.addressBn : SCHOOL_IDENTITY.addressEn}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
                <span>{SCHOOL_IDENTITY.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
                <span>{SCHOOL_IDENTITY.email}</span>
              </p>
            </div>
            <Link
              href="/contact"
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0055A0] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#438BC4]"
            >
              Contact &amp; Directions
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/85 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Jadavpur Vidyapith ({SCHOOL_IDENTITY.udiseNote}). Official
            domain: <span className="text-[#8CC1E9]">jadavpurvidyapith.ac.in</span>
          </p>
          {usingSeedFallback && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[#8CC1E9]/40 bg-[#0055A0]/40 px-2.5 py-0.5 text-[11px] text-[#FFF8E7]">
                Preview Mode: Starter Institutional Seed Data
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-2.5 border-t border-white/10 pt-4 text-xs text-white/80 sm:flex-row sm:items-center">
          <p>
            Created and Maintained by{' '}
            <a
              href="https://spotmybusiness.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#FFF8E7] underline-offset-4 transition-colors hover:text-[#8CC1E9] hover:underline"
            >
              Spot My Business
            </a>{' '}
            • © 2026
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://spotmybusiness.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white/80 transition-colors hover:text-[#8CC1E9]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
              <span>spotmybusiness.in</span>
            </a>
            <a
              href="https://www.linkedin.com/company/spot-my-business/posts/?feedView=all"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white/80 transition-colors hover:text-[#8CC1E9]"
            >
              <svg
                className="h-3.5 w-3.5 shrink-0 text-[#8CC1E9]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
              </svg>
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
