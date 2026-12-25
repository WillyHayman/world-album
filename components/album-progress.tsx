import { useTranslations } from "next-intl";

export function AlbumProgress({ collected, total }: { collected: number; total: number }) {
  const t = useTranslations("Progress");
  const label = t("label", { collected, total });
  return (
    <div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={collected}
        className="bg-line h-2.5 overflow-hidden rounded-full"
      >
        <div className="bg-red h-full" style={{ inlineSize: `${total ? (collected / total) * 100 : 0}%` }} />
      </div>
      <p className="mt-2 text-sm">{label}</p>
    </div>
  );
}
