import type { Env } from "./env";

export type DatabaseStatus = "ok" | "unreachable" | "not_configured";

export async function checkSupabase(env: Env, fetcher: typeof fetch = fetch): Promise<DatabaseStatus> {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = env;
  if (!url || !key) return "not_configured";
  try {
    const response = await fetcher(new URL("/auth/v1/health", url), {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    return response.ok ? "ok" : "unreachable";
  } catch {
    return "unreachable";
  }
}
