import { useTranslations } from "next-intl";
import type { AlbumSummary } from "@/features/catalogue/queries";
import { AlbumCount } from "@/features/player/album-count";
import { Link } from "@/i18n/navigation";
import { ACCENTS } from "@/lib/accents";
import { Art } from "./art";

export function AlbumTile({ album }: { album: AlbumSummary }) {
  const t = useTranslations("Albums");
  return (
    <Link
      href={`/albums/${album.slug}`}
      className={`rounded-card text-night group flex h-full flex-col overflow-hidden ${ACCENTS[album.accent]}`}
    >
      <span className="block h-40 p-3 transition-transform group-hover:scale-105">
        {album.cover && <Art src={album.cover} />}
      </span>
      <span className="flex flex-1 flex-col px-5 pb-5">
        <span className="font-title text-xl leading-tight font-extrabold group-hover:underline">
          {album.title}
        </span>
        <span className="mt-1">{album.description}</span>
        <span className="mt-auto pt-3 text-sm font-semibold">
          {album.cardCount ? <AlbumCount slug={album.slug} total={album.cardCount} /> : t("empty")}
        </span>
      </span>
    </Link>
  );
}

export function AlbumGrid({ albums }: { albums: AlbumSummary[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {albums.map((album) => (
        <li key={album.slug}>
          <AlbumTile album={album} />
        </li>
      ))}
    </ul>
  );
}
