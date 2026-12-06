"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Words } from "@/lib/copy/words";

const ErrorWordsContext = createContext<Words>({});

/**
 * The error page's words, handed down from the layout. A page that fails
 * (src/app/error.tsx) is drawn in the browser, after the fact, and cannot ask
 * Notion for its words: the layout already has them, so it leaves them here.
 */
export function ErrorWords({ words, children }: { words: Words; children: ReactNode }) {
  return <ErrorWordsContext.Provider value={words}>{children}</ErrorWordsContext.Provider>;
}

export const useErrorWords = (): Words => useContext(ErrorWordsContext);
