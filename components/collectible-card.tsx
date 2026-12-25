import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Rarity } from "@/lib/rarity";

const frames: Record<Rarity, string> = {
  common: "bg-white",
  uncommon: "bg-white",
  rare: "bg-rare",
  epic: "bg-epic",
  legendary: "frame-legendary",
};

export const TINTS = ["bg-butter", "bg-rose", "bg-mint", "bg-sky", "bg-apricot"] as const;

type Props = { number: number; name: string; kind: string; rarity: Rarity; art?: ReactNode };

export function CollectibleCard({ number, name, kind, rarity, art }: Props) {
  const t = useTranslations("Rarity");
  return (
    <article
      className={`rounded-card border-night/15 text-night relative flex aspect-5/7 w-full flex-col border p-[7px] ${frames[rarity]}`}
    >
      <span className="absolute start-3 top-3 z-1 rounded-[5px] bg-white px-1.5 text-xs">{number}</span>
      <div
        aria-hidden
        className={`rounded-art grid min-h-0 flex-1 place-items-center overflow-hidden ${TINTS[(number - 1) % TINTS.length]}`}
      >
        {art}
      </div>
      <h3 className="px-1 pt-2 text-lg leading-tight">{name}</h3>
      <p className="flex flex-wrap justify-between gap-x-2 px-1 text-xs">
        <span>{kind}</span>
        <span>{t(rarity)}</span>
      </p>
    </article>
  );
}

export function CardSlot({ number, name }: Pick<Props, "number" | "name">) {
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
