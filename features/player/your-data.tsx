"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/form";
import { inTime } from "@/lib/in-time";
import { deleteEverything } from "./actions";
import { usePlayer } from "./player-provider";
import type { Trouble } from "./types";

/** Download or delete. Guests have data too. */
export function YourData() {
  const { state, refresh } = usePlayer();
  const t = useTranslations("YourData");
  const troubles = useTranslations("Trouble");
  const [asking, setAsking] = useState(false);
  const [gone, setGone] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>();
  const [busy, start] = useTransition();
  const question = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asking) question.current?.focus();
  }, [asking]);

  if (gone) return <Notice tone="done">{t("gone")}</Notice>;
  if (!state) return null;

  const erase = () =>
    start(async () => {
      try {
        const result = await inTime(deleteEverything());
        if (result.trouble !== undefined) return setTrouble(result.trouble);
        setGone(true);
        await refresh();
      } catch {
        setTrouble("offline");
      }
    });

  return (
    <section>
      <h2 className="text-[28px]">{t("title")}</h2>
      <p className="mt-2 mb-4 max-w-[60ch]">{t("intro")}</p>
      {asking ? (
        <div
          ref={question}
          tabIndex={-1}
          className="border-red rounded-card grid max-w-[60ch] gap-4 border-2 p-5 outline-none"
        >
          <p className="font-semibold">{t("warning")}</p>
          {trouble && <Notice tone="error">{troubles(trouble)}</Notice>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={erase}>
              {t("confirm")}
            </Button>
            <Button look="secondary" disabled={busy} onClick={() => setAsking(false)}>
              {t("keep")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/me/download"
            download
            className="hover:bg-panel flex min-h-11 items-center rounded-[10px] border-2 border-current px-5 py-2 font-semibold"
          >
            {t("download")}
          </a>
          <Button
            look="secondary"
            onClick={() => {
              setTrouble(undefined);
              setAsking(true);
            }}
          >
            {t(state.guest ? "guestDelete" : "delete")}
          </Button>
        </div>
      )}
    </section>
  );
}
