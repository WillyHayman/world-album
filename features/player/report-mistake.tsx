"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Field, Notice } from "@/components/form";
import { inTime } from "@/lib/in-time";
import { reportCard } from "./actions";
import type { Trouble } from "./types";

export function ReportMistake({ slug }: { slug: string }) {
  const t = useTranslations("Report");
  const troubles = useTranslations("Trouble");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>();
  const [busy, start] = useTransition();
  /** Stays the same until the report has arrived, so a retry is not a second report. */
  const id = useRef<string>(undefined);

  if (sent)
    return (
      <div className="mt-5 max-w-[60ch]">
        <Notice tone="done">{t("sent")}</Notice>
      </div>
    );
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-link mt-3 min-h-11 text-start text-sm underline"
      >
        {t("open")}
      </button>
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      setTrouble(undefined);
      id.current ??= crypto.randomUUID();
      try {
        const result = await inTime(reportCard(id.current, slug, message));
        if (result.trouble !== undefined) setTrouble(result.trouble);
        else setSent(true);
      } catch {
        setTrouble("offline");
      }
    });
  };
  return (
    <form onSubmit={submit} className="mt-5 grid max-w-[60ch] gap-4">
      <Field
        label={t("label")}
        hint={t("hint")}
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        minLength={5}
        maxLength={500}
        required
        autoFocus
      />
      {trouble && <Notice tone="error">{troubles(trouble)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {t("send")}
        </Button>
        <Button look="secondary" onClick={() => setOpen(false)}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
