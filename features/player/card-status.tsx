"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/form";
import { Link } from "@/i18n/navigation";
import { inTime } from "@/lib/in-time";
import { swapCards } from "./actions";
import { chooseSpend, countSpare } from "./choose-spend";
import { usePlayer } from "./player-provider";
import { RewardList } from "./reward-list";
import { StageTrack } from "./stage-track";
import type { Opening, Trouble } from "./types";

type Props = {
  id: string;
  slug: string;
  name: string;
  album?: string;
  /** Null when the card is not in packs. */ price: number | null;
};

/** What this card means to the player: owned, or missing with the ways to get it. Visitors see nothing. */
export function CardStatus({ id, slug, name, album, price }: Props) {
  const { state, refresh } = usePlayer();
  const t = useTranslations("Mine");
  const pack = useTranslations("Pack");
  const troubles = useTranslations("Trouble");
  const locale = useLocale();
  const [busy, start] = useTransition();
  const [trouble, setTrouble] = useState<Trouble>();
  const [finished, setFinished] = useState<Omit<Opening, "cards">>();
  /** One id per attempt, kept for retries, so a lost answer cannot make the player pay twice. */
  const operation = useRef<string>(undefined);
  if (!state) return null;

  const owned = state.cards.find((card) => card.id === id);
  const spend = price === null ? null : chooseSpend(state.cards, price);

  function swap() {
    if (!spend) return;
    operation.current ??= crypto.randomUUID();
    const attempt = operation.current;
    start(async () => {
      setTrouble(undefined);
      try {
        const result = await inTime(
          swapCards(attempt, id, Object.fromEntries(spend.map((s) => [s.id, s.count])), locale),
        );
        if (result.trouble !== undefined) {
          operation.current = undefined;
          setTrouble(result.trouble);
        } else setFinished(result.data);
        await refresh();
      } catch {
        setTrouble("offline");
      }
    });
  }

  return (
    <section className="bg-panel rounded-card mt-6 grid gap-3 p-5">
      {finished && (
        <Notice tone="done">
          {[
            t("swapDone", { name }),
            ...finished.completed.map((album) => pack("finished", { album: album.title })),
          ].join(" ")}
        </Notice>
      )}
      {finished && <RewardList rewards={finished.rewards} />}
      {owned ? (
        <>
          <h2 className="text-xl">{t("have")}</h2>
          {owned.quantity > 1 && <p>{t("copies", { count: owned.quantity })}</p>}
          <StageTrack stage={state.stages[slug]} />
        </>
      ) : (
        <>
          <h2 className="text-xl">{t("lacking")}</h2>
          {price === null ? (
            <p>{t("noPack")}</p>
          ) : (
            <>
              <p>{t("swapNeed", { price, spare: countSpare(state.cards) })}</p>
              {spend ? (
                <div>
                  <h3 className="text-base">{t("swapGive")}</h3>
                  <ul>
                    {spend.map((s) => (
                      <li key={s.id}>{t("swapItem", { name: s.name, count: s.count })}</li>
                    ))}
                  </ul>
                  <p className="text-soft mt-1 text-sm">{t("swapKeep")}</p>
                  <Button className="mt-3" disabled={busy} onClick={swap}>
                    {t("swapDo", { name })}
                  </Button>
                </div>
              ) : (
                album && (
                  <Link
                    href={`/albums/${album}`}
                    className="text-link inline-flex min-h-11 items-center font-semibold underline"
                  >
                    {t("find")}
                  </Link>
                )
              )}
            </>
          )}
        </>
      )}
      {trouble && <Notice tone="error">{troubles(trouble)}</Notice>}
    </section>
  );
}
