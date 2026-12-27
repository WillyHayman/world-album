import "server-only";
import type { Enums, Json } from "@/lib/database.types";
import { cardDocSchema } from "./card-doc";
import { requireStaff } from "./staff";
import type { Day } from "./week-numbers";

export type Status = Enums<"content_status">;
export const STATUS_NAMES: Record<Status, string> = {
  draft: "Draft",
  in_review: "In review",
  approved: "Approved",
  published: "Published",
  archived: "Archived",
};

/** Reads a stored card. Anything missing comes back empty, so an odd draft still opens. */
export const readDoc = (doc: Json) => cardDocSchema.safeParse(doc).data ?? cardDocSchema.parse({});

export async function listCards() {
  const { db, id } = await requireStaff();
  const { data } = await db
    .from("card_drafts")
    .select(
      "slug, status, contributors, ai_assisted, published_at, updated_at, name:doc->>name, album:doc->>album",
    )
    .order("updated_at", { ascending: false })
    .order("slug")
    .throwOnError();
  return data.map(({ contributors, ...card }) => ({ ...card, mine: contributors.includes(id) }));
}

export async function listAlbums() {
  const { db } = await requireStaff();
  const { data } = await db
    .from("albums")
    .select(
      "slug, accent, categories(slug, category_translations(locale, name)), album_translations(locale, title, description)",
    )
    .order("position")
    .throwOnError();
  return data.map((album) => ({
    slug: album.slug,
    accent: album.accent,
    world: album.categories.slug,
    worldName: album.categories.category_translations[0]?.name ?? album.categories.slug,
    title: album.album_translations[0]?.title ?? album.slug,
    description: album.album_translations[0]?.description ?? "",
  }));
}

export async function getDraft(slug: string) {
  const { db, id, role } = await requireStaff();
  const [{ data: card }, { data: checks }, { data: people }] = await Promise.all([
    db.from("card_drafts").select().eq("slug", slug).maybeSingle().throwOnError(),
    db.from("source_checks").select().eq("slug", slug).throwOnError(),
    db.from("staff").select("user_id, name").throwOnError(),
  ]);
  if (!card) return null;
  const { data: problems } = await db.rpc("card_problems", { card_slug: slug }).throwOnError();
  const nameOf = (person: string | null) => people.find((p) => p.user_id === person)?.name ?? "someone";
  return {
    ...card,
    doc: readDoc(card.doc),
    live: card.live_doc ? readDoc(card.live_doc) : null,
    role,
    wroteThis: card.contributors.includes(id),
    writers: card.contributors.map(nameOf),
    reviewer: card.reviewed_by ? nameOf(card.reviewed_by) : null,
    problems,
    // Only checks that still count: same wording, and not by someone who wrote this version.
    checks: checks
      .filter((check) => !card.contributors.includes(check.checked_by))
      .map((check) => ({ ...check, by: nameOf(check.checked_by) })),
  };
}
export type Draft = NonNullable<Awaited<ReturnType<typeof getDraft>>>;

export async function listHistory(slug?: string) {
  const { db } = await requireStaff();
  let query = db
    .from("audit_log")
    .select("id, at, actor_name, kind, target, action, note:after->>review_note, name:after->>name");
  if (slug) query = query.eq("target", slug).in("kind", ["card", "source"]);
  const { data } = await query
    .order("id", { ascending: false })
    .limit(slug ? 30 : 200)
    .throwOnError();
  return data;
}
export type HistoryRow = Awaited<ReturnType<typeof listHistory>>[number];

export async function listStaff() {
  const { db, id } = await requireStaff();
  const { data } = await db
    .from("staff")
    .select()
    .order("active", { ascending: false })
    .order("name")
    .throwOnError();
  return data.map((person) => ({ ...person, isMe: person.user_id === id }));
}

export async function listReports() {
  const { db } = await requireStaff();
  const { data } = await db
    .from("card_reports")
    .select("id, message, status, created_at, entities(slug, entity_translations(locale, name)), staff(name)")
    .order("created_at", { ascending: false })
    .limit(200)
    .throwOnError();
  return data.map(({ entities, staff, ...report }) => ({
    ...report,
    // An archived card is closed to this query, but its report still counts.
    slug: entities?.slug,
    card: entities?.entity_translations[0]?.name ?? "A card that is off the site",
    handledBy: staff?.name,
  }));
}

export async function countOpenReports() {
  const { db } = await requireStaff();
  const { count } = await db
    .from("card_reports")
    .select("*", { count: "exact", head: true })
    .eq("status", "open")
    .throwOnError();
  return count ?? 0;
}

export async function getNumbers() {
  const { db } = await requireStaff();
  const [{ data: days }, { data: cards }] = await Promise.all([
    db.rpc("numbers", { days: 60 }).throwOnError(),
    db.rpc("card_numbers").throwOnError(),
  ]);
  return { days: days as Day[], cards };
}
