import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  FileCheck2,
  FileText,
  Gavel,
  GraduationCap,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { getPublicNotices, getPublicTenders } from '@/lib/data/queries';
import { Badge } from '@/components/ui/badge';
import { formatDateIST } from '@/lib/utils';

export const revalidate = 300;

export const metadata = {
  title: 'Official Institutional Portal',
  description:
    'Official Portal of Jadavpur Vidyapith — Role logins for Admin, Headmaster, Teacher, and Student, plus bilingual notices, government tenders, academic calendar, and school rules.',
};

const ROLE_CARDS = [
  {
    title: 'Admin Login',
    titleBn: 'অ্যাডমিন পোর্টাল',
    badge: 'MFA Required',
    description:
      'Publish bilingual notices, upload signed official PDFs, manage tenders & urgent ribbons.',
    href: '/admin/login?role=admin',
    icon: ShieldCheck,
    accent: 'bg-[#0055A0] text-white',
  },
  {
    title: 'Headmaster Login',
    titleBn: 'প্রধান শিক্ষকের ডেস্ক',
    badge: 'Email OTP MFA',
    description:
      'Executive oversight, institutional approvals, Desk updates, and immutable audit logs.',
    href: '/admin/login?role=headmaster',
    icon: UserCheck,
    accent: 'bg-[#12284B] text-[#FFF8E7]',
  },
  {
    title: 'Teacher Login',
    titleBn: 'শিক্ষক পোর্টাল',
    badge: 'Phase 2 Ready',
    description:
      'Class-wise study materials, assignments, and internal departmental circulars.',
    href: '/teacher/login',
    icon: BookOpen,
    accent: 'bg-[#438BC4] text-white',
  },
  {
    title: 'Student Login',
    titleBn: 'শিক্ষার্থী পোর্টাল',
    badge: 'Phase 3 Ready',
    description:
      'Class V–XII study materials, academic notices, and Banglar Shiksha linked updates.',
    href: '/student/login',
    icon: GraduationCap,
    accent: 'bg-[#8CC1E9] text-[#12284B]',
  },
] as const;

const UTILITY_LINKS = [
  {
    title: 'Bilingual Notice Board',
    desc: 'Filter circulars by category (Urgent, Exam, Admission, Holiday) & Class V–XII.',
    href: '/notices',
    icon: FileText,
  },
  {
    title: 'Government Tenders',
    desc: 'NIQ / NIT procurement notices with live IST Open/Closed deadlines.',
    href: '/tenders',
    icon: Gavel,
  },
  {
    title: 'Academic Calendar',
    desc: 'Annual events, exam windows & one-click .ics calendar export.',
    href: '/academics/calendar',
    icon: CalendarDays,
  },
  {
    title: 'Rules & Regulations',
    desc: 'Attendance policy, uniform code, library rules & campus conduct.',
    href: '/academics/rules',
    icon: FileCheck2,
  },
] as const;

export default async function OfficialPortalPage() {
  const [{ notices }, tenders] = await Promise.all([
    getPublicNotices(),
    getPublicTenders(),
  ]);

  const openTendersCount = tenders.filter((t) => t.status === 'open').length;

  return (
    <div className="bg-slate-50/70">
      {/* Authoritative Portion 2 Header */}
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8CC1E9]/40 bg-[#0055A0]/50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FFF8E7]">
                <Lock className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
                <span>Portion 2 • Official Institutional Portal</span>
              </div>
              <h1 className="mt-3 font-editorial text-3xl font-bold tracking-tight sm:text-5xl">
                Jadavpur Vidyapith Official Portal
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#8CC1E9]/95 sm:text-base">
                Unified digital workspace for School Administration, Headmaster, Faculty, Students,
                and public statutory disclosures (`jadavpurvidyapith.ac.in`).
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5">
                <div className="text-[#8CC1E9]">Active Circulars</div>
                <div className="text-lg font-bold text-white">{notices.length}</div>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5">
                <div className="text-[#8CC1E9]">Open Tenders</div>
                <div className="text-lg font-bold text-white">{openTendersCount}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        {/* 4 Role Login Cards */}
        <section aria-labelledby="role-logins-heading">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="role-logins-heading"
                className="text-xs font-bold uppercase tracking-[0.2em] text-[#0055A0]"
              >
                Role-Based Access
              </h2>
              <p className="mt-1 font-editorial text-2xl font-bold text-[#12284B]">
                Institutional Sign-In Portals
              </p>
            </div>
            <span className="hidden text-xs font-medium text-[#12284B]/65 sm:inline">
              No public self-registration • Accounts provisioned by School Office
            </span>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group flex flex-col justify-between rounded-2xl border border-[#438BC4]/30 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <Badge variant="clouds" className="text-[10px]">
                        {card.badge}
                      </Badge>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-[#12284B] group-hover:text-[#0055A0]">
                      {card.title}
                    </h3>
                    <p className="font-bengali text-xs font-semibold text-[#438BC4]">
                      {card.titleBn}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#12284B]/75">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#438BC4]/15 pt-3 text-xs font-bold text-[#0055A0]">
                    <span>Proceed to Sign In</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Utilities + Latest Bilingual Notices */}
        <section className="grid gap-8 lg:grid-cols-12">
          {/* Left: Public Utilities */}
          <div className="space-y-4 lg:col-span-5">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#0055A0]">
              Public Statutory Utilities
            </h2>
            <div className="grid gap-3">
              {UTILITY_LINKS.map((util) => {
                const Icon = util.icon;
                return (
                  <Link
                    key={util.href}
                    href={util.href}
                    className="group flex items-start gap-4 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs transition-colors hover:border-[#0055A0] hover:bg-[#FFF8E7]/40"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0055A0]/10 text-[#0055A0]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#12284B] group-hover:text-[#0055A0]">
                          {util.title}
                        </h3>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#438BC4]"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#12284B]/70">{util.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: Bilingual Notices Register Preview */}
          <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#438BC4]/20 pb-4">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#12284B]">
                  Latest Bilingual Circulars &amp; Notices
                </h2>
                <p className="text-xs text-[#12284B]/70">
                  Official notifications for WBBSE &amp; WBCHSE wings (Classes V–XII)
                </p>
              </div>
              <Link
                href="/notices"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0055A0] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
              >
                <span>Open Full Notice Board</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 divide-y divide-[#438BC4]/15">
              {notices.slice(0, 4).map((notice) => (
                <div key={notice.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={notice.category === 'urgent' ? 'urgent' : 'default'}
                        className="uppercase text-[10px]"
                      >
                        {notice.category}
                      </Badge>
                      {notice.is_pinned && (
                        <Badge variant="clouds" className="text-[10px]">
                          Pinned
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs font-medium text-[#12284B]/60">
                      {formatDateIST(notice.published_at)}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-[#12284B]">{notice.title_en}</h3>
                  {notice.title_bn && (
                    <p className="font-bengali mt-1 text-xs font-medium text-[#0055A0]">
                      {notice.title_bn}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
