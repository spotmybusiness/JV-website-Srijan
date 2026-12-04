import Link from 'next/link';
import {
  ArrowRight,
  FileText,
  FolderKanban,
  KeyRound,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { FIREBASE_NOTICE_SECTIONS } from '@/lib/firebase/sections';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Headmaster & Admin Firebase Portal',
  description:
    'Dedicated institutional notice publishing portal for Headmaster (Google Authentication) and School Admin across Classes V–XII, General, Public, and Tender sections.',
};

export default async function StaffPortalHubPage() {
  const session = await getVerifiedFirebaseSession();

  return (
    <div className="min-h-screen bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-12 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8CC1E9]/40 bg-[#0055A0]/50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#FFF8E7]">
            <FolderKanban className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
            <span>Firebase Institutional Backend • Vercel Ready</span>
          </div>
          <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
            Headmaster &amp; Admin Notice Publishing Desk
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFF8E7]/85">
            Dedicated workspace for uploading signed PDFs and text descriptions across Class 5 to
            Class 12, General Notices, Public Notices, and Tender Notices.
          </p>

          {session && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#8CC1E9]/35 bg-white/10 p-4 backdrop-blur-xs">
              <div className="text-sm">
                <span className="text-[#8CC1E9]">Signed in as </span>
                <strong className="text-white">{session.name}</strong>{' '}
                <span className="text-xs text-[#FFF8E7]/80">
                  ({session.role === 'headmaster' ? 'Headmaster' : 'Admin'} • {session.email})
                </span>
              </div>
              <Link
                href="/staff-portal/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFF8E7] px-4 py-2 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
              >
                <span>Open Upload Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            href="/staff-portal/headmaster"
            className="group flex flex-col justify-between rounded-2xl border border-[#438BC4]/30 bg-white p-7 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#12284B] text-[#FFF8E7]">
                  <UserCheck className="h-6 w-6 text-[#8CC1E9]" aria-hidden="true" />
                </div>
                <Badge variant="clouds" className="gap-1.5 text-[10px]">
                  <KeyRound className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
                  Google Auth Only
                </Badge>
              </div>
              <h2 className="mt-5 font-editorial text-2xl font-bold text-[#12284B] group-hover:text-[#0055A0]">
                Headmaster Login
              </h2>
              <p className="font-bengali mt-1 text-xs font-semibold text-[#438BC4]">
                প্রধান শিক্ষক লগইন (শুধুমাত্র অনুমোদিত Google অ্যাকাউন্ট)
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#12284B]/75">
                Sign in exclusively via Google Authentication with the specified Headmaster email
                ID. Post PDF notices and descriptions to any Class (V–XII), General, Public, or
                Tender section.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#438BC4]/15 pt-4 text-xs font-bold text-[#0055A0]">
              <span>Continue with Google</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>

          <Link
            href="/staff-portal/admin"
            className="group flex flex-col justify-between rounded-2xl border border-[#438BC4]/30 bg-white p-7 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0055A0] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0055A0] text-white">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <Badge variant="sky" className="text-[10px]">
                  Firebase Admin Auth
                </Badge>
              </div>
              <h2 className="mt-5 font-editorial text-2xl font-bold text-[#12284B] group-hover:text-[#0055A0]">
                Admin Login
              </h2>
              <p className="font-bengali mt-1 text-xs font-semibold text-[#438BC4]">
                অ্যাডমিন পোর্টাল লগইন
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#12284B]/75">
                Authorized School Office &amp; Admin login via Firebase Authentication to upload
                PDF circulars, class notices, public disclosures, and government tenders.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#438BC4]/15 pt-4 text-xs font-bold text-[#0055A0]">
              <span>Sign In as Admin</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </div>
          </Link>
        </div>

        {/* Public Section Directory Card */}
        <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#438BC4]/15 pb-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#12284B]">
                Section-Wise Public Notice Directory
              </h2>
              <p className="text-xs text-[#12284B]/70">
                Browse notices published by the Headmaster &amp; Admin across all 11 sections.
              </p>
            </div>
            <Link
              href="/staff-portal/notices"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#12284B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0055A0]"
            >
              <FileText className="h-3.5 w-3.5 text-[#8CC1E9]" aria-hidden="true" />
              <span>Browse All Sections</span>
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {FIREBASE_NOTICE_SECTIONS.map((sec) => (
              <Link
                key={sec.id}
                href={`/staff-portal/notices?section=${sec.id}`}
                className="rounded-full border border-[#438BC4]/30 bg-[#FFF8E7]/65 px-3.5 py-1.5 text-xs font-semibold text-[#12284B] transition-colors hover:border-[#0055A0] hover:bg-[#8CC1E9]/25"
              >
                {sec.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
