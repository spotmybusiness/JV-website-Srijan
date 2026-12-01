'use client';

import Link from 'next/link';
import { ExternalLink, Mail, MapPin, Phone, PlaySquare } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import { SCHOOL_IDENTITY } from '@/lib/data/school-seed';
import { SchoolImagePlaceholder } from '@/components/shared/SchoolImagePlaceholder';

export function SiteFooter({ usingSeedFallback }: { usingSeedFallback: boolean }) {
  const { lang } = usePreferences();

  return (
    <footer className="border-t border-[#438BC4]/25 bg-[#12284B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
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
                  Alumni Association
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

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Jadavpur Vidyapith ({SCHOOL_IDENTITY.udiseNote}). Official
            domain: <span className="text-[#8CC1E9]">jadavpurvidyapith.ac.in</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {usingSeedFallback && (
              <span className="rounded-full border border-[#8CC1E9]/40 bg-[#0055A0]/40 px-2.5 py-0.5 text-[11px] text-[#FFF8E7]">
                Preview Mode: Starter Institutional Seed Data
              </span>
            )}
            <Link href="/staff-portal" className="hover:text-white">
              Staff &amp; Admin Access
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
