"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/button";
import { Link } from "@/i18n/navigation";
import { levelOf } from "@/lib/level";
import { LearnNext } from "./learn";
import { usePlayer } from "./player-provider";
import { SaveReminder } from "./save-reminder";

export function ProgressView({ albums }: { albums: { slug: string; title: string }[] }) {
  const { status, state, refresh } = usePlayer();
  const t = useTranslations("ProgressPage");
  const achievements = useTranslations("Achievement");
  const other = useTranslations();

  if (status === "loading") return <div aria-hidden className="bg-panel rounded-card h-60" />;
  if (status === "broken")
    return (
      <div className="grid justify-items-start gap-4">
        <p role="alert">{other("Trouble.offline")}</p>
        <Button onClick={() => void refresh()}>{other("Pack.retry")}</Button>
      </div>
    );
  if (!state?.cards.length)
    return (
      <div className="grid justify-items-start gap-4">
        <p className="text-lg">{t("empty")}</p>
        <Link
          href="/"
          className="bg-red hover:bg-red-dark flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white"
        >
          {other("Collection.open")}
        </Link>
      </div>
    );

  const { level, goal, share } = levelOf(state.xp);
  const stages = Object.values(state.stages);
  const mastered = stages.filter((stage) => stage === "mastered").length;
  const explored = mastered + stages.filter((stage) => stage === "explored").length;
  const finished = albums.filter((album) => state.completed.includes(album.slug));

  return (
    <>
      <SaveReminder />
      <div className="grid gap-10 md:grid-cols-2">
        <section>
          <h2 className="text-[28px]">{t("level", { level })}</h2>
          <div aria-hidden className="bg-line mt-3 h-2.5 overflow-hidden rounded-full">
            <div className="bg-red h-full" style={{ inlineSize: `${share * 100}%` }} />
          </div>
          <p className="mt-2">{t("xp", { xp: state.xp, next: level + 1, goal })}</p>
          <p className="text-soft mt-1 text-sm">{t("how")}</p>
          <LearnNext />
        </section>
        <section>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {(
              [
                ["collected", state.cards.length],
                ["explored", explored],
                ["mastered", mastered],
              ] as const
            ).map(([name, count]) => (
              <div key={name} className="bg-panel rounded-card flex flex-col-reverse px-2 py-4">
                <dt className="text-sm">{t(name)}</dt>
                <dd className="font-title text-[32px] font-extrabold">{count}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mt-6 text-xl">{t("albums")}</h2>
          {finished.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {finished.map((album) => (
                <li key={album.slug}>
                  <Link
                    href={`/albums/${album.slug}`}
                    className="bg-focus text-night flex min-h-11 items-center rounded-full px-4 font-semibold hover:underline"
                  >
                    ★ {album.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1">{t("noAlbums")}</p>
          )}
        </section>
      </div>
      <h2 className="mt-12 text-[28px]">{t("achievements")}</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {state.achievements.map(({ code, goal, value, unlocked }) => (
          <li
            key={code}
            className={`rounded-card border-2 p-5 ${unlocked ? "bg-mint border-mint text-night" : "border-line"}`}
          >
            <h3 className="text-xl">{achievements(`${code}.name`)}</h3>
            <p className="mt-1">{achievements(`${code}.how`)}</p>
            <p className="mt-2 text-sm font-semibold">
              {unlocked ? `✓ ${t("unlocked")}` : t("count", { value, goal })}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
