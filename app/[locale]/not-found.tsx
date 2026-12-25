import { useTranslations } from "next-intl";
import { SearchForm } from "@/components/search-form";

export default function NotFound() {
  const t = useTranslations("Problem");
  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-14">
      <h1 className="text-[clamp(32px,6vw,52px)]">{t("missingTitle")}</h1>
      <p className="mt-3 mb-6 text-lg">{t("missingText")}</p>
      <SearchForm />
    </div>
  );
}
