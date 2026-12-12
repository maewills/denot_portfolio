/**
 * The season picker's timing and order (SeasonControls.tsx;
 * docs/seasons.md, "What a visitor sees"): on a phone, how long a turned
 * glyph waits for another tap before its season is chosen; everywhere, the
 * invite, which shows a visitor who has not used the picker that it is
 * there to be used.
 */

import { PROMPT_AFTER_MS } from "./bookmark-stay";
import { SEASONS, type Season } from "./season";

/**
 * On a phone, how long the one glyph, turned by a tap, waits for another
 * before its season is chosen (ms): about as long as the glyph takes to turn
 * in (season-turn-in, 0.38 s, seasons.css), so the season comes as soon as
 * the glyph has settled, and nothing is drawn to wait out. A quick second
 * tap is in time and starts the wait again, so passing winter on the way to
 * spring changes the season once, to spring.
 */
export const TURN_HOLD_MS = 500;

/** The season `by` places after `season` in the picker's order, round again after summer. */
export function nextSeason(season: Season, by = 1): Season {
  const n = SEASONS.length;
  return SEASONS[(((SEASONS.indexOf(season) + by) % n) + n) % n];
}

/** How many page loads the invite plays on, at most; then it keeps still for good. */
export const INVITE_TIMES = 3;

/**
 * When the invite plays (ms after the page loads), the cookie banner
 * answered: once the opening is over, as the bookmark's leaf would fly
 * (bookmark-stay.ts). It never plays on a load the bookmark drops on: the leaf
 * and the picker's pulse are its invite then.
 */
export const INVITE_AFTER_MS = PROMPT_AFTER_MS;

/** How long each of its steps holds (ms). */
export const INVITE_STEP_MS = 260;

/**
 * Its steps, one a season. On a desktop, step `n` lifts and lights the
 * `n`th glyph, the dot under the season shown running along beneath, and
 * the dot goes home after the last. On a phone (`riffleAt`) the one glyph
 * turns, as a tap turns it, through the three seasons a tap would bring and
 * home again.
 */
export const INVITE_STEPS = SEASONS.length;

/** The whole invite, its last step held (ms). */
export const INVITE_MS = INVITE_STEPS * INVITE_STEP_MS;

/** On a phone, the season the one glyph shows at step `step` of the invite: the next three, then `season` again. */
export const riffleAt = (season: Season, step: number): Season => nextSeason(season, step + 1);
