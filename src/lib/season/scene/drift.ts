/**
 * How long what falls across the home page lasts
 * (src/components/season/SeasonalParticles.tsx, src/components/season/FallingLeaves.tsx).
 *
 * Leaves, snow and blossom fall in two waves, then stop: every piece falls
 * twice and is gone. Snow and blossom fall at many speeds, so their slowest
 * pieces, still on their second fall at WAVES_OVER_MS, fade away then.
 * Summer's dandelion seeds rise for about nine seconds, then fade away: a
 * breath of summer as the page opens, not a swarm that never settles.
 */

import type { Season } from "../season";

/** Summer's dandelion seeds are gone this long after they start. */
export const SEED_DRIFT_MS = 9000;

/** Each falling piece falls this many times (the first wave, and one more), then is gone. */
export const WAVES = 2;

/**
 * Snow and blossom are over by now: whatever is still falling fades away.
 * The leaves' two waves end about then of their own accord (a 5 s stagger,
 * then two falls of 12 to 16 s each).
 */
export const WAVES_OVER_MS = 40_000;

/** By when each season's drift is over, at the latest. */
export const DRIFT_LASTS_MS: Partial<Record<Season, number>> = {
  winter: WAVES_OVER_MS,
  spring: WAVES_OVER_MS,
  summer: SEED_DRIFT_MS,
};

/** The last part of a drift that has an end: the pieces fade out over it. */
export const DRIFT_FADE_MS = 1500;

/**
 * The most one frame may add to a drift's clock. A tab in the background
 * draws no frames, so the time it spends there does not count: a visitor
 * who opens the page in a background tab still sees the seeds.
 */
export const MAX_FRAME_MS = 100;

/** A drift's clock after one more frame, from the last frame's time to this one's. */
export function advance(elapsed: number, last: number, now: number): number {
  return elapsed + Math.min(Math.max(0, now - last), MAX_FRAME_MS);
}

/**
 * How visible a drift is `elapsed` ms in: 1 until its fade begins, then down
 * to 0 at `lasts`. A drift with no end (`lasts` undefined) is always 1.
 */
export function driftOpacity(elapsed: number, lasts?: number, fade: number = DRIFT_FADE_MS): number {
  if (lasts === undefined) return 1;
  if (fade <= 0) return elapsed < lasts ? 1 : 0;
  return Math.min(1, Math.max(0, (lasts - elapsed) / fade));
}
