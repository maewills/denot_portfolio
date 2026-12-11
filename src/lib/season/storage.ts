/**
 * What the site remembers of the seasons: in localStorage, whether the
 * visitor has turned them on, Festive, whether the bookmark has asked and
 * how often the picker's invite has played; in sessionStorage, for this tab
 * only, a season they are previewing. Nothing here is sent anywhere, and none
 * of these keys match the prefixes analytics clears
 * (src/lib/analytics/posthog-storage.ts), so saying no to analytics changes
 * none of it.
 */

import { local, session } from "@/lib/safe-storage";

import { INVITE_TIMES } from "./picker";
import { DEFAULT_SEASON, FOLLOW, follows, isSeason, previewLapsed, seasonOutside, seasonToShow, visitorHemisphere, type Remembered, type Season } from "./season";

/**
 * FOLLOW once the visitor has turned the seasons on, by changing season with
 * the picker or the bookmark's switch: every visit then opens in the season
 * outside. A season's name left here from before previews counts the same
 * (follows in season.ts).
 */
export const SEASON_KEY = "denot-season";
/**
 * The month a season was chosen in, from before previews. Read by nothing,
 * and taken away the next time the visitor changes season.
 */
export const OLD_MONTH_KEY = "denot-season-month";
/** In sessionStorage: the season this tab is previewing. */
export const PREVIEW_KEY = "denot-season-preview";
/**
 * In sessionStorage: when this tab was put away (Date.now()): hidden, left
 * for another page, closed. Taken away as the visitor comes back to it.
 * Away longer than VISIT_GAP_MS, the visit is over and the preview with it
 * (previewLapsed in season.ts).
 */
export const PREVIEW_AWAY_KEY = "denot-season-preview-away";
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
 * How many page loads the picker's invite has played on (picker.ts): at
 * INVITE_TIMES it plays no more. A visitor who finds the picker for
 * themselves (hovers, focuses or presses it) sets it there at once.
 */
export const INVITED_KEY = "denot-season-invited";

/**
 * Out for less than this when its page goes, the bookmark was taken away
 * before it could be read (ms): unrolling takes 1.1 s, reading it a few
 * more. It is not counted as asked, and drops again on the next load, once.
 */
export const READ_MS = 5000;

// Storage blocked, a read finds nothing (a first visit), and a change still
// holds for this page view (src/lib/safe-storage.ts).
const read = local.get;

function write(key: string, value: string | null): void {
  if (value === null) local.remove(key);
  else local.set(key, value);
}

function remembered(): Remembered {
  return { follow: read(SEASON_KEY), preview: session.get(PREVIEW_KEY), previewAway: session.get(PREVIEW_AWAY_KEY) };
}

function forgetPreview(): void {
  session.remove(PREVIEW_KEY);
  session.remove(PREVIEW_AWAY_KEY);
}

/** Whether the visitor has turned the seasons on. */
export function isFollowing(): boolean {
  return follows(read(SEASON_KEY));
}

/**
 * The season to show at `now` (seasonToShow): the preview, the season
 * outside for a visitor following the seasons. Null for a visitor who has
 * never turned them on and is previewing nothing: autumn.
 */
export function readStoredSeason(now: Date = new Date()): Season | null {
  const stored = remembered();
  const previewing = isSeason(stored.preview) && !previewLapsed(stored.previewAway, now);
  if (!previewing && !follows(stored.follow)) return null;
  return seasonToShow(stored, now, visitorHemisphere());
}

/**
 * A change of season, with the picker or the bookmark's switch. It turns the
 * seasons on for good, and previews `season` for the rest of the visit,
 * unless it is the season outside: then there is nothing to preview, and a
 * preview there was is over.
 */
export function writeStoredSeason(season: Season, now: Date = new Date()): void {
  write(SEASON_KEY, FOLLOW);
  write(OLD_MONTH_KEY, null);
  if (season === seasonOutside(now)) return forgetPreview();
  session.remove(PREVIEW_AWAY_KEY);
  session.set(PREVIEW_KEY, season);
}

/**
 * This tab is put away (hidden, left, closed) at `now`, with a preview: its
 * visit goes on until VISIT_GAP_MS from then. Already away, it stays away
 * from when it first went: a tab put away and then closed, long after,
 * does not start its time again.
 */
export function markPreviewAway(now: Date = new Date()): void {
  if (session.get(PREVIEW_KEY) === null || session.get(PREVIEW_AWAY_KEY) !== null) return;
  session.set(PREVIEW_AWAY_KEY, String(now.getTime()));
}

/**
 * The visitor is back on this tab at `now`. A preview whose visit is over
 * (previewLapsed) is forgotten; one still on is on screen again. Returns
 * whether one was forgotten.
 */
export function markPreviewBack(now: Date = new Date()): boolean {
  if (session.get(PREVIEW_KEY) === null) return false;
  if (previewLapsed(session.get(PREVIEW_AWAY_KEY), now)) {
    forgetPreview();
    return true;
  }
  session.remove(PREVIEW_AWAY_KEY);
  return false;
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

/**
 * Whether the opening bookmark is to drop: only to ask a visitor who has not
 * turned the seasons on, and has not answered it or put it away, whether
 * they would like the season outside. In autumn there is nothing to ask: it
 * waits, unasked, for the visitor's first visit in another season.
 */
export function bookmarkDue(now: Date = new Date()): boolean {
  return !wasAsked() && !isFollowing() && seasonOutside(now) !== DEFAULT_SEASON;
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

/** How many page loads the picker's invite has played on; nothing, or nonsense, reads as none. */
export function invitedTimes(): number {
  const times = Number.parseInt(read(INVITED_KEY) ?? "", 10);
  return Number.isFinite(times) && times > 0 ? times : 0;
}

/** The invite has played on this page load. */
export function markInvited(): void {
  write(INVITED_KEY, String(invitedTimes() + 1));
}

/** The visitor has found the picker for themselves: no need to show it them again. */
export function markPickerFound(): void {
  if (invitedTimes() < INVITE_TIMES) write(INVITED_KEY, String(INVITE_TIMES));
}

/**
 * Whether the picker's invite is to play on this page load: only for a
 * visitor who has never changed season, who has not found the picker for
 * themselves or seen the invite INVITE_TIMES times, and never on a load the
 * bookmark drops on (`bookmarkHere`, the home page, while it is due): its
 * leaf and the picker's pulse invite them then.
 */
export function inviteDue(bookmarkHere: boolean, now: Date = new Date()): boolean {
  return !isFollowing() && !(bookmarkHere && bookmarkDue(now)) && invitedTimes() < INVITE_TIMES;
}
