import type { Metadata } from "next";
import Link from "next/link";
import {
  countOpenReports,
  listAlbums,
  listCards,
  type Status,
  STATUS_NAMES,
} from "@/features/editorial/queries";
import { isAtLeast, requireStaff } from "@/features/editorial/staff";

export const metadata: Metadata = { title: "Cards" };

const STATUSES = Object.keys(STATUS_NAMES) as Status[];
const PLACES = 50;

export default async function CardsPage({ searchParams }: PageProps<"/admin">) {
  const params = await searchParams;
  const [{ role }, cards, albums, reports] = await Promise.all([
    requireStaff(),
    listCards(),
    listAlbums(),
    countOpenReports(),
  ]);
  const status = STATUSES.find((s) => s === params.status);
  const album = albums.find((a) => a.slug === params.album);
  const shown = cards.filter((c) => (!status || c.status === status) && (!album || c.album === album.slug));
  const forMe = isAtLeast(role, "reviewer") ? cards.filter((c) => c.status === "in_review" && !c.mine) : [];
  const address = (next: { status?: string; album?: string }) => {
    const query = new URLSearchParams(
      Object.entries(next).filter((entry): entry is [string, string] => !!entry[1]),
    );
    return query.size ? `/admin?${query}` : "/admin";
  };
  const chip = (active: boolean) =>
    `flex min-h-11 items-center rounded-full border-2 px-4 font-semibold ${active ? "bg-sea border-sea text-white" : "border-line hover:bg-panel"}`;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="me-auto text-[40px]">Cards</h1>
        <Link
          href="/admin/cards/new"
          className="bg-red hover:bg-red-dark flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white"
        >
          New card
        </Link>
      </div>

      {forMe.length > 0 && (
        <p className="bg-focus text-night mb-6 rounded-[10px] px-4 py-3 font-semibold">
          Waiting for your review:{" "}
          {forMe.map((card, i) => (
            <span key={card.slug}>
              {i > 0 && ", "}
              <Link href={`/admin/cards/${card.slug}`} className="underline">
                {card.name || card.slug}
              </Link>
            </span>
          ))}
        </p>
      )}

      {reports > 0 && (
        <p className="mb-6">
          <Link href="/admin/reports" className="text-link font-semibold underline">
            Reported mistakes to look at: {reports}
          </Link>
        </p>
      )}

      <nav aria-label="Status" className="mb-3 flex flex-wrap gap-2">
        <Link
          href={address({ album: album?.slug })}
          className={chip(!status)}
          aria-current={!status || undefined}
        >
          All {cards.length}
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={address({ status: s, album: album?.slug })}
            className={chip(s === status)}
            aria-current={s === status || undefined}
          >
            {STATUS_NAMES[s]} {cards.filter((c) => c.status === s).length}
          </Link>
        ))}
      </nav>

      <details className="mb-6" open={!!album}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">
          {album ? `Album: ${album.title}` : "Progress by album"}
        </summary>
        <ul className="grid gap-x-8 md:grid-cols-2">
          {albums.map((a) => {
            const inAlbum = cards.filter((c) => c.album === a.slug && c.status !== "archived");
            return (
              <li key={a.slug} className="border-line flex justify-between gap-4 border-t py-2">
                <Link
                  href={address({ status, album: a === album ? undefined : a.slug })}
                  className="text-link underline"
                >
                  {a.title}
                </Link>
                <span>
                  {inAlbum.length} of {PLACES} started,{" "}
                  {inAlbum.filter((c) => c.status === "published").length} published
                </span>
              </li>
            );
          })}
        </ul>
      </details>

      {shown.length ? (
        <ul className="border-line border-b">
          {shown.map((card) => (
            <li key={card.slug} className="border-line border-t">
              <Link
                href={`/admin/cards/${card.slug}`}
                className="hover:bg-panel flex flex-wrap items-baseline gap-x-4 py-3"
              >
                <span className="font-title me-auto text-lg font-extrabold">{card.name || card.slug}</span>
                <span className="text-soft">
                  {albums.find((a) => a.slug === card.album)?.title ?? "No album"}
                </span>
                <span className="font-semibold md:w-28 md:text-end">{STATUS_NAMES[card.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No cards here.</p>
      )}
    </>
  );
}
