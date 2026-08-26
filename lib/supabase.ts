import { createClient } from '@supabase/supabase-js';

// Public client — used for reader-facing pages. Respects row-level security,
// so it can only ever see rows where published = true.
export function getPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Service-role client — server-only, bypasses row-level security.
// Never import this into a client component or expose the key to the browser.
export function getServiceClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
