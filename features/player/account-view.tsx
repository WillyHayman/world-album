"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Field, Notice } from "@/components/form";
import { Link } from "@/i18n/navigation";
import { sendSignInCode, verifyCode } from "@/lib/auth-client";
import { inTime } from "@/lib/in-time";
import { endSession, storeSession } from "@/lib/session-actions";
import { confirmAge, keepCollection } from "./actions";
import { YourData } from "./your-data";
import { usePlayer } from "./player-provider";
import { asTrouble, type Trouble } from "./types";

/** An email address, then the code that was sent to it. Used both to keep a guest collection and to sign in. */
function EmailCodeForm({ purpose }: { purpose: "keep" | "sign-in" }) {
  const { refresh } = usePlayer();
  const t = useTranslations("Account");
  const troubles = useTranslations("Trouble");
  const [email, setEmail] = useState("");
  const [oldEnough, setOldEnough] = useState(false);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>();
  const [busy, start] = useTransition();
  const address = email.trim().toLowerCase();

  async function send(): Promise<Trouble | undefined> {
    if (purpose === "keep") {
      const result = await keepCollection(address, oldEnough);
      if (result.trouble !== undefined) return result.trouble;
    } else {
      const answer = await sendSignInCode(address);
      if (!answer.data) return asTrouble(answer.code);
    }
    setSent(true);
  }
  async function finish(): Promise<Trouble | undefined> {
    const answer = await verifyCode(
      purpose === "keep" ? "email_change" : "email",
      address,
      code.replace(/\s/g, ""),
    );
    if (!answer.data) return asTrouble(answer.code);
    if (!(await storeSession(answer.data))) return "failed";
    await refresh();
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      try {
        setTrouble(await inTime(sent ? finish() : send(), 20_000));
      } catch {
        setTrouble("offline");
      }
    });
  };

  return (
    <form onSubmit={submit} className="grid max-w-sm gap-4">
      {sent ? (
        <>
          <p role="status">{t("codeSent", { email: address })}</p>
          <Field
            label={t("code")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        </>
      ) : (
        <>
          <Field
            label={t("email")}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {purpose === "keep" && (
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5"
                checked={oldEnough}
                onChange={(e) => setOldEnough(e.target.checked)}
                required
              />
              {t("age")}
            </label>
          )}
        </>
      )}
      {trouble && <Notice tone="error">{troubles(trouble)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {sent ? t("finish") : t("keep")}
        </Button>
        {sent && (
          <Button
            look="secondary"
            onClick={() => {
              setSent(false);
              setCode("");
              setTrouble(undefined);
            }}
          >
            {t("other")}
          </Button>
        )}
      </div>
    </form>
  );
}

function AgeForm() {
  const { refresh } = usePlayer();
  const t = useTranslations("Account");
  const [oldEnough, setOldEnough] = useState(false);
  const [busy, start] = useTransition();
  return (
    <form
      className="bg-panel rounded-card grid justify-items-start gap-3 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => {
          await confirmAge();
          await refresh();
        });
      }}
    >
      <h2 className="text-xl">{t("ageTitle")}</h2>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5"
          checked={oldEnough}
          onChange={(e) => setOldEnough(e.target.checked)}
          required
        />
        {t("age")}
      </label>
      <Button type="submit" disabled={busy}>
        {t("ageDo")}
      </Button>
    </form>
  );
}

export function AccountView() {
  const { status, state, refresh } = usePlayer();
  const t = useTranslations("Account");
  const troubles = useTranslations("Trouble");
  const pack = useTranslations("Pack");
  const [busy, start] = useTransition();

  if (status === "loading") return <div aria-hidden className="bg-panel rounded-card h-60 max-w-sm" />;
  if (status === "broken")
    return (
      <div className="grid justify-items-start gap-4">
        <p role="alert">{troubles("offline")}</p>
        <Button onClick={() => void refresh()}>{pack("retry")}</Button>
      </div>
    );
  if (state && !state.guest)
    return (
      <div className="grid justify-items-start gap-6">
        <div>
          <p className="text-lg">{t("signedIn", { email: state.email ?? "" })}</p>
          <p className="mt-2">{t("cards", { count: state.cards.length })}</p>
          <p>{t("albums", { count: state.completed.length })}</p>
        </div>
        {!state.ageConfirmed && <AgeForm />}
        <Button
          look="secondary"
          disabled={busy}
          onClick={() =>
            start(async () => {
              await endSession();
              await refresh();
            })
          }
        >
          {t("signOut")}
        </Button>
        <YourData />
      </div>
    );

  return (
    <div className="grid gap-10">
      {state ? (
        <section>
          <h2 className="text-[28px]">{t("guestTitle")}</h2>
          <p className="mt-2 max-w-[60ch]">{t("guestIntro")}</p>
          <p className="text-soft mt-1 mb-5 text-sm">{t("guestExpiry")}</p>
          <EmailCodeForm purpose="keep" />
        </section>
      ) : (
        <section>
          <h2 className="text-[28px]">{t("newTitle")}</h2>
          <p className="mt-2">{t("newIntro")}</p>
          <Link
            href="/"
            className="bg-red hover:bg-red-dark mt-4 inline-flex min-h-11 items-center rounded-[10px] px-5 font-semibold text-white"
          >
            {pack("open", { pack: pack("starter").toLocaleLowerCase() })}
          </Link>
        </section>
      )}
      <section>
        <h2 className="text-[28px]">{t("signInTitle")}</h2>
        <p className="mt-2 mb-5">{state?.cards.length ? t("guestWarning") : t("signInIntro")}</p>
        <EmailCodeForm purpose="sign-in" />
      </section>
      <YourData />
    </div>
  );
}
