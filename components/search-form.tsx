import { useLocale, useTranslations } from "next-intl";
import { getPathname } from "@/i18n/navigation";

/** A plain form, so search works before and without JavaScript. */
export function SearchForm({ term = "" }: { term?: string }) {
  const t = useTranslations("Search");
  return (
    <form
      action={getPathname({ href: "/search", locale: useLocale() })}
      role="search"
      className="flex max-w-xl gap-2"
    >
      <label htmlFor="q" className="sr-only">
        {t("label")}
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={term}
        placeholder={t("placeholder")}
        maxLength={60}
        autoComplete="off"
        className="border-line text-night placeholder:text-night/70 min-h-12 w-full min-w-0 rounded-[10px] border-2 bg-white px-4"
      />
      <button
        type="submit"
        className="bg-red hover:bg-red-dark min-h-12 rounded-[10px] px-5 font-semibold text-white"
      >
        {t("submit")}
      </button>
    </form>
  );
}
