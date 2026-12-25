"use server";

import { cookies } from "next/headers";
import type { Tokens } from "./auth-client";
import { sessionDatabase } from "./supabase-session";
import { SIGNED_IN_HINT } from "./signed-in-hint";

/** Checks the session with Supabase and keeps it in a cookie that page scripts cannot read. */
export async function storeSession({ access_token, refresh_token }: Tokens): Promise<boolean> {
  const db = await sessionDatabase();
  const { error } = await db.auth.setSession({
    access_token: String(access_token),
    refresh_token: String(refresh_token),
  });
  if (error) return false;
  (await cookies()).set(SIGNED_IN_HINT, "1", { sameSite: "lax", maxAge: 400 * 24 * 3600, path: "/" });
  return true;
}

export async function endSession() {
  await (await sessionDatabase()).auth.signOut({ scope: "local" });
  (await cookies()).delete(SIGNED_IN_HINT);
}
