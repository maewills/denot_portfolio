import { Fraunces, Reenie_Beanie, Ysabeau_Office } from "next/font/google";

/**
 * The site's three typefaces, served from the site itself. `next/font` fetches
 * them from Google Fonts once, at build time, and ships the files with the site
 * (under /_next/static/media), so no visitor's browser ever asks Google for
 * them. Each is exposed as a CSS variable on <html> (layout.tsx), and the
 * theme's tokens in globals.css (--font-display, --font-sans, --font-hand)
 * name the variable first and the family second.
 *
 * Every file a family has is self-hosted, each with its unicode-range, so a
 * name with an accent or a Greek letter is drawn in the family's own letters.
 * `subsets` only says which files are preloaded: the Latin ones nearly every
 * page starts with.
 * Fraunces and Ysabeau Office also get a stand-in on the visitor's own system,
 * resized to their measurements (next/font's `adjustFontFallback`), for the
 * moment before they arrive, so the text does not jump when they swap in.
 */

/** Display: variable, with its optical size and softness axes, roman and
 *  italic. Weights 100 to 900 come with the variable font; the site sets 300 to 900. */
export const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
  display: "swap",
  variable: "--font-fraunces",
});

/** Body and UI: variable, roman and italic. Its weights run 1 to 1000; the
 *  site sets 300 to 700. */
export const ysabeauOffice = Ysabeau_Office({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-ysabeau-office",
});

/** The pencil: only the name inside the cover and the signatures, so it is
 *  fetched on the pages that show them, not preloaded on every page. Its
 *  stand-in is a handwriting face, as in --font-hand, not a resized Arial:
 *  naming the fallback is what keeps Turbopack from adding one of its own. */
export const reenieBeanie = Reenie_Beanie({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["Bradley Hand", "cursive"],
  variable: "--font-reenie-beanie",
});

/** The classes that define the three variables, for <html>. */
export const fontVariables = [fraunces.variable, ysabeauOffice.variable, reenieBeanie.variable].join(" ");
