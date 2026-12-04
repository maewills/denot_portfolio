/**
 * What the season picker remembers, in localStorage. Nothing here is sent
 * anywhere, and none of these keys match the prefixes analytics clears
 * (src/lib/analytics/posthog-storage.ts).
 */

import { isSeason, type Season } from "./season";

/** The chosen season: "autumn" | "winter" | "spring" | "summer". */
export const SEASON_KEY = "denot-season";
/** "on" while Festive decorations are switched on; absent otherwise. */
export const FESTIVE_KEY = "denot-decorations";
/**
 * "1" once the opening bookmark has been answered or put away: it does not
 * drop again. "glimpsed" while it has been taken away once before it could
 * be read (its page went moments after it came): it drops once more.
 */
export const ASKED_KEY = "denot-season-asked";
export const GLIMPSED = "glimpsed";

/**
 * Out for less than this when its page goes, the bookmark was taken away
 * before it could be read (ms): unrolling takes 1.1 s, reading it a few
 * more. It is not counted as asked, and drops again on the next load, once.
 */
export const READ_MS = 5000;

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
 * The bookmark was taken away before it could be read. The first time, it
 * is kept for the next page load ("glimpsed"); a second time, it is put away
 * for good, so whatever keeps taking it can never keep bringing it back.
 * Returns whether it drops again.
 */
export function markGlimpsed(): boolean {
  if (read(ASKED_KEY) === GLIMPSED) {
    markAsked();
    return false;
  }
  write(ASKED_KEY, GLIMPSED);
  return true;
}
