"use client";

import { useLayoutEffect } from "react";
import { restoreStoredSeason } from "@/lib/season/store";
import { markPreviewAway, markPreviewBack } from "@/lib/season/storage";

/**
 * Keeps the visitor's season (and Festive) on the page. Mounted once, in the
 * root layout: if React has had to draw the page again in the browser, which
 * writes the server's autumn back on <html>, this puts the visitor's season
 * back before the browser paints (restoreStoredSeason in store.ts).
 *
 * It also keeps a preview's visit (docs/seasons.md): as this tab is put away
 * (hidden, left, closed) it notes when (markPreviewAway), and as the visitor
 * comes back to it, a preview whose tab was away longer than VISIT_GAP_MS is
 * over (markPreviewBack) and the page moves to the season outside. A page
 * left open as the season turns (a tab kept for days, or brought back from
 * the back/forward cache, which runs no script) moves on then too. The boot
 * script settles all of it as each page loads.
 */
export function SeasonKeeper() {
  useLayoutEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return markPreviewAway();
      markPreviewBack();
      restoreStoredSeason();
    };
    // On mounting, the season is put back whether or not the tab is on
    // screen: a page loaded in a tab behind the others is put away from the start.
    if (document.visibilityState === "visible") markPreviewBack();
    else markPreviewAway();
    restoreStoredSeason();
    const onHide = () => markPreviewAway();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onVisibility);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onVisibility);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);
  return null;
}
