"use client";

import { useState, useTransition } from "react";
import type { Result } from "./actions";

/** Runs a server action, keeps its error, and says when it is busy. */
export function useAction() {
  const [error, setError] = useState<string>();
  const [busy, start] = useTransition();
  const run = (action: () => Promise<Result>, done?: () => void) =>
    start(async () => {
      try {
        const result = await action();
        setError(result.error);
        if (result.error === undefined) done?.();
      } catch {
        setError("The connection failed. Your changes are still here, so please try again.");
      }
    });
  return { run, busy, error };
}
