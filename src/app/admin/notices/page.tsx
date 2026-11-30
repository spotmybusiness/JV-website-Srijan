import { requireRoleForPage } from '@/lib/auth/require-role';
import { createClient } from '@/lib/supabase/server';
import { AdminNoticesClient } from '@/components/admin/AdminNoticesClient';
import type { Notice, SchoolClass } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Notice CMS',
};

export default async function AdminNoticesPage() {
  const session = await requireRoleForPage(
    ['super_admin', 'headmaster', 'office_admin'],
    { requireMfa: true }
  );

  const supabase = await createClient();

  const [{ data: noticesData }, { data: classesData }] = await Promise.all([
    supabase
      .from('notices')
      .select(
        'id, title_en, title_bn, body_en, body_bn, category, target_class_ids, attachment_path, attachment_size_bytes, is_pinned, published_at, expires_at, created_by, updated_at'
      )
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(50),
    supabase
      .from('classes')
      .select('id, grade, stream, section, medium, display_name')
      .order('grade', { ascending: true }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#8CC1E9]">
            Official Administration CMS
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-bold">
            Bilingual Notice Board Manager
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <AdminNoticesClient
          initialNotices={(noticesData as Notice[]) ?? []}
          classes={(classesData as SchoolClass[]) ?? []}
          staffName={session.profile.full_name}
          staffRole={session.profile.role}
        />
      </div>
    </div>
  );
}
