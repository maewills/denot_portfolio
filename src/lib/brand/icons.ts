/**
 * The stamp's colours and the home-screen icons, kept apart from the
 * drawing (stamp.ts) so the site's routes can name them without it.
 */

/** The stamp's ink: the site's purple (`--color-purple`, autumn's and the default). */
export const INK = "#3d1d5c";
/** The site's paper (`--color-paper`): under the stamp on icons and the avatar, and its ink when reversed. */
export const PAPER = "#f2e4c4";

/**
 * A maskable icon may be cut to any shape inside the middle 80% of its
 * square, so the stamp keeps inside that (its ring is 94% of its own width).
 * https://web.dev/articles/maskable-icon
 */
export const MASKABLE_FILL = 0.8;

/** How much of a plain home-screen icon the stamp takes up, across; the rest is paper. */
export const ICON_FILL = 0.9;

/** What a home screen or an installed site shows for Denot (src/app/manifest.ts), drawn by `npm run brand`. */
export const HOME_SCREEN_ICONS = [
  { src: "/brand/icon-192.png", size: 192, purpose: "any" },
  { src: "/brand/icon-512.png", size: 512, purpose: "any" },
  { src: "/brand/icon-maskable-512.png", size: 512, purpose: "maskable" },
] as const;
