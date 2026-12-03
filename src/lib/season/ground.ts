/**
 * What lies along the foot of the page where autumn has its leaf piles:
 * a snowdrift, a flower bed, tall summer grass. Drawn in code as a stand-in
 * until the owner's illustrations arrive (GROUND_ART below; docs/seasons.md).
 */

import { seeded } from "./cover";
import type { Season } from "./season";

export const GROUND_WIDTH = 1200;
export const GROUND_HEIGHT = 190;

/**
 * Illustrated ground per season, replacing the drawn stand-in. Each entry
 * takes the place of the autumn piles one for one: `main` wherever
 * "pile of leaves 3.png" is used and `second` for "pile of leaves 2.png"
 * (1024 x 1403, transparent).
 * `main` may list several pictures; the piles take them in turn.
 * Fit each picture to autumn's footprint with scripts/fit-pile.py, so the
 * piles overlap and sit exactly as autumn's do. `solid`
 * draws the piles fully opaque (snow), where autumn's leaves let a little
 * of the page show through. `blend` fades the foot of the piles out across
 * the footer strip, for artwork with a pale base that would otherwise sit
 * on the dark strip as a hard edge. `standing` adds single pieces rising from
 * behind the piles.
 */
/** A single piece standing among the piles (a dandelion): where its foot is,
 *  across the page and up from the bottom of the piles, and how tall it is,
 *  as fractions of the pile strip. */
export interface Standing { src: string; left: string; bottom: string; height: string; flip?: boolean }

export const GROUND_ART: Partial<
  Record<Exclude<Season, "autumn">, { main: string | string[]; second: string; solid?: boolean; blend?: boolean; standing?: Standing[] }>
> = {
  spring: {
    main: ["/seasons/spring/pile-main-1.webp", "/seasons/spring/pile-main-2.webp"],
    second: "/seasons/spring/pile-alt.webp",
    blend: true,
  },
  winter: {
    main: ["/seasons/winter/pile-main-1.webp", "/seasons/winter/pile-main-2.webp"],
    second: "/seasons/winter/pile-alt.webp",
    solid: true,
  },
  summer: {
    main: "/seasons/summer/pile-main-1.webp",
    second: "/seasons/summer/pile-alt.webp",
    blend: true,
    standing: [
      { src: "/seasons/summer/stem-1.webp", left: "12%", bottom: "22%", height: "70%" },
      { src: "/seasons/summer/stem-2.webp", left: "46%", bottom: "20%", height: "62%", flip: true },
      { src: "/seasons/summer/stem-1.webp", left: "71%", bottom: "22%", height: "66%", flip: true },
    ],
  },
};

/** The picture for the pile at `index`, standing in for the autumn picture `autumnSrc`. */
export function groundArtSrc(
  season: Exclude<Season, "autumn">,
  autumnSrc: string,
  index: number,
): string | undefined {
  const art = GROUND_ART[season];
  if (!art) return undefined;
  if (autumnSrc.includes("pile of leaves 2")) return art.second;
  const mains = Array.isArray(art.main) ? art.main : [art.main];
  return mains[index % mains.length];
}

const n = (value: number) => Math.round(value * 10) / 10;

export function drawGround(season: Exclude<Season, "autumn">, ink: string): string {
  const W = GROUND_WIDTH;
  const H = GROUND_HEIGHT;
  const r = seeded(season.length * 7919);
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
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
