"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/button";

export default function ErrorPage({ error, retry }: { error: Error; retry: () => void }) {
  const t = useTranslations("Problem");
  // React has already caught it, so pass it on to instrumentation-client.ts.
  useEffect(() => reportError(error), [error]);
  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-14">
      <h1 className="text-[clamp(32px,6vw,52px)]">{t("errorTitle")}</h1>
      <p className="mt-3 mb-6 text-lg">{t("errorText")}</p>
      <Button onClick={retry}>{t("retry")}</Button>
    </div>
  );
}
