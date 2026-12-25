"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Art } from "@/components/art";
import { Button } from "@/components/button";
import { CollectibleCard } from "@/components/collectible-card";
import type { PackOdds } from "@/features/catalogue/queries";
import { Link } from "@/i18n/navigation";
import { createGuest } from "@/lib/auth-client";
import { inTime } from "@/lib/in-time";
import { storeSession } from "@/lib/session-actions";
import { openPack } from "./actions";
import { LearnNext } from "./learn";
import { usePlayer } from "./player-provider";
import { RewardList } from "./reward-list";
import { asTrouble, type Opening, type Pack, type Trouble } from "./types";

type Stage =
  | { name: "closed" }
  | { name: "opening" }
  | { name: "trouble"; trouble: Trouble }
  | { name: "cards"; opening: Opening };
/** Shown to visitors before they have an account, so the first pack needs no waiting. */
const FIRST_PACK = { type: "starter", size: 5 } as const;

export function PackDesk({ albums, odds }: { albums: { slug: string; title: string }[]; odds: PackOdds }) {
  const { status, state, refresh } = usePlayer();
  const t = useTranslations("Pack");
  const trouble = useTranslations("Trouble");
  const rarity = useTranslations("Rarity");
  const format = useFormatter();
  const locale = useLocale();
  const [album, setAlbum] = useState(albums[0]!.slug);
  const [stage, setStage] = useState<Stage>({ name: "closed" });
  /** The pack being opened. A retry must ask for this same one, because it may already be open on the server. */
  const attempt = useRef<{ id: string; album: string } | null>(null);

  const next: Pick<Pack, "type" | "size"> | undefined = state ? state.packs[0] : FIRST_PACK;
  const title = albums.find((a) => a.slug === album)!.title;

  async function open(): Promise<Stage> {
    try {
      if (!attempt.current) {
        let packs = state?.packs;
        if (!packs) {
          if (status !== "broken") {
            const guest = await createGuest();
            if (!guest.data) return { name: "trouble", trouble: asTrouble(guest.code) };
            if (!(await inTime(storeSession(guest.data)))) return { name: "trouble", trouble: "failed" };
          }
          packs = (await refresh())?.packs;
          if (!packs) return { name: "trouble", trouble: "offline" };
        }
        if (!packs[0]) return { name: "closed" };
        attempt.current = { id: packs[0].id, album };
      }
      const result = await inTime(openPack(attempt.current.id, attempt.current.album, locale));
      if (result.trouble !== undefined) {
        // The server said no, so the pack is still sealed. Only a lost answer needs the same attempt again.
        if (result.trouble !== "failed") attempt.current = null;
        void refresh();
        return { name: "trouble", trouble: result.trouble };
      }
      attempt.current = null;
      void refresh();
      return { name: "cards", opening: result.data };
    } catch {
      return { name: "trouble", trouble: "offline" };
    }
  }
  async function start() {
    setStage({ name: "opening" });
    setStage(await open());
  }

  return (
    <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
      <div>
        {next ? (
          <>
            <p className="text-lg font-semibold">{state ? t("waiting") : t("first")}</p>
            {albums.length > 1 && (
              <fieldset className="mt-4">
                <legend className="mb-2 font-semibold">{t("choose")}</legend>
                <div className="flex flex-wrap gap-2">
                  {albums.map((a) => (
                    <label key={a.slug} className="relative">
                      <input
                        type="radio"
                        name="album"
                        value={a.slug}
                        checked={a.slug === album}
                        onChange={() => setAlbum(a.slug)}
                        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                      <span className="peer-checked:text-night peer-focus-visible:outline-focus flex min-h-11 items-center rounded-full border-2 border-white/60 px-4 font-semibold peer-checked:border-white peer-checked:bg-white peer-focus-visible:outline-3">
                        {a.title}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <details className="mt-3">
              <summary className="min-h-11 cursor-pointer py-2">{t("odds", { album: title })}</summary>
              <ul className="flex flex-wrap gap-x-5">
                {odds[album]?.map((o) => (
                  <li key={o.rarity}>
                    {rarity(o.rarity)}{" "}
                    {format.number(o.percent / 100, { style: "percent", maximumFractionDigits: 1 })}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-sm">{t("oddsNote")}</p>
            </details>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">{t("none")}</p>
            <p className="mt-2 max-w-[50ch]">
              {t("next", {
                time: format.dateTime(new Date(state!.nextPackAt), {
                  weekday: "long",
                  hour: "numeric",
                  minute: "2-digit",
                  // The player\'s own clock. Without this it would be the server\'s.
                  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                }),
              })}
            </p>
            <LearnNext />
          </>
        )}
      </div>
      {next && (
        <button
          type="button"
          disabled={status === "loading" || stage.name === "opening"}
          onClick={start}
          className="bg-red enabled:hover:bg-red-dark rounded-card mx-auto flex h-60 w-44 flex-col items-center justify-center gap-1 border-2 border-white/40 p-4 text-center transition-transform enabled:hover:-translate-y-1 disabled:opacity-60"
        >
          <Globe />
          <span className="font-title mt-3 text-xl leading-tight font-extrabold">
            {t("open", { pack: t(next.type).toLocaleLowerCase(locale) })}
          </span>
          <span>{t("cards", { count: next.size })}</span>
        </button>
      )}
      {stage.name !== "closed" && (
        <PackDialog title={title} onClose={() => setStage({ name: "closed" })}>
          {stage.name === "opening" && (
            <p role="status" className="py-24 text-center text-xl">
              {t("opening")}
            </p>
          )}
          {stage.name === "trouble" && (
            <div className="grid justify-items-center gap-4 py-12 text-center">
              <h2 className="text-[32px]">{t("safe")}</h2>
              <p role="alert">{trouble(stage.trouble)}</p>
              <Button onClick={start}>{t("retry")}</Button>
            </div>
          )}
          {stage.name === "cards" && (
            <Reveal
              opening={stage.opening}
              nextPack={state?.packs[0]}
              onNext={start}
              onClose={() => setStage({ name: "closed" })}
            />
          )}
        </PackDialog>
      )}
    </div>
  );
}

function Globe() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="w-20" fill="none" stroke="#fff" strokeWidth="4">
      <circle cx="50" cy="50" r="44" />
      <ellipse cx="50" cy="50" rx="20" ry="44" />
      <path d="M6 50h88M13 28h74M13 72h74" />
    </svg>
  );
}

function PackDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="bg-sea m-auto max-h-[94dvh] w-[min(1000px,94vw)] overflow-y-auto rounded-[18px] p-6 text-white backdrop:bg-black/60"
    >
      {children}
    </dialog>
  );
}

type RevealProps = { opening: Opening; nextPack?: Pack; onNext: () => void; onClose: () => void };

/** The cards are already in the collection. Turning them over is only for the fun of it. */
function Reveal({ opening, nextPack, onNext, onClose }: RevealProps) {
  const t = useTranslations("Pack");
  const c = useTranslations("Card");
  const kinds = useTranslations("Kind");
  const locale = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);
  const [turned, setTurned] = useState<number[]>([]);
  const [focusOn, setFocusOn] = useState<number>();
  const fresh = opening.cards.filter((card) => card.isNew).length;
  const done = turned.length === opening.cards.length;

  return (
    <div className="grid justify-items-center gap-6 text-center">
      <div aria-live="polite">
        <h2 ref={heading} tabIndex={-1} className="text-[32px] outline-none">
          {!done ? t("turn") : fresh ? t("done", { count: fresh }) : t("doneNone")}
        </h2>
        {done &&
          opening.completed.map((album) => (
            <p key={album.slug} className="mt-2 text-xl font-semibold">
              {t("finished", { album: album.title })}
            </p>
          ))}
        {done && <RewardList rewards={opening.rewards} />}
      </div>
      <ul className="flex flex-wrap justify-center gap-4">
        {opening.cards.map((card, i) => (
          <li key={i} className="w-[136px] text-start md:w-[172px]">
            {turned.includes(i) ? (
              <Link
                href={`/cards/${card.slug}`}
                ref={(element) => {
                  if (focusOn === i) element?.focus();
                }}
                className="turn-over rounded-card block"
              >
                <CollectibleCard
                  name={card.name}
                  kind={kinds(card.kind)}
                  rarity={card.rarity}
                  art={<Art src={card.image} eager />}
                  badge={card.isNew ? c("new") : undefined}
                />
                <span className="mt-1 block min-h-5 text-sm">{!card.isNew && c("again")}</span>
              </Link>
            ) : (
              <button
                type="button"
                aria-label={t("turnOne", { number: i + 1 })}
                onClick={() => {
                  setTurned([...turned, i]);
                  setFocusOn(i);
                }}
                className="bg-deep rounded-card mb-6 flex aspect-5/7 w-full items-center justify-center border-2 border-white/40 hover:border-white"
              >
                <Globe />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-3">
        {!done && (
          <Button
            onClick={() => {
              setTurned(opening.cards.map((_, i) => i));
              heading.current?.focus();
            }}
          >
            {t("all")}
          </Button>
        )}
        {done && nextPack && (
          <Button onClick={onNext}>
            {t("another", { pack: t(nextPack.type).toLocaleLowerCase(locale) })}
          </Button>
        )}
        {done && (
          <Button look="secondary" className="enabled:hover:bg-white/15" onClick={onClose}>
            {t("close")}
          </Button>
        )}
      </div>
    </div>
  );
}
