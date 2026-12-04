"use client";

import { useLayoutEffect } from "react";
import { restoreStoredSeason } from "@/lib/season/store";

/**
 * Keeps the visitor's season (and Festive) on the page. Mounted once, in the
 * root layout: if React has had to draw the page again in the browser, which
 * writes the server's autumn back on <html>, this puts the stored season
 * back before the browser paints (restoreStoredSeason in store.ts).
 */
export function SeasonKeeper() {
  useLayoutEffect(() => {
    restoreStoredSeason();
  }, []);
  return null;
}
