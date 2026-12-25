import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { parseEnv } from "./env";

export const CONTENT_TAG = "content";
const FIVE_MINUTES = 300;

/**
 * Reads public content as an anonymous visitor. It never sees a session, so its answers are safe to cache for everyone.
 * Returns null when no database is configured, which is how the site runs before one exists.
 */
export function publicDatabase({ cached = true } = {}) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = parseEnv(process.env);
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // Retries would keep a visitor waiting through an outage. Better to show the error page.
    db: { retry: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: AbortSignal.timeout(5000),
          ...(cached ? { next: { revalidate: FIVE_MINUTES, tags: [CONTENT_TAG] } } : { cache: "no-store" }),
        }),
    },
  });
}
