/**
 * The pictures that fall in winter, spring and summer, stamped each frame
 * (src/components/season/SeasonalParticles.tsx).
 */

import type { NonAutumnSeason } from "../season";

/**
 * The owner's artwork for what falls, for every season that drifts: `large`
 * for the main pieces (a blossom, a snowball), `small` for the others (a
 * petal, a snowflake). Cut from the sheets in
 * art/seasons/<season>/ by scripts/falling-sprites.py; see docs/seasons.md.
 */
export const FALLING_ART: Record<NonAutumnSeason, { large: string[]; small: string[] }> = {
  spring: {
    large: [1, 2, 3].map((n) => `/seasons/spring/blossom-${n}.webp`),
    small: [1, 2, 3, 4, 5, 6, 7].map((n) => `/seasons/spring/petal-${n}.webp`),
  },
  winter: {
    large: [1, 2, 3, 4].map((n) => `/seasons/winter/snowball-${n}.webp`),
    small: [1, 2, 3, 4].map((n) => `/seasons/winter/snowflake-${n}.webp`),
  },
  // one picture: every seed that rises is the same seed
  summer: {
    large: ["/seasons/summer/seed-1.webp"],
    small: ["/seasons/summer/seed-1.webp"],
  },
};
