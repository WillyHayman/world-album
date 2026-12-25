"use client";

import { createContext, type ReactNode, useContext, useState } from "react";

const Unsaved = createContext<[boolean, (value: boolean) => void]>([false, () => {}]);

/** Lets the buttons on a card page know that the form below them has unsaved changes. */
export function UnsavedProvider({ children }: { children: ReactNode }) {
  return <Unsaved.Provider value={useState(false)}>{children}</Unsaved.Provider>;
}
export const useUnsaved = () => useContext(Unsaved);
