/**
 * How one autumn colour becomes its winter, spring or summer counterpart.
 *
 * Every hard-coded colour on the site is a `--k-…` token whose autumn value
 * is the literal it replaced, so autumn cannot drift. The other seasons are
 * derived here from the owner's four colours per season, and written to
 * src/app/season-tokens.css by scripts/season-tokens.ts.
 *
 * The rule: paper stays light and ink stays dark. A colour keeps its role
 * (paper and browns, the orange accent, the deep purple) and its contrast
 * against the page; only its hue and warmth move.
 */

import { clamp } from "@/lib/clamp";

import type { NonAutumnSeason, Season } from "../season";

export type Rgb = [number, number, number];
type Lch = { l: number; c: number; h: number };

export type SeasonPalette = {
  paper: string;
  accent: string;
  deep: string;
  /** Text and the darkest browns. */
  ink: string;
  /** The night sky of the opening and of season changes. */
  night: string;
  /** The strip under the footer. */
  strip: string;
  /** The nav bar once scrolled. */
  nav: string;
  /** The slider's background (right) and the panel on top of it (left). */
  sliderBefore: string;
  sliderAfter: string;
  /**
   * The words and ornaments on the slider's panel, for a panel too dark for
   * dark words to read on. Leave it out to keep autumn's dark words. With
   * it, the wash behind the words is the panel's colour deepened just
   * enough for them to read (`sliderPanel`).
   */
  sliderInk?: string;
  /** How the autumn illustrations are graded until seasonal ones are drawn. */
  grade: string;
};

/** Autumn's anchors: today's site. Used only as the "from" side of the mapping. */
export const AUTUMN = { paper: "#f2e4c4", accent: "#f07820", deep: "#3d1d5c", ink: "#1a0f02" };

export const PALETTES: Record<NonAutumnSeason, SeasonPalette> = {
  // One cold family: paper, ink, nav and night share the night sky's blue-grey
  // hue, so nothing on the page is aged or warm; the red and the evergreen
  // are the only colours in it.
  winter: {
    paper: "#E9EEF0", accent: "#C84B43", deep: "#263832", ink: "#1C2428",
    night: "#151D21", strip: "#151D21", nav: "#F6FCFD",
    sliderBefore: "#263832", sliderAfter: "#C84B43", sliderInk: "#F6FCFD",
    grade: "grayscale(0.85) sepia(0.2) hue-rotate(170deg) saturate(0.9) brightness(1.08) contrast(1.02)",
  },
  spring: {
    paper: "#F6EFE0", accent: "#E57A6D", deep: "#588B54", ink: "#374636",
    night: "#0B0C10", strip: "#16261C", nav: "#F6EFE0",
    sliderBefore: "#374636", sliderAfter: "#E57A6D",
    grade: "hue-rotate(48deg) saturate(0.8) brightness(1.05)",
  },
  summer: {
    paper: "#F3E6CD", accent: "#E47E2C", deep: "#3A6B35", ink: "#1E3320",
    night: "#0E1621", strip: "#0E1621", nav: "#F3E6CD",
    sliderBefore: "#1E3320", sliderAfter: "#E47E2C",
    grade: "hue-rotate(34deg) saturate(1.05) brightness(1.03)",
  },
};

/* ── colour maths (sRGB <-> OKLCH) ───────────────────────────────────────── */

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
}

export function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToLch(rgb: Rgb): Lch {
  const [r, g, b] = rgb.map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

function lchToLinear({ l: L, c, h }: Lch): [number, number, number] {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** OKLCH to sRGB, giving up chroma (never lightness) to stay in gamut. */
function lchToRgb(lch: Lch): Rgb {
  let c = lch.c;
  for (let i = 0; i < 40; i++) {
    const lin = lchToLinear({ ...lch, c });
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) break;
    c *= 0.94;
  }
  return lchToLinear({ ...lch, c }).map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255)) as Rgb;
}

/** WCAG relative luminance and contrast. */
export function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => toLinear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** The colour with this hue and chroma whose luminance is `target`. */
function withLuminance(hue: number, chroma: number, target: number): Rgb {
  let lo = 0;
  let hi = 1;
  let rgb: Rgb = [0, 0, 0];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    rgb = lchToRgb({ l: mid, c: chroma, h: hue });
    if (luminance(rgb) < target) lo = mid;
    else hi = mid;
  }
  return rgb;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpHue = (a: number, b: number, t: number) => (a + ((((b - a) % 360) + 540) % 360 - 180) * t + 360) % 360;

/** Lightness above which a colour is a ground (paper), not ink. */
const GROUND = 0.62;

type Role = "neutral" | "accent" | "deep" | "other";

/** Which part of the palette an autumn colour plays. */
export function roleOf(rgb: Rgb): Role {
  const { l, c, h } = rgbToLch(rgb);
  // A warm white is paper (#fffdf6, #f1ece6): it would read aged on a cold page.
  if (c >= 0.005 && c < 0.012 && l >= GROUND && h >= 35 && h <= 118) return "neutral";
  if (c < 0.012) return "other"; // greys, black, white
  if (h >= 265 && h <= 345) return "deep"; // the purples
  if (h >= 20 && h < 62 && c >= 0.09) return "accent"; // pumpkin and rust
  if (h >= 35 && h <= 118) return "neutral"; // paper, browns, golds
  return "other"; // Notion's greens, blues, reds: left as they are
}

/**
 * An autumn colour in another season. Pure: the same input always gives the
 * same output, so the generated stylesheet can be checked in a test.
 */
export function mapColor(input: Rgb, season: NonAutumnSeason): Rgb {
  const role = roleOf(input);
  if (role === "other") return input;

  const to = PALETTES[season];
  const src = rgbToLch(input);
  const paperA = rgbToLch(hexToRgb(AUTUMN.paper));
  const inkA = rgbToLch(hexToRgb(AUTUMN.ink));
  const paperS = rgbToLch(hexToRgb(to.paper));
  const inkS = rgbToLch(hexToRgb(to.ink));

  let hue: number;
  let chroma: number;
  if (role === "neutral") {
    // Where the colour sits between ink and paper decides its hue and warmth.
    const t = clamp((src.l - inkA.l) / (paperA.l - inkA.l));
    hue = lerpHue(inkS.h, paperS.h, t);
    const ratio = lerp(inkS.c, paperS.c, t) / lerp(inkA.c, paperA.c, t);
    chroma = Math.min(0.13, src.c * ratio);
  } else {
    const fromHex = role === "accent" ? AUTUMN.accent : AUTUMN.deep;
    const toHex = role === "accent" ? to.accent : to.deep;
    const a = rgbToLch(hexToRgb(fromHex));
    const b = rgbToLch(hexToRgb(toHex));
    hue = b.h;
    chroma = src.c * (b.c / a.c);
  }

  if (src.l >= GROUND && role === "accent") {
    // The oranges themselves, not text: as far from this season's accent as
    // they were from autumn's, so autumn's accent becomes the season's own
    // (#f07820 is winter's #C84B43, not a lighter, pinker red).
    const a = rgbToLch(hexToRgb(AUTUMN.accent));
    const b = rgbToLch(hexToRgb(to.accent));
    return lchToRgb({ l: Math.min(0.97, Math.max(0.3, src.l + b.l - a.l)), c: chroma, h: hue });
  }

  if (src.l >= GROUND) {
    // Grounds: as far below this season's paper as they were below autumn's.
    const t = (src.l - GROUND) / (paperA.l - GROUND);
    const l = Math.min(0.995, GROUND + t * (paperS.l - GROUND));
    return lchToRgb({ l, c: chroma, h: hue });
  }

  // Inks: the same contrast against this season's paper as against autumn's,
  // but never darker than the season's own ink.
  const yPaperA = luminance(hexToRgb(AUTUMN.paper));
  const yPaperS = luminance(hexToRgb(to.paper));
  const wanted = ((luminance(input) + 0.05) * (yPaperS + 0.05)) / (yPaperA + 0.05) - 0.05;
  const floor = luminance(hexToRgb(to.ink));
  return withLuminance(hue, chroma, Math.max(floor, wanted));
}

/* ── the slider's panel ──────────────────────────────────────────────────── */

/*
 * How the slider's panel is painted (BeforeAfterSlider.module.css, `.after`
 * and `.ghost`): solid, so the dark world under it never muddies it. The
 * wash (`sliderVeil`) runs the whole height of the panel under its words,
 * easing into the panel's own colour towards the edge, and the world's
 * great letters show through it as a ghost in the paper's colour: faint
 * under the words, stronger beside them.
 */

/** The ghost's strength under the words (`--ghost-under` in the stylesheet). */
export const GHOST_UNDER_WORDS = 0.1;
/** The small label over the words is drawn at 88%. */
export const LABEL_ALPHA = 0.88;
/** The least contrast the panel's words keep: WCAG AA for body text. */
export const PANEL_CONTRAST = 4.5;

/** `top` at `alpha` over `bottom`, blended in sRGB as browsers paint it. */
export function over(top: Rgb, alpha: number, bottom: Rgb): Rgb {
  return top.map((v, i) => v * alpha + bottom[i] * (1 - alpha)) as Rgb;
}

/**
 * Every colour there can be under the slider's words: the wash itself, and
 * the wash with a ghost letter in the paper's colour across it.
 */
export function underWords(veil: Rgb, paper: Rgb): Rgb[] {
  return [veil, over(paper, GHOST_UNDER_WORDS, veil)];
}

/** The contrast of `colour`, drawn at `alpha`, on the worst of what can be
 *  under the slider's words. */
export function panelContrast(colour: Rgb, alpha: number, veil: Rgb, paper: Rgb): number {
  return Math.min(...underWords(veil, paper).map((under) => contrast(over(colour, alpha, under), under)));
}

/** At least AA, with a little room for the rounding of the generated triplets. */
const reads = (colour: Rgb, alpha: number, veil: Rgb, paper: Rgb) =>
  panelContrast(colour, alpha, veil, paper) >= PANEL_CONTRAST + 0.05;

/** `rgb` darkened, its hue and chroma kept, until it reads on the panel.
 *  A colour that already reads comes back as it is. */
function deepenedOn(rgb: Rgb, alpha: number, veil: Rgb, paper: Rgb): Rgb {
  if (reads(rgb, alpha, veil, paper)) return rgb;
  const base = rgbToLch(rgb);
  for (let l = base.l; l > 0; l -= 0.002) {
    const deeper = lchToRgb({ ...base, l });
    if (reads(deeper, alpha, veil, paper)) return deeper;
  }
  throw new Error(`${rgbToHex(rgb)} cannot read on ${rgbToHex(veil)}`);
}

/**
 * The wash behind the slider's words: the owner's panel colour itself, so
 * the panel shows as that colour and not a lighter, pinker one. With
 * `sliderInk` (light words) it is deepened, hue and chroma kept, just far
 * enough for those words to read.
 */
export function sliderVeil(p: SeasonPalette): Rgb {
  const panel = hexToRgb(p.sliderAfter);
  if (!p.sliderInk) return panel;
  const ink = hexToRgb(p.sliderInk);
  const paper = hexToRgb(p.paper);
  const base = rgbToLch(panel);
  for (let l = base.l; l > 0.05; l -= 0.002) {
    const veil = lchToRgb({ ...base, l });
    // the faintest words on it: the label, drawn at 88%
    if (reads(ink, LABEL_ALPHA, veil, paper)) return veil;
  }
  throw new Error(`no veil under ${p.sliderInk} on ${p.sliderAfter} reads`);
}

/** Autumn's title and ornaments on the panel (BeforeAfterSlider.tsx). */
const AUTUMN_TITLE: Rgb = [44, 24, 16];
const AUTUMN_MARK: Rgb = [26, 15, 2];

/** Everything on the slider's panel in a season, as the stylesheet sets it. */
export type SliderPanel = {
  /** The wash behind the words. */
  veil: Rgb;
  /** The words. */
  ink: Rgb;
  /** The large title words. */
  title: Rgb;
  /** The small label over the words and its fleuron, drawn at 88%. */
  label: Rgb;
  /** The flourishes and corner. */
  mark: Rgb;
};

/**
 * The slider's panel in a season other than autumn. The panel is the
 * owner's colour and every word on it reads at AA, ghost letters and all:
 * dark words, with the title in the season's dark brown and the label in
 * the slider's other colour, each darkened only as far as it needs; or,
 * with `sliderInk`, every word and ornament in that colour on a deepened
 * wash.
 */
export function sliderPanel(season: NonAutumnSeason): SliderPanel {
  const p = PALETTES[season];
  const paper = hexToRgb(p.paper);
  const veil = sliderVeil(p);
  if (p.sliderInk) {
    const ink = hexToRgb(p.sliderInk);
    return { veil, ink, title: ink, label: ink, mark: ink };
  }
  return {
    veil,
    ink: [0, 0, 0],
    title: deepenedOn(mapColor(AUTUMN_TITLE, season), 1, veil, paper),
    label: deepenedOn(hexToRgb(p.sliderBefore), LABEL_ALPHA, veil, paper),
    mark: mapColor(AUTUMN_MARK, season),
  };
}

/* ── tokens ──────────────────────────────────────────────────────────────── */

/** `--k-8a3a05` holds a hex colour; `--k-242-228-196` holds "242 228 196" for rgb(… / a). */
export const TOKEN = /--k-(?:[0-9a-f]{6}|\d{1,3}-\d{1,3}-\d{1,3})\b/g;

export function tokenValue(token: string, season: Season): string {
  const name = token.slice(4);
  const triplet = name.includes("-");
  const rgb = triplet ? (name.split("-").map(Number) as Rgb) : hexToRgb(name);
  const out = season === "autumn" ? rgb : mapColor(rgb, season);
  if (triplet) return out.join(" ");
  // Autumn keeps the literal exactly as it was written, minus its case.
  return season === "autumn" ? `#${name}` : rgbToHex(out);
}
