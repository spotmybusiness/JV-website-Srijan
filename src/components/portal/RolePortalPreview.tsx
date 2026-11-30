import Link from 'next/link';
import { ArrowLeft, BookOpen, GraduationCap, Lock, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function RolePortalPreview({
  role,
}: {
  role: 'teacher' | 'student';
}) {
  const isTeacher = role === 'teacher';
  const Icon = isTeacher ? BookOpen : GraduationCap;

  return (
    <div className="flex min-h-[76vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <Card className="w-full max-w-lg border-[#438BC4]/35 shadow-lg">
        <CardHeader className="border-b border-[#438BC4]/20 bg-[#12284B] text-white rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0055A0] text-[#FFF8E7]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <Badge variant="sky">{isTeacher ? 'Phase 2 Module' : 'Phase 3 Module'}</Badge>
          </div>
          <CardTitle className="mt-4 font-editorial text-2xl text-white">
            {isTeacher ? 'Teacher Portal Sign-In' : 'Student Portal Sign-In'}
          </CardTitle>
          <CardDescription className="text-[#8CC1E9]">
            {isTeacher
              ? 'Upload class-wise study materials, assignments & departmental notes.'
              : 'Access Class V–XII study materials, assignment briefs & roll-linked circulars.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 p-6">
          <div className="rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/70 p-4 text-sm text-[#12284B]">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">
                  {isTeacher
                    ? 'Phase 2 Teacher Workspace Scheduled Next'
                    : 'Phase 3 Student Workspace Scheduled Next'}
                </p>
                <p className="text-xs leading-relaxed text-[#12284B]/80">
                  Database tables (`{isTeacher ? 'assignments, study_materials' : 'student_enrollments'}`)
                  and `private-academics` RLS policies are already provisioned in Milestone 1
                  migrations. No public self-registration is enabled; credentials are issued
                  internally by the School Office.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#438BC4]/35 px-4 py-2 text-xs font-bold text-[#12284B] hover:bg-[#FFF8E7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Official Portal</span>
            </Link>
            <Link
              href="/notices"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0055A0] px-4 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Public Notice Board</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
