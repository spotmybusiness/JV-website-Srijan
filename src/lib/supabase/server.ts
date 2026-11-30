import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabasePublicCredentials } from '@/lib/supabase/config';

export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = getSupabasePublicCredentials();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate response cookies directly;
          // proxy.ts handles cookie refresh on the request/response boundary.
        }
      },
    },
  });
}
