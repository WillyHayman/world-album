import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Enums } from "@/lib/database.types";
import { sessionDatabase } from "@/lib/supabase-session";

export type StaffRole = Enums<"staff_role">;
const RANK: Record<StaffRole, number> = { editor: 0, reviewer: 1, admin: 2 };
export const isAtLeast = (role: StaffRole, minimum: StaffRole) => RANK[role] >= RANK[minimum];

/** Sends anyone who is not fully signed in to the right step. The database checks the role again on every call. */
export const requireStaff = cache(async () => {
  const db = await sessionDatabase();
  const { data } = await db.auth.getClaims();
  if (!data) redirect("/admin/sign-in");
  if (data.claims.aal !== "aal2") redirect("/admin/two-factor");
  const { data: role } = await db.rpc("my_staff_role").throwOnError();
  if (!role) redirect("/admin/sign-in?problem=no-access");
  return { db, id: data.claims.sub, role: role as StaffRole };
});
