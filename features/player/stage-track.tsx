import { useTranslations } from "next-intl";
import type { PlayerState } from "./types";

const STAGES = ["discovered", "collected", "explored", "mastered"] as const;

/** How far the player has come with a card they own. Reached stages have a tick, not only a colour. */
export function StageTrack({ stage }: { stage: PlayerState["stages"][string] | undefined }) {
  const t = useTranslations("Stage");
  const reached = stage === "mastered" ? 4 : stage === "explored" ? 3 : 2;
  return (
    <ol aria-label={t("label")} className="flex flex-wrap gap-2 text-sm font-semibold">
      {STAGES.map((name, i) => (
        <li
          key={name}
          className={`rounded-full border-2 px-3 py-1 ${i < reached ? "bg-mint text-night border-mint" : "border-line text-soft"}`}
        >
          <span aria-hidden>
            {i < reached && "✓ "}
            {t(name)}
          </span>
          <span className="sr-only">{t(i < reached ? "done" : "todo", { stage: t(name) })}</span>
        </li>
      ))}
    </ol>
  );
}
