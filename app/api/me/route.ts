import { type AuthError, isAuthApiError, isAuthSessionMissingError } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import type { PlayerState } from "@/features/player/types";
import { contentLocale } from "@/features/catalogue/text";
import { sessionDatabase } from "@/lib/supabase-session";
import { SIGNED_IN_HINT } from "@/lib/signed-in-hint";
import { cookies } from "next/headers";

const answer = (player: PlayerState | null, status = 200) =>
  Response.json({ player }, { status, headers: { "Cache-Control": "private, no-store" } });

const isOver = (error: AuthError) =>
  isAuthSessionMissingError(error) ||
  error.name === "AuthInvalidJwtError" ||
  (isAuthApiError(error) && [400, 401, 403, 404].includes(error.status));

/** The signed-in player's own data. Pages are shared and cached, so personal data only ever travels here. */
export async function GET(request: NextRequest) {
  const db = await sessionDatabase();
  const { data, error } = await db.auth.getClaims();
  // A guest has no other way back in, so only forget a session when Supabase clearly says it is over.
  if (error && !isOver(error)) return answer(null, 503);
  const locale = contentLocale(request.nextUrl.searchParams.get("locale") ?? "en").slice(0, 10);
  const state = data ? await db.rpc("my_state", { in_locale: locale }) : null;
  if (state && !state.error)
    return answer({ ...(state.data as Omit<PlayerState, "email">), email: data?.claims.email || null });
  if (state && state.error.message !== "not_signed_in") {
    console.error("my_state:", state.error.code, state.error.message);
    return answer(null, 503);
  }
  // The session ended or its account is gone.
  if (data) await db.auth.signOut({ scope: "local" });
  (await cookies()).delete(SIGNED_IN_HINT);
  return answer(null);
}
