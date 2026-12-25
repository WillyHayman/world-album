import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { parseEnv } from "./env";

type Cookie = { name: string; value: string; options?: CookieOptions };
type CookieStore = { getAll: () => { name: string; value: string }[]; setAll: (cookies: Cookie[]) => void };

/** A client acting as the signed-in person. The session cookie is closed to scripts in the page. */
export function sessionClient(store: CookieStore) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = parseEnv(process.env);
  if (!url || !key) return null;
  return createServerClient<Database>(url, key, {
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(15_000) }),
    },
    cookies: store,
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: url.startsWith("https://") },
  });
}

export async function sessionDatabase() {
  const jar = await cookies();
  const client = sessionClient({
    getAll: () => jar.getAll(),
    setAll: (list) => {
      try {
        for (const { name, value, options } of list) jar.set(name, value, options);
      } catch {
        // Pages cannot set cookies. proxy.ts has already refreshed the session for them.
      }
    },
  });
  if (!client) throw new Error("Accounts need a database. See README.md.");
  return client;
}
