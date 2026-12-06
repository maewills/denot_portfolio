/**
 * What lies along the foot of the page where autumn has its leaf piles:
 * a snowdrift, a flower bed, tall summer grass. Drawn in code as a stand-in
 * until the owner's illustrations arrive (GROUND_ART below; docs/seasons.md).
 */

import { sceneRandom } from "./cover";
import { SEASONS, type Season } from "../season";
import { madeHere, type Markup } from "@/lib/html/markup";

export const GROUND_WIDTH = 1200;
export const GROUND_HEIGHT = 190;

/**
 * Illustrated ground per season, replacing the drawn stand-in. Each entry
 * takes the place of the autumn piles one for one: `main` wherever
 * "seasons/autumn/pile-main.png" is used and `second` for "seasons/autumn/pile-alt.png"
 * (1024 x 1403, transparent); with no `second`, `main` stands in for both.
 * `main` may list several pictures; the piles take them in turn. With no
 * `main` the season has no piles: its tufts are its ground (summer).
 * Fit each picture to autumn's footprint with scripts/fit-pile.py, so the
 * piles overlap and sit exactly as autumn's do. `solid`
 * draws the piles fully opaque (spring's and winter's), where
 * autumn's leaves let a little of the page show through. `standing` adds single pieces rising from
 * behind the grass (summer's dandelion clocks). `behind` adds pieces placed by hand behind the piles, set
 * higher, to fill whatever lies in front of them (summer's thick grass, a
 * back row the clocks stand in). `front` adds low pieces in front of the
 * piles, along the very foot, where they overlap the footer strip (summer's
 * tufts of grass). `glow` adds a soft light behind all of them, and a halo
 * round each standing piece (summer's evening light behind the grass and the
 * clocks). `standing`, `behind`, `front` and `glow` each have one for a
 * desktop (768 px and wider) and one for a phone.
 */
/** A single piece standing in the grass (a dandelion clock): where its left
 *  edge is, as a fraction of the page; how far its foot is above the bottom
 *  of the pile strip; how tall it is, as any CSS length (a part in vw grows
 *  it with the tufts, which are sized by the page's width, a part in px keeps
 *  it from shrinking to nothing); whether it is mirrored; and how far it
 *  leans, in degrees, about its foot. */
export interface Standing { src: string; left: string; bottom: string; height: string; flip?: boolean; tilt?: number }

/** A piece placed by hand behind or in front of the piles (a tuft of grass):
 *  where its left edge is and how wide it is, as fractions of the page, and
 *  how far its foot is above the bottom of the pile strip, in px (negative
 *  reaches further down over the footer). */
export interface Tuft { src: string; left: string; width: string; bottom: number; flip?: boolean }

/** One row of pieces for a desktop, one for a phone. */
export interface Tufts { desktop: Tuft[]; mobile: Tuft[] }

/** Where the ground sits in the page's stack: over the page's sections and
 *  the footer strip it spills onto (20, UnderLeafSection.tsx), under all that
 *  floats over the page: the Festive bat (35) and bulb (40, seasons.css), any
 *  pop-up (40) and the nav with its phone menu and bookmark (50, Nav.tsx). */
export const GROUND_LAYER = 30;

/** The strip the ground stands in, along the foot of the page (Footer.tsx):
 *  how tall it is, in px, and how far its foot reaches below the top of the
 *  footer strip, so the ground overlaps the footer's edge. */
export const PILE_STRIP = {
  desktop: { height: 160, overFooter: 40 },
  mobile: { height: 100, overFooter: 50 },
} as const;

/** A soft light behind the ground: how tall it is, and how wide a halo it
 *  casts round each standing piece, as any CSS length. Both grow with the
 *  page's width, as the grass and the clocks do, so it looks the same on a
 *  phone and on any desktop. Its foot is on the top of the footer strip,
 *  PILE_STRIP.overFooter above the pile strip's, so nothing glows on the
 *  footer. Brightest at its foot, it fades to nothing at its top
 *  (seasons.css, .season-ground-glow). */
export interface Glow { height: string; halo: string }

interface GroundArt {
  main?: string | string[];
  second?: string;
  solid?: boolean;
  standing?: { desktop: Standing[]; mobile: Standing[] };
  behind?: Tufts;
  front?: Tufts;
  glow?: { desktop: Glow; mobile: Glow };
}

const THICK = "/seasons/summer/front-thick.webp";
const SPARSE = "/seasons/summer/front-sparse.webp";
// the owner's deeper, olive tufts with a solid foot, for the very front
const TUFT_1 = "/seasons/summer/front-tuft-1.webp";
const TUFT_2 = "/seasons/summer/front-tuft-2.webp";
// one whole dandelion clock, alone and with two seeds drifting off it (the
// half-blown one, art/seasons/summer/stem-half.png, looked cut off)
const CLOCK = "/seasons/summer/stem-1.webp";
const SEEDS = "/seasons/summer/stem-seeds.webp";
// How tall the clocks are, standing on the bottom of the pile strip. The
// grass they stand in is sized by the page's width while the strip is a fixed
// 160 px (100 px on a phone): the row behind reaches 30 px + 7.7vw above the
// strip's foot on a desktop, 34 px + 14.8vw on a phone, its tips thinning to
// nothing over the top fifth. A clock's head is its top quarter.
// The closing words sit in a section as tall as the window, centred, so how
// far down they come depends on the window: at 1024 x 600 they reach into the
// grass itself. Under them (`nestled`) a clock never stands taller than the
// grass, its head among the tips, so it covers nothing the grass does not, in
// any window. Right of them the clocks stand a head or so clear.
const CLOCK_HEIGHT = {
  nestled: { bottom: "14%", height: "calc(6px + 7.6vw)" },
  mid: { bottom: "16%", height: "calc(12px + 8.2vw)" },
  tall: { bottom: "18%", height: "calc(16px + 8.8vw)" },
  phoneNestled: { bottom: "22%", height: "calc(10px + 14.5vw)" },
  phoneTall: { bottom: "26%", height: "calc(22px + 16vw)" },
};

export const GROUND_ART: Partial<Record<Exclude<Season, "autumn">, GroundArt>> = {
  spring: {
    // the two heaps with a clean foot, taken in turn
    main: ["/seasons/spring/pile-main-1.webp", "/seasons/spring/pile-alt.webp"],
    second: "/seasons/spring/pile-alt.webp",
    // pale petals let the dark footer show through unless they are opaque
    solid: true,
  },
  winter: {
    main: ["/seasons/winter/pile-main-1.webp", "/seasons/winter/pile-main-2.webp"],
    second: "/seasons/winter/pile-alt.webp",
    solid: true,
  },
  summer: {
    // No piles: the clump of grass and dandelion clocks packed four clocks
    // into one spot and, overlapping, made the foot crowded. The tufts behind
    // and in front are its ground, and single clocks stand sparsely in it
    // across the whole width (CLOCK_HEIGHT).
    standing: {
      desktop: [
        // under the words, which reach 38 % to 44 % across
        { src: SEEDS, left: "2.5%", ...CLOCK_HEIGHT.nestled, tilt: -4 },
        { src: CLOCK, left: "12%", ...CLOCK_HEIGHT.nestled, flip: true, tilt: 3 },
        { src: CLOCK, left: "16.5%", ...CLOCK_HEIGHT.nestled, tilt: -7 },
        { src: SEEDS, left: "26%", ...CLOCK_HEIGHT.nestled, tilt: 2 },
        { src: CLOCK, left: "37.5%", ...CLOCK_HEIGHT.nestled, flip: true, tilt: -3 },
        // over the picture
        { src: CLOCK, left: "49%", ...CLOCK_HEIGHT.tall, tilt: 4 },
        { src: SEEDS, left: "59%", ...CLOCK_HEIGHT.mid, flip: true, tilt: -2 },
        { src: CLOCK, left: "67.5%", ...CLOCK_HEIGHT.mid, tilt: 6 },
        { src: CLOCK, left: "72%", ...CLOCK_HEIGHT.tall, flip: true, tilt: -4 },
        { src: CLOCK, left: "83%", ...CLOCK_HEIGHT.mid, tilt: 2 },
        { src: SEEDS, left: "93%", ...CLOCK_HEIGHT.tall, flip: true, tilt: -5 },
      ],
      mobile: [
        // under the words, which reach 51 % to 66 % across
        { src: CLOCK, left: "4%", ...CLOCK_HEIGHT.phoneNestled, tilt: -3 },
        { src: SEEDS, left: "25%", ...CLOCK_HEIGHT.phoneNestled, tilt: 3 },
        { src: CLOCK, left: "46%", ...CLOCK_HEIGHT.phoneNestled, flip: true, tilt: -5 },
        // over the picture
        { src: CLOCK, left: "69%", ...CLOCK_HEIGHT.phoneTall, tilt: 4 },
        { src: SEEDS, left: "87%", ...CLOCK_HEIGHT.phoneTall, flip: true, tilt: -2 },
      ],
    },
    // thick tufts behind, edge to edge and set higher than the front rows, so
    // the page never shows between the blades, while the clocks' heads stand
    // clear above
    behind: {
      desktop: [
        { src: THICK, left: "-8%", width: "26%", bottom: 30 },
        { src: THICK, left: "12%", width: "26%", bottom: 36, flip: true },
        { src: THICK, left: "32%", width: "26%", bottom: 30 },
        { src: THICK, left: "52%", width: "26%", bottom: 36, flip: true },
        { src: THICK, left: "72%", width: "26%", bottom: 30 },
        { src: THICK, left: "92%", width: "26%", bottom: 36, flip: true },
      ],
      mobile: [
        { src: THICK, left: "-24%", width: "50%", bottom: 34 },
        { src: THICK, left: "8%", width: "50%", bottom: 38, flip: true },
        { src: THICK, left: "40%", width: "50%", bottom: 34 },
        { src: THICK, left: "72%", width: "50%", bottom: 38, flip: true },
      ],
    },
    // two rows of thick tufts edge to edge, overlapping, so the footer's edge
    // never shows between them; between the two, a row of the deeper olive
    // tufts, their feet hidden, their blades rising through for depth; a few
    // loose blades over the joins
    front: {
      desktop: [
        // a row set a little higher and half a tuft across, behind the front one
        { src: THICK, left: "-14%", width: "24%", bottom: 16, flip: true },
        { src: THICK, left: "4%", width: "24%", bottom: 20 },
        { src: THICK, left: "22%", width: "24%", bottom: 16, flip: true },
        { src: THICK, left: "40%", width: "24%", bottom: 20 },
        { src: THICK, left: "58%", width: "24%", bottom: 16, flip: true },
        { src: THICK, left: "76%", width: "24%", bottom: 20 },
        { src: THICK, left: "93%", width: "24%", bottom: 16, flip: true },
        { src: TUFT_1, left: "-5%", width: "14%", bottom: 8 },
        { src: TUFT_2, left: "6%", width: "12%", bottom: 12, flip: true },
        { src: TUFT_1, left: "16%", width: "13%", bottom: 6, flip: true },
        { src: TUFT_2, left: "27%", width: "12%", bottom: 10 },
        { src: TUFT_1, left: "37%", width: "14%", bottom: 7 },
        { src: TUFT_2, left: "49%", width: "12%", bottom: 12, flip: true },
        { src: TUFT_1, left: "59%", width: "13%", bottom: 6, flip: true },
        { src: TUFT_2, left: "70%", width: "12%", bottom: 10 },
        { src: TUFT_1, left: "80%", width: "14%", bottom: 8 },
        { src: TUFT_2, left: "92%", width: "12%", bottom: 12, flip: true },
        { src: THICK, left: "-6%", width: "25%", bottom: -4 },
        { src: THICK, left: "13%", width: "23%", bottom: 0, flip: true },
        { src: THICK, left: "30%", width: "25%", bottom: -6 },
        { src: THICK, left: "49%", width: "23%", bottom: -2, flip: true },
        { src: THICK, left: "66%", width: "25%", bottom: -5 },
        { src: THICK, left: "84%", width: "24%", bottom: 0, flip: true },
        { src: SPARSE, left: "8%", width: "13%", bottom: -8 },
        { src: SPARSE, left: "42%", width: "12%", bottom: -10, flip: true },
        { src: SPARSE, left: "77%", width: "13%", bottom: -8 },
      ],
      mobile: [
        { src: THICK, left: "-30%", width: "54%", bottom: 22, flip: true },
        { src: THICK, left: "8%", width: "54%", bottom: 26 },
        { src: THICK, left: "46%", width: "54%", bottom: 22, flip: true },
        { src: THICK, left: "84%", width: "54%", bottom: 26 },
        { src: TUFT_1, left: "-10%", width: "32%", bottom: 8 },
        { src: TUFT_2, left: "14%", width: "28%", bottom: 12, flip: true },
        { src: TUFT_1, left: "36%", width: "30%", bottom: 6, flip: true },
        { src: TUFT_2, left: "60%", width: "28%", bottom: 10 },
        { src: TUFT_1, left: "82%", width: "30%", bottom: 8 },
        { src: THICK, left: "-12%", width: "56%", bottom: -4 },
        { src: THICK, left: "28%", width: "52%", bottom: 0, flip: true },
        { src: THICK, left: "62%", width: "56%", bottom: -4 },
        { src: SPARSE, left: "18%", width: "28%", bottom: -8 },
        { src: SPARSE, left: "58%", width: "26%", bottom: -8, flip: true },
      ],
    },
    // warm evening light behind the grass and the clocks, brightest down
    // among the blades. The grass's tips stand 7.71vw - 4px above the
    // footer's edge on a desktop and 14.83vw - 12px on a phone (the row
    // behind: its highest foot plus a thick tuft's height, 0.297 of its
    // width), and the light is two and a half times that, so the tips sit
    // two fifths of the way up it at every width, on a phone and a desktop
    // alike: as much of it shows above the grass on a wide screen as on a
    // narrow one. The halo is some two fifths of a clock's head across (a
    // head is a quarter of the clock: 3px + 2vw on a desktop, 4px + 3.8vw on
    // a phone).
    glow: {
      desktop: { height: "calc(19.3vw - 10px)", halo: "calc(1px + 0.8vw)" },
      mobile: { height: "calc(37vw - 30px)", halo: "calc(1px + 1.5vw)" },
    },
  },
};

/** The seasons with illustrated ground, each with its art, in the seasons' order. */
export const GROUND_ART_SEASONS: readonly (readonly [Exclude<Season, "autumn">, GroundArt])[] = SEASONS.flatMap((season) => {
  if (season === "autumn") return [];
  const art = GROUND_ART[season];
  return art ? [[season, art] as const] : [];
});

/** A box on screen, in px. */
export interface Box { left: number; right: number; top: number; bottom: number }

/**
 * The glow lies in front of the page above the foot, so it would lie over any
 * words low enough to reach into it (the home page's closing words do, in a
 * window of a laptop's height; a page's last lines can, on a wide screen).
 * Given the glow's box and the boxes of the lines of words that must stay
 * clear of it (`data-ground-clear`), returns the stretch across the glow they
 * span, from its left edge, and how high the light may rise there, from its
 * foot: to the foot of the lowest line in it, and no higher. Null when no
 * line reaches into the glow.
 */
export function glowClearance(glow: Box, lines: Box[]): { left: number; right: number; height: number } | null {
  const inside = lines.filter(
    (line) => line.right > line.left && line.right > glow.left && line.left < glow.right && line.bottom > glow.top && line.top < glow.bottom,
  );
  if (!inside.length) return null;
  return {
    left: Math.floor(Math.min(...inside.map((line) => line.left)) - glow.left),
    right: Math.ceil(Math.max(...inside.map((line) => line.right)) - glow.left),
    height: Math.max(0, Math.floor(glow.bottom - Math.max(...inside.map((line) => line.bottom)))),
  };
}

/**
 * The ground is drawn over the nav, which is fixed along the top of the
 * window: scrolled to the very foot of a page in a short window, the glow
 * would rise behind it. How tall the glow may be, in px, so that even then
 * its top stays `gap` px below the nav's bar. `height` is the window's,
 * `scrollHeight` the page's, `foot` where the glow's foot is on the page and
 * `bar` where the bar's lower edge is in the window.
 */
export function glowCeiling({ height, scrollHeight, foot, bar }: { height: number; scrollHeight: number; foot: number; bar: number }, gap = 8): number {
  // where the foot comes to in the window, scrolled as far down as the page goes
  const lowest = height - (Math.max(scrollHeight, height) - foot);
  return Math.max(0, Math.floor(lowest - bar - gap));
}

/** The picture for the pile at `index`, standing in for the autumn picture `autumnSrc`. */
export function groundArtSrc(
  season: Exclude<Season, "autumn">,
  autumnSrc: string,
  index: number,
): string | undefined {
  const art = GROUND_ART[season];
  if (!art?.main) return undefined;
  if (art.second && autumnSrc.includes("pile-alt")) return art.second;
  const mains = Array.isArray(art.main) ? art.main : [art.main];
  return mains[index % mains.length];
}

const n = (value: number) => Math.round(value * 10) / 10;

/** The ground's markup: shapes from the code's own numbers, in `ink` (a palette's). */
export function drawGround(season: Exclude<Season, "autumn">, ink: string): Markup {
  const W = GROUND_WIDTH;
  const H = GROUND_HEIGHT;
  const r = sceneRandom(season.length * 7919);
  let s = "";

  if (season === "winter") {
    let d = `M0 ${H}`;
    for (let x = 0; x <= W; x += 150) {
      const top = n(100 + r() * 50);
      d += ` C${x + 40} ${top},${x + 110} ${top},${x + 150} ${n(135 + r() * 25)}`;
    }
    d += ` L${W} ${H} Z`;
    s += `<path d="${d}" fill="#fbf7ef" stroke="${ink}" stroke-opacity=".3" stroke-width="1.2"/>`;
    for (let i = 0; i < 26; i++) {
      s += `<path d="M${n(r() * W)} ${n(135 + r() * 45)} q${n(14 + r() * 20)} -6 ${n(30 + r() * 30)} 0" fill="none" stroke="#a9b3b0" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>`;
    }
  } else {
    const tall = season === "summer";
    const dark = tall ? "#6f8246" : "#7d9a5a";
    const light = tall ? "#b9a653" : "#a9c08a";
    for (let j = 0; j < (tall ? 420 : 300); j++) {
      const x = r() * W;
      const h = tall ? 40 + r() * 95 : 18 + r() * 46;
      const lean = (r() - 0.5) * (tall ? 46 : 26);
      s += `<path d="M${n(x)} ${H} q${n(lean * 0.2)} ${n(-h * 0.6)} ${n(lean)} ${n(-h)}" fill="none" stroke="${r() > 0.45 ? dark : light}" stroke-width="${n(1 + r() * 1.6)}" stroke-linecap="round"/>`;
      // seed heads on some of the summer grass
      if (tall && r() > 0.86) {
        s += `<ellipse cx="${n(x + lean)}" cy="${n(H - h - 5)}" rx="2.6" ry="8" fill="#E8A43C" stroke="${ink}" stroke-opacity=".35" stroke-width=".6" transform="rotate(${n(lean * 0.7)} ${n(x + lean)} ${n(H - h)})"/>`;
      }
    }
    if (!tall) {
      for (let k = 0; k < 46; k++) {
        const x = r() * W;
        const y = H - 22 - r() * 48;
        const colour = ["#f4c9c2", "#fff6dc", "#c9b6dc", "#E57A6D"][Math.floor(r() * 4)];
        s += `<path d="M${n(x)} ${H} L${n(x)} ${n(y)}" stroke="${dark}" stroke-width="1.2"/>`;
        for (let p = 0; p < 5; p++) {
          const a = p * 1.2566;
          s += `<circle cx="${n(x + Math.cos(a) * 4.2)}" cy="${n(y + Math.sin(a) * 4.2)}" r="3.3" fill="${colour}" stroke="${ink}" stroke-opacity=".3" stroke-width=".5"/>`;
        }
        s += `<circle cx="${n(x)}" cy="${n(y)}" r="2" fill="#e9b93c"/>`;
      }
    }
  }
  return madeHere(`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`);
}
