import { isSupabaseConfigured } from '@/lib/supabase/config';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Staff & Admin Sign-In',
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const roleParam = params.role === 'headmaster' ? 'headmaster' : 'admin';
  const configured = isSupabaseConfigured();

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-slate-50 px-4 py-14 sm:px-6">
      <AdminLoginForm
        roleParam={roleParam}
        supabaseConfigured={configured}
        reason={params.reason}
      />
    </div>
  );
}
