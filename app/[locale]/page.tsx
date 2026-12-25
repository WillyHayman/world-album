import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Home");

  return (
    <section className="bg-sea flex flex-1 items-center text-white">
      <div className="mx-auto w-full max-w-[1160px] px-4 py-16">
        <h1 className="text-[clamp(38px,6vw,52px)]">{t("title")}</h1>
        <p className="mt-4 max-w-[40ch] text-lg">{t("intro")}</p>
        <p className="mt-2 text-lg">{t("soon")}</p>
      </div>
    </section>
  );
}
