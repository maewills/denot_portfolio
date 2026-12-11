"use client";

import { useLayoutEffect } from "react";
import { restoreStoredSeason } from "@/lib/season/store";

/**
 * Keeps the visitor's season (and Festive) on the page. Mounted once, in the
 * root layout: if React has had to draw the page again in the browser, which
 * writes the server's autumn back on <html>, this puts the stored season
 * back before the browser paints (restoreStoredSeason in store.ts).
 *
 * A choice of season holds for the season it was made in, and the site
 * follows the calendar after that (seasonToShow in season.ts). The boot
 * script settles that as each page loads; a page left open as the season
 * turns (a tab kept for days, or brought back from the back/forward cache,
 * which runs no script) is moved on here, as the visitor comes back to it.
 */
export function SeasonKeeper() {
  useLayoutEffect(() => {
    restoreStoredSeason();
    const onShow = () => {
      if (document.visibilityState === "visible") restoreStoredSeason();
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);
  return null;
}
