/**
 * What the season picker remembers, in localStorage. Nothing here is sent
 * anywhere, and none of these keys match the prefixes analytics clears
 * (src/lib/analytics/posthog-storage.ts).
 */

import { local } from "@/lib/safe-storage";

import { isSeason, monthOf, seasonToShow, visitorHemisphere, type Season } from "./season";

/** The chosen season: "autumn" | "winter" | "spring" | "summer". */
export const SEASON_KEY = "denot-season";
/**
 * The month it was chosen in, on the visitor's own clock: "2026-12". The
 * choice holds for the rest of that season; after it, the site follows the
 * calendar (seasonToShow in season.ts). Absent on a choice made before
 * months were stored, in December 2026.
 */
export const CHOSEN_IN_KEY = "denot-season-month";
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

// Storage blocked, a read finds nothing (a first visit), and a choice still
// holds for this page view (src/lib/safe-storage.ts).
const read = local.get;

function write(key: string, value: string | null): void {
  if (value === null) local.remove(key);
  else local.set(key, value);
}

/**
 * The season to show a visitor who has chosen one, at `now`: their choice
 * for the rest of the season they made it in, the season outside their window
 * after that (seasonToShow). Null for a visitor who never chose: autumn.
 */
export function readStoredSeason(now: Date = new Date()): Season | null {
  const choice = read(SEASON_KEY);
  return isSeason(choice) ? seasonToShow(choice, read(CHOSEN_IN_KEY), now, visitorHemisphere()) : null;
}

/** Remembers a choice of season, and the month it was made in. */
export function writeStoredSeason(season: Season, now: Date = new Date()): void {
  write(CHOSEN_IN_KEY, monthOf(now));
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
