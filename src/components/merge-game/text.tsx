"use client";

/** The merge game's words (./copy.ts), handed to the cards drawn inside it. */
import { createContext, useContext, type ReactNode } from "react";

import type { MergeText } from "./copy";

const MergeTextContext = createContext<MergeText | null>(null);

export function MergeTextProvider({ text, children }: { text: MergeText; children: ReactNode }) {
  return <MergeTextContext.Provider value={text}>{children}</MergeTextContext.Provider>;
}

/** The game's words, for the cards drawn inside it. */
export function useMergeText(): MergeText {
  const text = useContext(MergeTextContext);
  if (!text) throw new Error("[merge] the game's words were not provided");
  return text;
}
