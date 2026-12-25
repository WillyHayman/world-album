"use client";

import { type ComponentProps, type ReactNode, useActionState, useId } from "react";
import { Button } from "./button";

const box =
  "border-line bg-ground text-ink w-full min-w-0 rounded-[10px] border-2 px-3 py-2 min-h-11 aria-invalid:border-red";

type Shared = { label: string; hint?: string; hideLabel?: boolean };

/** A labelled text field. With `limit`, it counts characters and warns, but never cuts text off. */
export function Field({
  label,
  hint,
  hideLabel,
  limit,
  rows,
  className = "",
  ...props
}: Shared & { limit?: number; rows?: number } & Omit<ComponentProps<"input">, "ref">) {
  const id = useId();
  const length = typeof props.value === "string" ? props.value.trim().length : 0;
  const over = limit !== undefined && length > limit;
  const shared = {
    id,
    className: box,
    "aria-describedby": hint || limit ? `${id}-hint` : undefined,
    "aria-invalid": over || undefined,
  };
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block font-semibold"}>
        {label}
      </label>
      {rows ? (
        <textarea {...(props as ComponentProps<"textarea">)} {...shared} rows={rows} />
      ) : (
        <input {...props} {...shared} />
      )}
      {(hint || limit) && (
        <p id={`${id}-hint`} className={`mt-1 text-sm ${over ? "font-semibold" : "text-soft"}`}>
          {hint} {limit && `${length} of ${limit} characters${over ? ", too long" : ""}`}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  hint,
  hideLabel,
  children,
  className = "",
  ...props
}: Shared & ComponentProps<"select">) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block font-semibold"}>
        {label}
      </label>
      <select {...props} id={id} className={box}>
        {children}
      </select>
      {hint && <p className="text-soft mt-1 text-sm">{hint}</p>}
    </div>
  );
}

/** Announced to screen readers as soon as it appears. */
export function Notice({ tone, children }: { tone: "error" | "done"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`text-night rounded-[10px] px-4 py-3 font-semibold ${tone === "error" ? "bg-rose" : "bg-mint"}`}
    >
      {children}
    </p>
  );
}

type State = { error?: string; done?: true } | null;

/** A form around a server action: shows its error or a confirmation, and blocks double clicks. */
export function ActionForm({
  action,
  submit,
  done = "Saved.",
  children,
  className = "",
}: {
  action: (state: unknown, form: FormData) => Promise<NonNullable<State>>;
  submit: string;
  done?: string;
  children: ReactNode;
  className?: string;
}) {
  const [state, run, busy] = useActionState<State, FormData>(action, null);
  return (
    <form action={run} className={`grid gap-4 ${className}`}>
      {children}
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.done && <Notice tone="done">{done}</Notice>}
      <div>
        <Button type="submit" disabled={busy}>
          {submit}
        </Button>
      </div>
    </form>
  );
}
