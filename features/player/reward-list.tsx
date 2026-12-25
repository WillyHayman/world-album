import { useTranslations } from "next-intl";
import type { Rewards } from "./types";

export function RewardList({ rewards }: { rewards: Rewards }) {
  const t = useTranslations("Rewards");
  const names = useTranslations("Achievement");
  if (!rewards.xp && !rewards.achievements.length) return null;
  return (
    <div className="font-semibold">
      {rewards.xp > 0 && <p>{t("xp", { xp: rewards.xp })}</p>}
      {rewards.achievements.map((code) => (
        <p key={code}>{t("achievement", { name: names(`${code}.name`) })}</p>
      ))}
    </div>
  );
}
