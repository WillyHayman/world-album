import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { tintFor } from "@/lib/accents";
import type { Rarity } from "@/lib/rarity";

const frames: Record<Rarity, string> = {
  common: "bg-white",
  uncommon: "bg-white",
  rare: "bg-rare",
  epic: "bg-epic",
  legendary: "frame-legendary",
};

type Props = {
  number?: number;
  name: string;
  kind: string;
  rarity: Rarity | null;
  art?: ReactNode;
  tint?: string;
  /** A short remark on the art, such as "New" or "3 copies". */
  badge?: string;
};

export function CollectibleCard({ number, name, kind, rarity, art, tint = tintFor(name), badge }: Props) {
  const t = useTranslations("Rarity");
  return (
    <div
      className={`rounded-card border-night/15 text-night relative flex aspect-5/7 w-full flex-col border p-[7px] ${frames[rarity ?? "common"]}`}
    >
      {number !== undefined && (
        <span className="absolute start-3 top-3 z-1 rounded-[5px] bg-white px-1.5 text-xs">{number}</span>
      )}
      {badge && (
        <span className="bg-red absolute end-3 top-3 z-1 rounded-[5px] px-1.5 text-xs font-semibold text-white">
          {badge}
        </span>
      )}
      <div
        aria-hidden
        className={`rounded-art grid min-h-0 flex-1 place-items-center overflow-hidden ${tint}`}
      >
        {art}
      </div>
      <p className="font-title px-1 pt-2 text-lg leading-tight font-extrabold">{name}</p>
      <p className="flex flex-wrap justify-between gap-x-2 px-1 text-xs">
        <span>{kind}</span>
        {rarity && <span>{t(rarity)}</span>}
      </p>
    </div>
  );
}

export function CardSlot({ number, name }: { number: number; name: string }) {
  const t = useTranslations("Card");
  return (
    <div
      role="img"
      aria-label={t("missing", { number, name })}
      className="rounded-card border-line bg-panel text-soft flex aspect-5/7 w-full flex-col items-center justify-center border-2 border-dashed p-2 text-center"
    >
      <span className="font-title text-3xl font-extrabold">{number}</span>
      <span className="text-sm">{name}</span>
    </div>
  );
}
