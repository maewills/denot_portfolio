/**
 * What the season picker remembers, in localStorage, and the one thing the
 * opening bookmark carries across a reload, in sessionStorage. Nothing here
 * is sent anywhere, and none of these keys match the prefixes analytics
 * clears (src/lib/analytics/posthog-storage.ts).
 */

import { isSeason, type Season } from "./season";

/** The chosen season: "autumn" | "winter" | "spring" | "summer". */
export const SEASON_KEY = "denot-season";
/** "on" while Festive decorations are switched on; absent otherwise. */
export const FESTIVE_KEY = "denot-decorations";
/** "1" once the opening prompt has been answered or closed. */
export const ASKED_KEY = "denot-season-asked";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // storage blocked: behave as a first visit
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // storage blocked: the choice still holds for this page view
  }
}

export function readStoredSeason(): Season | null {
  const value = read(SEASON_KEY);
  return isSeason(value) ? value : null;
}

export function writeStoredSeason(season: Season): void {
  write(SEASON_KEY, season);
}

export function readFestive(): boolean {
  return read(FESTIVE_KEY) === "on";
}

export function writeFestive(on: boolean): void {
  write(FESTIVE_KEY, on ? "on" : null);
}

export function wasAsked(): boolean {
  return read(ASKED_KEY) === "1";
}

export function markAsked(): void {
  write(ASKED_KEY, "1");
}

/**
 * In sessionStorage, "1" while the opening bookmark is out across a reload
 * that a change of season started (the home page starting again), until it
 * is back on the new page. Kept for this tab only.
 */
export const BOOKMARK_HELD_KEY = "denot-season-bookmark-held";

/** The page is starting again with the bookmark out: it is to stay out. */
export function holdBookmark(): void {
  try {
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
  } catch {
    // storage blocked: it is shown afresh, as on a first visit
  }
}

export function bookmarkHeld(): boolean {
  try {
    return window.sessionStorage.getItem(BOOKMARK_HELD_KEY) === "1";
  } catch {
    return false;
  }
}

export function releaseBookmark(): void {
  try {
    window.sessionStorage.removeItem(BOOKMARK_HELD_KEY);
  } catch {
    // storage blocked: nothing was held
  }
}
