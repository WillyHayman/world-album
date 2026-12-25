"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { levelOf } from "@/lib/level";
import { usePlayer } from "./player-provider";

/** One line about the player's level, with the way to everything else. */
export function LevelBar() {
  const { state } = usePlayer();
  const t = useTranslations("ProgressPage");
  if (!state) return null;
  return (
    <p className="mb-4 flex flex-wrap items-center gap-x-4">
      <span className="font-semibold">{t("level", { level: levelOf(state.xp).level })}</span>
      <Link href="/progress" className="text-link inline-flex min-h-11 items-center font-semibold underline">
        {t("link")}
      </Link>
    </p>
  );
}
