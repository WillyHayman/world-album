"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ActionForm, Field, Notice } from "@/components/form";
import { startTwoFactor, verifyTwoFactor } from "./actions";

export function TwoFactor({ factorId }: { factorId?: string }) {
  const [setup, setSetup] = useState<{ factorId: string; qr: string; secret: string }>();
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const id = factorId ?? setup?.factorId;

  if (!id)
    return (
      <div className="grid gap-4">
        <p>
          Everyone who edits cards signs in with a password and a code from their phone. You need an
          authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password.
        </p>
        {error && <Notice tone="error">{error}</Notice>}
        <div>
          <Button
            disabled={busy}
            onClick={() =>
              start(async () => {
                const result = await startTwoFactor();
                if (result.error !== undefined) setError(result.error);
                else setSetup(result);
              })
            }
          >
            Set it up
          </Button>
        </div>
      </div>
    );

  return (
    <div className="grid gap-4">
      {setup ? (
        <>
          <p>Scan this with your authenticator app, then type the code it shows.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a generated data image */}
          <img
            src={setup.qr}
            alt="QR code for your authenticator app"
            width={200}
            height={200}
            className="bg-white p-2"
          />
          <p className="text-sm">
            Cannot scan it? Type this key into the app:{" "}
            <code className="block break-all">{setup.secret}</code>
          </p>
        </>
      ) : (
        <p>Type the code from your authenticator app.</p>
      )}
      <ActionForm action={verifyTwoFactor} submit="Continue">
        <input type="hidden" name="factorId" value={id} />
        <Field label="Six-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
      </ActionForm>
    </div>
  );
}
