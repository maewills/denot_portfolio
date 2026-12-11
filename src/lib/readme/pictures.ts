/**
 * The pictures of the site on the repository's front page (README.md), kept
 * in docs/images. Each is taken from the running site by
 * `npm run readme-images` (scripts/readme-images.ts), so the README shows
 * the site as it is, in Notion's words, rather than a mock-up of it.
 * pictures.test.ts holds the README to this list: every picture it shows is
 * here, on disk, the width given, and described.
 */
import type { Season } from "@/lib/season/season";

/** The window every picture is taken in: a laptop's. */
export const WINDOW = { width: 1440, height: 900 } as const;

/** Pictures are taken at twice the window's pixels, then shrunk to their width. */
export const SCALE = 2;

/** The site they are taken from unless `--url` names another. */
export const LIVE_SITE = "https://denot.app";

/**
 * What is photographed:
 * - `window`: the window as the page opens, after its opening has played;
 * - `book`: the Selected Work section, its heading and the book's first spread;
 * - `chapter`: the Art page's chapter that hangs the most frames.
 */
export type Shot = "window" | "book" | "chapter";

export type ReadmePicture = {
  /** From the repo's root. */
  path: string;
  /** The page it is taken from, as a path on the site. */
  page: string;
  shot: Shot;
  /** The season on screen. Without one, autumn: the site as a first visit sees it. */
  season?: Season;
  /** In pixels: twice what the README shows it at, so it is sharp on a retina screen. */
  width: number;
};

/** GitHub's column is about 900 pixels wide; a picture across it is twice that. */
const FULL = 1800;
/** Two to a row. */
const HALF = 900;

export const README_PICTURES: readonly ReadmePicture[] = [
  { path: "docs/images/home.webp", page: "/", shot: "window", width: FULL },
  { path: "docs/images/season-autumn.webp", page: "/", shot: "window", season: "autumn", width: HALF },
  { path: "docs/images/season-winter.webp", page: "/", shot: "window", season: "winter", width: HALF },
  { path: "docs/images/season-spring.webp", page: "/", shot: "window", season: "spring", width: HALF },
  { path: "docs/images/season-summer.webp", page: "/", shot: "window", season: "summer", width: HALF },
  { path: "docs/images/book.webp", page: "/", shot: "book", width: FULL },
  { path: "docs/images/art-frames.webp", page: "/art", shot: "chapter", width: FULL },
];

/** A picture over this is too heavy for a page people skim. */
export const MAX_BYTES = 400 * 1024;
