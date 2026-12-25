"use client";

import { useLocale } from "next-intl";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SIGNED_IN_HINT } from "@/lib/signed-in-hint";
import type { PlayerState } from "./types";

type Player = {
  /** "none" is a visitor who has not started. "broken" means we could not find out. */
  status: "loading" | "none" | "ready" | "broken";
  state: PlayerState | null;
  refresh: () => Promise<PlayerState | null>;
};

const PlayerContext = createContext<Player>({ status: "loading", state: null, refresh: async () => null });
export const usePlayer = () => useContext(PlayerContext);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [player, setPlayer] = useState<Omit<Player, "refresh">>({ status: "loading", state: null });

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/me?locale=${locale}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error();
      const { player: state } = (await response.json()) as { player: PlayerState | null };
      setPlayer({ status: state ? "ready" : "none", state });
      return state;
    } catch {
      // Keep the last known collection on screen if there is one.
      setPlayer((last) => (last.state ? last : { status: "broken", state: null }));
      return null;
    }
  }, [locale]);

  useEffect(() => {
    async function load() {
      if (document.cookie.includes(`${SIGNED_IN_HINT}=`)) await refresh();
      else setPlayer({ status: "none", state: null });
    }
    void load();
  }, [refresh]);

  // Someone who leaves the tab open overnight finds the new pack when they return.
  const nextPackAt = player.state?.nextPackAt;
  useEffect(() => {
    if (!nextPackAt) return;
    const check = () => {
      if (document.visibilityState === "visible" && Date.now() >= Date.parse(nextPackAt)) void refresh();
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [nextPackAt, refresh]);

  return (
    <PlayerContext.Provider value={useMemo(() => ({ ...player, refresh }), [player, refresh])}>
      {children}
    </PlayerContext.Provider>
  );
}
