import 'server-only';

import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secretKey || secretKey.includes('your_service_role_key_here')) {
    throw new Error(
      'SUPABASE_SECRET_KEY and NEXT_PUBLIC_SUPABASE_URL must be configured for server-only admin operations.'
    );
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
