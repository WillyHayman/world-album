import "server-only";
import type { Rarity } from "@/lib/rarity";
import { publicDatabase } from "@/lib/supabase";
import { contentLocale, isSlug, pick } from "./text";

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

export async function listWorlds(locale: string) {
  const db = publicDatabase();
  if (!db) return [];
  const { data } = await db
    .from("categories")
    .select(
      `slug, position, category_translations(locale, name, description),
       albums(slug, accent, position, album_translations(locale, title, description),
         album_cards(number, cards(images(path))))`,
    )
    .is("parent_id", null)
    .order("position")
    .throwOnError();

  return data.map((world) => ({
    slug: world.slug,
    name: pick(world.category_translations, locale)?.name ?? world.slug,
    description: pick(world.category_translations, locale)?.description ?? "",
    albums: world.albums.sort(byPosition).map((album) => ({
      slug: album.slug,
      accent: album.accent,
      title: pick(album.album_translations, locale)?.title ?? album.slug,
      description: pick(album.album_translations, locale)?.description ?? "",
      cardCount: album.album_cards.length,
      cover: album.album_cards.sort((a, b) => a.number - b.number)[0]?.cards?.images?.path ?? null,
    })),
  }));
}
export type AlbumSummary = Awaited<ReturnType<typeof listWorlds>>[number]["albums"][number];

export async function getAlbum(slug: string, locale: string) {
  const db = isSlug(slug) ? publicDatabase() : null;
  if (!db) return null;
  const { data } = await db
    .from("albums")
    .select(
      `slug, accent, album_translations(locale, title, description),
       categories(slug, category_translations(locale, name)),
       album_cards(number, cards(id, rarity, images(path), entities(slug, kind, entity_translations(locale, name))))`,
    )
    .eq("slug", slug)
    .maybeSingle()
    .throwOnError();
  if (!data) return null;

  return {
    slug: data.slug,
    accent: data.accent,
    title: pick(data.album_translations, locale)?.title ?? data.slug,
    description: pick(data.album_translations, locale)?.description ?? "",
    world: pick(data.categories.category_translations, locale)?.name ?? data.categories.slug,
    cards: data.album_cards
      .sort((a, b) => a.number - b.number)
      .map(({ number, cards: card }) => ({
        id: card.id,
        number,
        slug: card.entities.slug,
        kind: card.entities.kind,
        name: pick(card.entities.entity_translations, locale)?.name ?? card.entities.slug,
        rarity: card.rarity,
        image: card.images.path,
      })),
  };
}

export async function getCard(slug: string, locale: string) {
  const db = isSlug(slug) ? publicDatabase() : null;
  if (!db) return null;
  const { data } = await db
    .from("entities")
    .select(
      `slug, kind, entity_translations(locale, name, intro),
       cards(id, edition, rarity, in_packs, is_preview, created_at, images(path, credit),
         album_cards(number, albums(slug, album_translations(locale, title)))),
       questions(id, question_translations(locale, text, options)),
       facts(position, as_of, checked_at, fact_translations(locale, text),
         fact_sources(position, sources(url, publisher))),
       links:entity_links!entity_links_from_id_fkey(position, entity_link_translations(locale, note),
         target:entities!entity_links_to_id_fkey(slug, kind, entity_translations(locale, name),
           cards(rarity, images(path))))`,
    )
    .eq("slug", slug)
    .maybeSingle()
    .throwOnError();
  const card = data?.cards.sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  if (!data || !card) return null;

  const facts = data.facts.sort(byPosition).map((fact) => ({
    text: pick(fact.fact_translations, locale)?.text ?? "",
    asOf: fact.as_of,
    checkedAt: fact.checked_at,
    sources: fact.fact_sources.sort(byPosition).map(({ sources }) => sources),
  }));
  const question = data.questions && pick(data.questions.question_translations, locale);
  const checks = facts.map((fact) => fact.checkedAt);

  return {
    id: card.id,
    slug: data.slug,
    kind: data.kind,
    inPacks: card.in_packs && card.rarity !== null,
    name: pick(data.entity_translations, locale)?.name ?? data.slug,
    intro: pick(data.entity_translations, locale)?.intro ?? "",
    rarity: card.rarity,
    isPreview: card.is_preview,
    image: card.images,
    albums: card.album_cards.map(({ number, albums }) => ({
      number,
      slug: albums.slug,
      title: pick(albums.album_translations, locale)?.title ?? albums.slug,
    })),
    facts,
    question: data.questions &&
      question && { id: data.questions.id, text: question.text, options: question.options },
    /** The oldest check, so the page never claims to be fresher than its stalest fact. */
    checkedAt: checks.every((date) => date !== null) ? (checks.sort()[0] ?? null) : null,
    connections: data.links.sort(byPosition).flatMap(({ target, entity_link_translations: notes }) => {
      const targetCard = target.cards[0];
      if (!targetCard) return [];
      return {
        slug: target.slug,
        kind: target.kind,
        name: pick(target.entity_translations, locale)?.name ?? target.slug,
        note: pick(notes, locale)?.note ?? "",
        rarity: targetCard.rarity,
        image: targetCard.images.path,
      };
    }),
  };
}

/** For every album that has packs: the chance of each rarity, straight from the function that draws the cards. */
export async function getPackOdds() {
  const db = publicDatabase();
  if (!db) return {};
  const { data } = await db.rpc("pack_odds", {}, { get: true }).throwOnError();
  const odds: Record<string, { rarity: Rarity; percent: number }[]> = {};
  for (const { album, rarity, percent } of data) (odds[album] ??= []).push({ rarity, percent });
  return odds;
}
export type PackOdds = Awaited<ReturnType<typeof getPackOdds>>;

export async function getSwapPrices() {
  const db = publicDatabase();
  if (!db) return null;
  const { data } = await db.from("rarity_rules").select("rarity, swap_price").throwOnError();
  return Object.fromEntries(data.map((rule) => [rule.rarity, rule.swap_price])) as Record<Rarity, number>;
}

export async function searchCatalogue(term: string, locale: string) {
  const db = publicDatabase({ cached: false });
  if (!db || term.trim().length < 2) return [];
  const { data } = await db
    .rpc("search_catalogue", { term: term.slice(0, 60), in_locale: contentLocale(locale) }, { get: true })
    .throwOnError();
  return data;
}

/** The pages search engines may list: every album, and every card whose facts were checked. */
export async function listAddresses() {
  const db = publicDatabase();
  if (!db) return [];
  const [{ data: albums }, { data: cards }] = await Promise.all([
    db.from("albums").select("slug").order("position").throwOnError(),
    db.from("cards").select("entities(slug)").eq("is_preview", false).order("created_at").throwOnError(),
  ]);
  return [
    ...albums.map((album) => `/albums/${album.slug}`),
    ...new Set(cards.map((card) => `/cards/${card.entities.slug}`)),
  ];
}
