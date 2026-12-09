import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { MembershipDirectoryClient } from '@/components/alumni/MembershipDirectoryClient';
import { listApprovedPublicAlumniMembers } from '@/lib/firebase/alumni-donations';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Alumni Membership Records',
  description:
    'Verified Membership Records of Jadavpur Vidyapith Alumni Association, approved by the Headmaster and School Administration.',
};

export default async function AlumniMembershipPage() {
  const members = await listApprovedPublicAlumniMembers();

  return (
    <div className="bg-slate-50/60">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Link
            href="/alumni"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8CC1E9] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Alumni Registration</span>
          </Link>
          <h1 className="mt-3 font-editorial text-4xl font-bold sm:text-5xl">
            Membership Records
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFF8E7]/85">
            Official directory of registered former students whose membership applications have
            been verified and approved by the Headmaster or School Admin.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <MembershipDirectoryClient members={members} />
      </section>
    </div>
  );
}
