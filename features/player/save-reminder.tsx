"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePlayer } from "./player-provider";

/** Tells guests, calmly, that their cards are not safe yet. */
export function SaveReminder() {
  const { state } = usePlayer();
  const t = useTranslations("Account");
  if (!state?.guest || !state.cards.length) return null;
  return (
    <p className="bg-focus text-night rounded-card mb-6 flex flex-wrap items-center gap-x-3 px-4 py-2">
      {t("banner")}
      <Link href="/account" className="flex min-h-11 items-center font-semibold underline">
        {t("bannerLink")}
      </Link>
    </p>
  );
}
