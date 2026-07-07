import { createClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client for server-only use.
 * NEVER import this into client components — it bypasses RLS.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Supabase service configuration is missing.');
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}
