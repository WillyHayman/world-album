"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { CONTENT_TAG } from "@/lib/supabase";
import { sessionDatabase } from "@/lib/supabase-session";
import { type CardDoc, cardDocSchema, importSchema } from "./card-doc";
import { requireStaff, type StaffRole } from "./staff";

export type Result<T = object> = ({ error?: undefined } & T) | { error: string };

type DbError = { code: string; message: string } | null;
/** Our own rules explain themselves (P0001, 42501). Anything else is logged, not shown. */
function explain(error: DbError): { error: string } | null {
  if (!error) return null;
  if (error.code === "P0001" || error.code === "42501") return { error: error.message };
  if (error.code === "23514")
    return { error: "Something in the form is not valid. Check the lengths and the address." };
  console.error("Editors' tool:", error.code, error.message);
  return { error: "Something went wrong. Your changes are still here, so please try again." };
}

// Signing in ----------------------------------------------------------------------------------

export async function signIn(_: unknown, form: FormData): Promise<Result> {
  const db = await sessionDatabase();
  const { error } = await db.auth.signInWithPassword({
    email: String(form.get("email")),
    password: String(form.get("password")),
  });
  // The same answer for a wrong email and a wrong password, so nobody can find out who works here.
  if (error)
    return {
      error:
        error.status === 429
          ? "Too many tries. Wait a few minutes."
          : "That email and password do not match.",
    };
  redirect("/admin/two-factor");
}

export async function startTwoFactor(): Promise<Result<{ factorId: string; qr: string; secret: string }>> {
  const db = await sessionDatabase();
  const { data: factors } = await db.auth.mfa.listFactors();
  // Clear earlier attempts that were never finished.
  for (const factor of factors?.all ?? [])
    if (factor.status === "unverified") await db.auth.mfa.unenroll({ factorId: factor.id });
  const { data, error } = await db.auth.mfa.enroll({ factorType: "totp", issuer: "Worldful editors" });
  if (error) return { error: "Two-factor sign-in could not be started. Sign in again." };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyTwoFactor(_: unknown, form: FormData): Promise<Result> {
  const db = await sessionDatabase();
  const { error } = await db.auth.mfa.challengeAndVerify({
    factorId: String(form.get("factorId")),
    code: String(form.get("code")).replace(/\s/g, ""),
  });
  if (error)
    return {
      error:
        error.status === 429
          ? "Too many tries. Wait a few minutes."
          : "That code is not right. Try the newest one.",
    };
  redirect("/admin");
}

export async function signOut() {
  await (await sessionDatabase()).auth.signOut({ scope: "local" });
  redirect("/admin/sign-in");
}

export async function changePassword(_: unknown, form: FormData): Promise<Result<{ done?: true }>> {
  const { db } = await requireStaff();
  const password = String(form.get("password"));
  if (password.length < 12) return { error: "Use at least 12 characters." };
  const { error } = await db.auth.updateUser({ password });
  return error ? { error: "That password was not accepted. Choose a different one." } : { done: true };
}

// Cards ---------------------------------------------------------------------------------------

export async function saveCard(
  slug: string,
  input: CardDoc,
  version: number,
): Promise<Result<{ version: number; doc: CardDoc }>> {
  const { db } = await requireStaff();
  const parsed = cardDocSchema.safeParse(input);
  if (!parsed.success) return { error: "One of the fields is too long." };
  const { data, error } = await db.rpc("save_card", {
    card_slug: slug,
    new_doc: parsed.data,
    seen_version: version,
  });
  if (error) return explain(error)!;
  refresh();
  return { version: data, doc: parsed.data };
}

export async function submitCard(slug: string, version: number): Promise<Result> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("submit_card", { card_slug: slug, seen_version: version });
  refresh();
  return explain(error) ?? {};
}

export async function checkSource(
  slug: string,
  version: number,
  factKey: string,
  url: string,
  ok: boolean,
  note: string,
): Promise<Result> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("check_source", {
    card_slug: slug,
    seen_version: version,
    in_fact_key: factKey,
    in_url: url,
    in_ok: ok,
    in_note: note.slice(0, 500),
  });
  refresh();
  return explain(error) ?? {};
}

export async function reviewCard(
  slug: string,
  version: number,
  approve: boolean,
  note: string,
): Promise<Result> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("review_card", {
    card_slug: slug,
    seen_version: version,
    approve,
    note: note.slice(0, 1000),
  });
  refresh();
  return explain(error) ?? {};
}

export async function publishCard(slug: string, version: number): Promise<Result> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("publish_card", { card_slug: slug, seen_version: version });
  if (!error) updateTag(CONTENT_TAG);
  refresh();
  return explain(error) ?? {};
}

export async function archiveCard(slug: string, version: number, reason: string): Promise<Result> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("archive_card", {
    card_slug: slug,
    seen_version: version,
    reason: reason.slice(0, 1000),
  });
  if (!error) updateTag(CONTENT_TAG);
  refresh();
  return explain(error) ?? {};
}

/** Saving an archived card unchanged makes it a draft again, which then needs a new review. */
export async function reopenCard(slug: string, version: number): Promise<Result> {
  const { db } = await requireStaff();
  const { data } = await db.from("card_drafts").select("doc").eq("slug", slug).single().throwOnError();
  const { error } = await db.rpc("save_card", { card_slug: slug, new_doc: data.doc, seen_version: version });
  refresh();
  return explain(error) ?? {};
}

const IMAGE_TYPES = [
  { ext: "png", mime: "image/png", test: (b: Buffer) => b.subarray(0, 4).toString("hex") === "89504e47" },
  { ext: "jpg", mime: "image/jpeg", test: (b: Buffer) => b.subarray(0, 3).toString("hex") === "ffd8ff" },
  { ext: "webp", mime: "image/webp", test: (b: Buffer) => b.subarray(8, 12).toString() === "WEBP" },
];

export async function uploadArt(form: FormData): Promise<Result<{ path: string }>> {
  const { db } = await requireStaff();
  const file = form.get("file");
  if (!(file instanceof File) || file.size > 2 * 1024 * 1024)
    return { error: "Choose an image of up to 2 MB." };
  const bytes = Buffer.from(await file.arrayBuffer());
  // Look at the file itself, not at what it claims to be.
  const type = IMAGE_TYPES.find((candidate) => candidate.test(bytes));
  if (!type) return { error: "Use a PNG, JPEG or WebP image." };
  const path = `${crypto.randomUUID()}.${type.ext}`;
  const { error } = await db.storage
    .from("card-art")
    .upload(path, bytes, { contentType: type.mime, cacheControl: "31536000" });
  if (error) {
    console.error("Editors' tool: upload", error.message);
    return { error: "The image could not be stored. Please try again." };
  }
  return { path };
}

export async function importCards(
  json: string,
): Promise<Result<{ rows: { slug: string; result: string }[] }>> {
  const { db } = await requireStaff();
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "This is not a valid import file." };
  }
  const parsed = importSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      error: `The file does not have the right shape (${issue?.path.join(" > ") || "list"}: ${issue?.message}). Nothing was added.`,
    };
  }
  const { data, error } = await db.rpc("import_cards", { cards: parsed.data });
  return explain(error) ?? { rows: data ?? [] };
}

// Albums and people ---------------------------------------------------------------------------

export async function saveAlbum(_: unknown, form: FormData): Promise<Result<{ done?: true }>> {
  const { db } = await requireStaff();
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const { error } = await db.rpc("save_album", {
    album_slug: field("slug"),
    world_slug: field("world"),
    in_title: field("title"),
    in_description: field("description"),
    in_accent: field("accent"),
  });
  if (error) return explain(error)!;
  updateTag(CONTENT_TAG);
  refresh();
  return { done: true };
}

export async function addStaff(_: unknown, form: FormData): Promise<Result<{ done?: true }>> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("set_staff", {
    email: String(form.get("email")),
    staff_name: String(form.get("name")),
    new_role: String(form.get("role")) as StaffRole,
    is_active: true,
  });
  refresh();
  return explain(error) ?? { done: true };
}

export async function changeStaff(_: unknown, form: FormData): Promise<Result<{ done?: true }>> {
  const { db } = await requireStaff();
  const { error } = await db.rpc("change_staff", {
    person: String(form.get("person")),
    new_role: String(form.get("role")) as StaffRole,
    is_active: form.get("active") === "yes",
  });
  refresh();
  return explain(error) ?? { done: true };
}
