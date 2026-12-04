/**
 * Denot's mark: the bookplate stamp ("From the library of Denot · London"),
 * as logo files and as the site's icons (docs/brand.md).
 *
 * Every file is drawn from the stamp on the site itself: the Bookplate's own
 * lines (src/components/ornaments/Ornaments.tsx), rendered here, and its ink
 * filter. Only its words change: the site sets them in live text, and a logo
 * cannot count on the font being there, so they are outlines
 * (lettering.json, from scripts/brand-lettering.py). `npm run brand` writes
 * the files; brand.test.ts fails when one no longer matches the stamp.
 */
import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Bookplate, OrnamentDefs } from "@/components/ornaments/Ornaments";

import { INK, PAPER } from "./icons";
import lettering from "./lettering.json";

export { INK, PAPER };

/** The stamp's own square, as the Bookplate draws it. */
const VIEW = 200;
const CENTRE = VIEW / 2;

/** What the stamp says, in a line: its two arcs of words. */
export const STAMP_WORDS = `${lettering.top.words} ${lettering.bottom.words}`;

/**
 * The Bookplate's drawing, without its words: its rings, the open book and
 * the flowers growing from it, in `currentColor`. Rendered from the
 * component, so the logo is the stamp on the site, line for line.
 */
export function stampDrawing(): { rings: string; art: string } {
  const svg = renderToStaticMarkup(createElement(Bookplate, { top: "", bottom: "" }));
  const inner = svg.match(/^<svg[^>]*viewBox="0 0 200 200"[^>]*>([\s\S]*)<\/svg>$/)?.[1];
  if (!inner) throw new Error("The Bookplate is no longer a 200 by 200 drawing; teach src/lib/brand/stamp.ts its new shape");
  const words = inner.match(/<g[^>]*text-anchor="middle"[^>]*>(?:<text>[\s\S]*?<\/text>)+<\/g>/)?.[0];
  if (!words) throw new Error("The Bookplate's words are no longer one group of text paths; teach src/lib/brand/stamp.ts where they went");
  const drawing = inner.replace(/<defs>[\s\S]*?<\/defs>/, "").replace(words, "");
  const rings = drawing.match(/^(?:<circle cx="100" cy="100"[^>]*><\/circle>)+/)?.[0];
  if (!rings) throw new Error("The Bookplate no longer starts with its rings; teach src/lib/brand/stamp.ts where they went");
  return { rings, art: drawing.slice(rings.length) };
}

/** The rubber-stamp ink filter the site presses its stamps through (`orn-ink`), as `id`. */
export function inkFilter(id = "ink"): string {
  const filter = renderToStaticMarkup(createElement(OrnamentDefs)).match(/<filter id="orn-ink"[\s\S]*?<\/filter>/)?.[0];
  if (!filter) throw new Error("No orn-ink filter in OrnamentDefs");
  return filter.replace('id="orn-ink"', `id="${id}"`);
}

/** The lettering round the stamp, as outlines: one path for each arc. */
export function letteringPaths(): string {
  return `<path d="${lettering.top.d}"></path><path d="${lettering.bottom.d}"></path>`;
}

function inColour(markup: string, ink: string): string {
  return markup.replaceAll("currentColor", ink);
}

function svgOpen(viewBox: string, title: string, size?: number): string {
  const box = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${box} role="img"><title>${title}</title>`;
}

export type StampOptions = {
  /** The ink colour. */
  ink?: string;
  /** Pressed through the site's rubber-stamp ink, as it appears on the site; otherwise clean lines. */
  inked?: boolean;
  /** A square of colour behind it; otherwise transparent. */
  ground?: string;
  /** How much of the square the stamp takes up, across (1: edge to edge). */
  fill?: number;
  /** Width and height in pixels, written on the file; otherwise only the viewBox. */
  size?: number;
};

/** The whole stamp, words and all, upright: the logo. */
export function stampSvg({ ink = INK, inked = false, ground, fill = 1, size }: StampOptions = {}): string {
  const { rings, art } = stampDrawing();
  const stamp = inColour(`${rings}<g fill="currentColor">${letteringPaths()}</g>${art}`, ink);
  // Round the stamp's centre, a square `VIEW / fill` across.
  const side = VIEW / fill;
  const origin = CENTRE - side / 2;
  const viewBox = `${round(origin)} ${round(origin)} ${round(side)} ${round(side)}`;
  return [
    svgOpen(viewBox, STAMP_WORDS, size),
    inked ? `<defs>${inkFilter()}</defs>` : "",
    ground ? `<rect x="${round(origin)}" y="${round(origin)}" width="${round(side)}" height="${round(side)}" fill="${ground}"></rect>` : "",
    inked ? `<g filter="url(#ink)">${stamp}</g>` : stamp,
    "</svg>",
  ].join("");
}

/**
 * The stamp at the size of a browser tab: its words would be a grey blur at
 * 16 pixels, so the icon keeps the seal's ring and what grows inside it, the
 * book and its flowers, drawn larger and bolder, on a disc of paper so it
 * reads on light and dark tab bars alike.
 */
export const MARK = {
  /** The paper disc, and the seal's ring just inside its edge. */
  disc: 99,
  ring: { r: 91, width: 11 },
  /** The book and flowers: scaled about where they sit in the stamp, and moved to the middle. */
  art: { scale: 1.28, centre: { x: 100, y: 94 }, lift: 4 },
  /** Lines this many times the stamp's, so they hold at 16 and 32 pixels. */
  bolder: 2.4,
  /** The petals and pages are washed in ink this strong (the stamp's are about a fifth). */
  wash: 0.42,
} as const;

/** The stamp's speckle: the loose dots and sparkles round the flowers, its last group. */
const SPECKLE = /<g fill="currentColor">(?:<circle[^>]*><\/circle>)+<path[^>]*><\/path><\/g>$/;

/** The favicon's mark: the seal's ring, the book and its flowers, on paper.
 *  The speckle is left off: at tab size it is only grey dust. */
export function markSvg({ size }: { size?: number } = {}): string {
  const { art } = stampDrawing();
  if (!SPECKLE.test(art)) throw new Error("The Bookplate no longer ends with its dots and sparkles; teach src/lib/brand/stamp.ts where they went");
  const { x, y } = MARK.art.centre;
  const bolder = art
    .replace(SPECKLE, "")
    .replace(/stroke-width="([\d.]+)"/g, (_, w: string) => `stroke-width="${round(Number(w) * MARK.bolder)}"`)
    .replace(/fill-opacity="([\d.]+)"/g, `fill-opacity="${MARK.wash}"`);
  const placed = `<g transform="translate(${CENTRE} ${CENTRE + MARK.art.lift}) scale(${MARK.art.scale}) translate(${-x} ${-y})">${bolder}</g>`;
  return [
    svgOpen(`0 0 ${VIEW} ${VIEW}`, STAMP_WORDS, size),
    `<circle cx="${CENTRE}" cy="${CENTRE}" r="${MARK.disc}" fill="${PAPER}"></circle>`,
    `<circle cx="${CENTRE}" cy="${CENTRE}" r="${MARK.ring.r}" fill="none" stroke="${INK}" stroke-width="${MARK.ring.width}"></circle>`,
    inColour(placed, INK),
    "</svg>",
  ].join("");
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** A short hash of what a file was drawn from, to tell when it is stale. */
export function sourceHash(source: string | Buffer): string {
  return createHash("sha256").update(source).digest("hex").slice(0, 16);
}
