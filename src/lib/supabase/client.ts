'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicCredentials } from '@/lib/supabase/config';

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  if (browserClient) {
    return browserClient;
  }
  const { url, key } = getSupabasePublicCredentials();
  browserClient = createBrowserClient(url, key);
  return browserClient;
}
