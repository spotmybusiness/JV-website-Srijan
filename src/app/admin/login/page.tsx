import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function AdminLoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  if (params.role === 'headmaster') {
    redirect('/staff-portal/headmaster');
  }
  redirect('/staff-portal/admin');
}
