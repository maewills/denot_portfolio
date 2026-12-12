/**
 * The repo's card (docs/brand.md, "The repo's card"): the picture GitHub
 * shows when the repository is shared, 1280 by 640. It is the home page's
 * first screen in autumn, the site's own season, drawn from the site itself:
 * the hero's landscape under its paper wash, graded as autumn grades it; the
 * site's address, the hero's title and its line under it; the season
 * picker's four glyphs as the nav shows them in autumn; and the bookplate
 * stamp, tilted as the hero presses it. `npm run brand` draws it with the
 * logo files.
 *
 * Its words are outlines, cut by scripts/brand-lettering.py from the Site
 * Copy slots and type in card.json, so the picture never depends on a font.
 * Only words that read the same everywhere go on it: the address, the title
 * and its line. Read on the server only: it reads the landscape and the
 * site's stylesheets from disk.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SEASON_GLYPH } from "@/lib/season/glyphs";
import { SEASONS, type Season } from "@/lib/season/season";
import { HERO_LANDSCAPE } from "@/lib/season/scene/scenery";
import { TOKENS_FILE } from "@/lib/season/tokens/tokens-css";

import cardType from "./card.json";
import lettering from "./lettering.json";
import { stampSvg } from "./stamp";

const ROOT = path.resolve(__dirname, "../../..");

/** GitHub's social preview: 1280 by 640, with everything that matters 40 pixels in from each edge. */
export const CARD = { width: 1280, height: 640, border: 40 } as const;

/** The season the card is painted in: autumn, the site's own (its colours are the default). */
export const CARD_SEASON: Season = "autumn";

/** Where everything sits, in the card's pixels. The words' ink lines up on `left`. */
export const CARD_LAYOUT = {
  left: 104,
  /** The site's address, between two fleurons, as the hero's prehead sits. */
  kicker: { baseline: 137, fleuron: 19, gap: 18 },
  title: { baseline: 330 },
  subtitle: { baseline: 418 },
  /**
   * The picker's glyphs, in its proportions (seasons.css) at 30 pixels for
   * its 17: each 34/17 of a glyph on from the last, and the dot under the
   * season shown 4/17 of one across and 12.5/17 of one below it.
   */
  glyphs: { top: 464, size: 30, step: 60, stroke: 1.5, dot: { size: 7, below: 22 } },
  /** The stamp, its centre and width, tilted as `.bookplate` tilts it on the site. */
  stamp: { x: 1003, y: 315, width: 330, tilt: -9 },
} as const;

/** A glyph for a season not shown, as the picker rests it (`.season-glyph`): ash, faded. */
export const GLYPH_AT_REST = { token: "--color-ash", opacity: 0.62 } as const;

/**
 * The hero's paper wash (Hero.tsx), stop for stop: each stop's colour token,
 * its strength and where it sits. On the site it runs 30% of the screen past
 * the hero's foot, so on the card it runs 30% past the card's.
 */
export const WASH = [
  { token: "--k-242-228-196", alpha: 0.74, at: 0 },
  { token: "--k-232-212-160", alpha: 0.68, at: 0.45 },
  { token: "--k-232-210-155", alpha: 0.82, at: 0.85 },
  { token: "--k-242-228-196", alpha: 0.4, at: 1 },
] as const;
export const WASH_RUNS_ON = 0.3;

/** The haze of the same landscape the hero lays over it, softly graded (Hero.tsx). */
export const HAZE = { opacity: 0.2, focusY: 0.5 } as const;

/** The paper's dots (`body::before`, globals.css): an 18-pixel grid of 1-pixel dots. */
export const DOTS = { every: 18, r: 1, colour: "rgb(26 15 2 / 0.04)" } as const;

type Line = (typeof lettering.card)[keyof typeof cardType];
type Box = { left: number; top: number; right: number; bottom: number };

const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

/** One season's declarations in the generated season stylesheet (season-tokens.css). */
function seasonBlock(css: string, season: Season): string {
  const start = css.indexOf(season === "autumn" ? ":root {" : `:root[data-season="${season}"] {`);
  if (start < 0) throw new Error(`No ${season} in ${TOKENS_FILE}`);
  return css.slice(start, css.indexOf("\n}", start));
}

/** A custom property's value in a block of CSS. */
export function declaration(block: string, name: string): string {
  const match = block.match(new RegExp(`\\n\\s*${name.replace(/[-]/g, "\\-")}:\\s*([^;]+);`));
  if (!match) throw new Error(`No ${name} declared`);
  return match[1].trim();
}

/** What the card is painted with: the hero as the site paints it in the card's season. */
export function cardLook() {
  const season = seasonBlock(read(TOKENS_FILE), CARD_SEASON);
  const theme = read("src/app/globals.css");
  return {
    grade: declaration(season, "--hero-grade"),
    soft: declaration(season, "--hero-grade-soft"),
    wash: WASH.map(({ token, alpha, at }) => ({ rgb: declaration(season, token), alpha, at })),
    /** The hero's prehead: a shade deeper than ash, to read over the leaves. */
    kicker: declaration(season, "--k-5e4426"),
    fleuron: declaration(theme, "--color-pumpkin"),
    title: declaration(theme, "--color-ink"),
    subtitle: declaration(theme, "--color-charcoal"),
    /** The picker: the season shown in its deep colour, with the accent's dot under it; the rest in ash. */
    shown: declaration(season, "--season-deep"),
    dot: declaration(season, "--season-accent"),
    rest: declaration(theme, GLYPH_AT_REST.token),
  };
}

/** The hero's fleuron, as the site draws it: a mask, filled with the pumpkin. */
export function fleuronImage(): string {
  const match = read("src/app/globals.css").match(/--orn-fleuron:\s*url\("(data:image\/svg\+xml,[^"]+)"\)/);
  if (!match) throw new Error("No --orn-fleuron in globals.css");
  return match[1];
}

/** A picker glyph, as SeasonControls draws it, in markup. */
export function glyphMarkup(season: Season): string {
  return renderToStaticMarkup(createElement(Fragment, null, SEASON_GLYPH[season]));
}

/** A line of words, its pen at `x` on its baseline. */
function placed(line: Line, x: number, baseline: number, fill: string): string {
  return `<path transform="translate(${round(x)} ${baseline})" fill="${fill}" d="${line.d}"></path>`;
}

/** The ink's box on the card of a line whose pen starts at `x`. */
function inkBox(line: Line, x: number, baseline: number): Box {
  const [left, top, right, bottom] = line.box;
  return { left: x + left, top: baseline + top, right: x + right, bottom: baseline + bottom };
}

/** A line's tracking in pixels: its type's tracking (em) at its size. */
export function cardTracking(line: keyof typeof cardType): number {
  const spec = cardType[line];
  return spec.tracking * spec.size;
}

/** Where everything lands on the card, for the drawing and for the tests: each part's box. */
export function cardBoxes() {
  const { left, kicker, title, subtitle, glyphs, stamp } = CARD_LAYOUT;
  const k = lettering.card.kicker;
  const capMiddle = kicker.baseline + k.box[1] / 2;
  const fleuronTop = capMiddle - kicker.fleuron / 2;
  const textX = left + kicker.fleuron + kicker.gap;
  // As in the hero's row, the gap after the words follows their last letter's tracking.
  const after = textX + k.advance + cardTracking("kicker") + kicker.gap;
  const titleX = left - lettering.card.title.box[0];
  const subtitleX = left - lettering.card.subtitle.box[0];
  const shown = SEASONS.indexOf(CARD_SEASON);
  const dotX = left + shown * glyphs.step + (glyphs.size - glyphs.dot.size) / 2;
  const dotY = glyphs.top + glyphs.size + glyphs.dot.below;
  // The stamp's outer ring is 95.2 of its 200 from the centre, and round, so the tilt does not move its edge.
  const ring = (stamp.width / 200) * 95.2;
  return {
    kicker: {
      x: textX,
      ink: inkBox(k, textX, kicker.baseline),
      fleurons: [
        { left, top: fleuronTop, right: left + kicker.fleuron, bottom: fleuronTop + kicker.fleuron },
        { left: after, top: fleuronTop, right: after + kicker.fleuron, bottom: fleuronTop + kicker.fleuron },
      ],
    },
    title: { x: titleX, ink: inkBox(lettering.card.title, titleX, title.baseline) },
    subtitle: { x: subtitleX, ink: inkBox(lettering.card.subtitle, subtitleX, subtitle.baseline) },
    glyphs: SEASONS.map((season, i) => {
      const x = left + i * glyphs.step;
      return { season, left: x, top: glyphs.top, right: x + glyphs.size, bottom: glyphs.top + glyphs.size };
    }),
    dot: { left: dotX, top: dotY, right: dotX + glyphs.dot.size, bottom: dotY + glyphs.dot.size },
    stamp: { left: stamp.x - ring, top: stamp.y - ring, right: stamp.x + ring, bottom: stamp.y + ring },
  };
}

/** What the card says, in a line: its title for a screen reader. */
export const CARD_WORDS = `${lettering.card.title.words}: ${lettering.card.subtitle.words} ${lettering.card.kicker.words}`;

/** The landscape as a data address, so the drawing needs nothing but itself. */
function landscape(): string {
  const file = path.join(ROOT, "public", HERO_LANDSCAPE.image);
  return `data:image/webp;base64,${readFileSync(file).toString("base64")}`;
}

/** The landscape's box when it covers the card at this height in it (`background-position: center <focusY>`). */
export function landscapeBox(focusY: number) {
  const scale = Math.max(CARD.width / HERO_LANDSCAPE.width, CARD.height / HERO_LANDSCAPE.height);
  const width = HERO_LANDSCAPE.width * scale;
  const height = HERO_LANDSCAPE.height * scale;
  return { x: (CARD.width - width) / 2, y: (CARD.height - height) * focusY, width, height };
}

/** The inked stamp, its words and all, as the logo draws it, set on the card. */
function stampOnCard(): string {
  const { x, y, width, tilt } = CARD_LAYOUT.stamp;
  const logo = stampSvg({ inked: true });
  const nested = logo.replace(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /, `<svg x="${x - width / 2}" y="${y - width / 2}" width="${width}" height="${width}" `);
  return `<g transform="rotate(${tilt} ${x} ${y})">${nested}</g>`;
}

/** The repo's card, `width` pixels across (and half that high) when a picture is made from it. */
export function cardSvg(width?: number): string {
  const boxes = cardBoxes();
  const look = cardLook();
  const { glyphs, kicker } = CARD_LAYOUT;
  const land = landscapeBox(HERO_LANDSCAPE.focusY);
  const haze = landscapeBox(HAZE.focusY);
  const size = width ? ` width="${width}" height="${width / 2}"` : "";
  const fleuron = (box: Box, flip: boolean) =>
    `<rect x="${round(box.left)}" y="${round(box.top)}" width="${kicker.fleuron}" height="${kicker.fleuron}" fill="${look.fleuron}" mask="url(#fleuron)"${flip ? ` transform="translate(${round(2 * box.left + kicker.fleuron)} 0) scale(-1 1)"` : ""}></rect>`;
  const glyph = ({ season, left, top }: (typeof boxes.glyphs)[number]) => {
    const colour = season === CARD_SEASON ? look.shown : look.rest;
    const faded = season === CARD_SEASON ? "" : ` opacity="${GLYPH_AT_REST.opacity}"`;
    return `<svg x="${left}" y="${top}" width="${glyphs.size}" height="${glyphs.size}" viewBox="0 0 24 24" fill="none" stroke="${colour}" color="${colour}"${faded} stroke-width="${glyphs.stroke}" stroke-linecap="round" stroke-linejoin="round">${glyphMarkup(season)}</svg>`;
  };
  const wash = look.wash.map(({ rgb, alpha, at }) => `<stop offset="${at}" stop-color="rgb(${rgb})" stop-opacity="${alpha}"></stop>`).join("");
  const [one, two] = boxes.kicker.fleurons;
  const { dot } = boxes;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}"${size} role="img"><title>${CARD_WORDS}</title>`,
    "<defs>",
    `<image id="land" href="${landscape()}" width="${round(land.width)}" height="${round(land.height)}" preserveAspectRatio="none"></image>`,
    `<linearGradient id="wash" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${round(CARD.height * (1 + WASH_RUNS_ON))}">${wash}</linearGradient>`,
    `<pattern id="dots" width="${DOTS.every}" height="${DOTS.every}" patternUnits="userSpaceOnUse"><circle cx="${DOTS.every / 2}" cy="${DOTS.every / 2}" r="${DOTS.r}" fill="${DOTS.colour}"></circle></pattern>`,
    // The fleuron is a mask on the site (`.orn-fleuron`): its shape lets the pumpkin through.
    `<mask id="fleuron" maskUnits="userSpaceOnUse" maskContentUnits="objectBoundingBox" style="mask-type: alpha"><image href="${fleuronImage()}" width="1" height="1" preserveAspectRatio="xMidYMid meet"></image></mask>`,
    "</defs>",
    // The hero, layer by layer: paper, the landscape, its haze, the wash, the paper's dots.
    `<rect width="${CARD.width}" height="${CARD.height}" fill="rgb(${look.wash[0].rgb})"></rect>`,
    `<use href="#land" x="${round(land.x)}" y="${round(land.y)}" style="filter: ${look.grade}"></use>`,
    `<use href="#land" x="${round(haze.x)}" y="${round(haze.y)}" opacity="${HAZE.opacity}" style="filter: ${look.soft}"></use>`,
    `<rect width="${CARD.width}" height="${CARD.height}" fill="url(#wash)"></rect>`,
    `<rect width="${CARD.width}" height="${CARD.height}" fill="url(#dots)"></rect>`,
    fleuron(one, false),
    placed(lettering.card.kicker, boxes.kicker.x, kicker.baseline, look.kicker),
    fleuron(two, true),
    placed(lettering.card.title, boxes.title.x, CARD_LAYOUT.title.baseline, look.title),
    placed(lettering.card.subtitle, boxes.subtitle.x, CARD_LAYOUT.subtitle.baseline, look.subtitle),
    ...boxes.glyphs.map(glyph),
    `<circle cx="${round((dot.left + dot.right) / 2)}" cy="${round((dot.top + dot.bottom) / 2)}" r="${glyphs.dot.size / 2}" fill="${look.dot}"></circle>`,
    stampOnCard(),
    "</svg>",
  ].join("");
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
