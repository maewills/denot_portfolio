/**
 * The Experience Design slider's words stand clear of the season's ground
 * (Footer.tsx), which rises over the foot of its panel. The stylesheet says
 * how high the ground rises (`--ground-rise`, BeforeAfterSlider.module.css),
 * centres the words in the panel above it, and grows the panel where the
 * window is too short for both. Here that height is worked out from the
 * pictures themselves, as the footer draws them under the words, in every
 * season, at every width from a small phone to a wide desktop.
 */
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { PILE_STRIP } from "@/lib/season/scene/ground";
import { media, rule, stylesheet } from "@/test/css";

const screen = vi.hoisted(() => ({ mobile: false }));
vi.mock("@/lib/browser/use-is-mobile", () => ({ useIsMobile: () => screen.mobile }));
vi.mock("@/components/season/GroundGlow", () => ({ GroundGlow: () => null }));

import { Footer } from "@/components/chrome/Footer";

const SHEET = "src/components/home/BeforeAfterSlider.module.css";
const sheet = stylesheet(SHEET);
const phone = media(sheet, "(max-width: 767px)");

/** The value of a custom property, its white space made one space. */
const flat = (value: string) => value.replace(/\s+/g, " ").trim();

/** A length in the stylesheet (px, vw, calc() and max() of them), in px in a window `width` wide. */
function px(length: string, width: number): number {
  const js = flat(length)
    .replace(/calc\(/g, "(")
    .replace(/max\(/g, "Math.max(")
    .replace(/(-?[\d.]+)vw/g, (_, n: string) => `(${n} * ${width / 100})`)
    .replace(/(-?[\d.]+)px/g, "$1");
  if (!/^[\d\s.+\-*/(),]+$/.test(js.replace(/Math\.max/g, ""))) throw new Error(`not a length this test reads: ${length}`);
  return Function(`return ${js}`)() as number;
}

/** How high each column of a picture is drawn, from its foot, as a share
 *  of the picture's width: the highest pixel in it more than faintly opaque. */
const ink = new Map<string, Float64Array>();
async function measure(src: string) {
  if (ink.has(src)) return;
  const { data, info } = await sharp(join("public", src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const heights = new Float64Array(info.width);
  for (let x = 0; x < info.width; x++) {
    for (let y = 0; y < info.height; y++) {
      if (data[(y * info.width + x) * 4 + 3] > 40) {
        heights[x] = (info.height - y) / info.width;
        break;
      }
    }
  }
  ink.set(src, heights);
}

/** How high a picture `share` of the page wide, its left edge at `left`
 *  (shares of the page's width), is drawn on the page left of `under`, as
 *  a share of the page's width. Both scale with the page, so which of its
 *  columns lie there is the same at every width. */
function drawnUnder(src: string, left: number, share: number, flip: boolean, under: number): number {
  const heights = ink.get(src)!;
  let most = 0;
  heights.forEach((height, x) => {
    const across = (flip ? heights.length - 1 - x : x) + 0.5;
    const at = left + (share * across) / heights.length;
    if (at >= 0 && at <= under) most = Math.max(most, height);
  });
  return share * most;
}

type Piece = { src: string; where: string; left: number; reach: (width: number) => number };

/** Every piece of ground the footer draws whose left edge is under the
 *  words' column (`under`, a share of the width), and how high its drawing
 *  reaches above the footer's top in a window of a given width. The clocks
 *  standing in summer's grass are left out: under the words they are never
 *  taller than the grass (e2e/seasons-picker.spec.ts). */
function groundUnderWords(mobile: boolean, under: number): Piece[] {
  screen.mobile = mobile;
  const footer = new DOMParser().parseFromString(renderToStaticMarkup(<Footer />), "text/html").querySelector("footer")!;
  const over = PILE_STRIP[mobile ? "mobile" : "desktop"].overFooter;
  const pieces: Piece[] = [];
  for (const img of footer.querySelectorAll<HTMLImageElement>("img:not(.season-ground-standing)")) {
    const season = img.closest("[data-ground]")?.getAttribute("data-ground") ?? "autumn";
    const src = img.getAttribute("src")!;
    const left = parseFloat(img.style.left) / 100;
    if (left >= under) continue;
    const bottom = parseFloat(img.style.bottom);
    const where = `${season} ${src} at ${img.style.left}`;
    if (img.style.width.endsWith("%")) {
      // drawn a share of the page wide, its height following
      const share = parseFloat(img.style.width) / 100;
      const flip = img.style.transform.includes("scaleX(-1)");
      pieces.push({ src, where, left, reach: (width) => bottom + width * drawnUnder(src, left, share, flip, under) - over });
    } else {
      // a leaf, a fixed size and turned: its box's corners reach up to half its diagonal past its middle
      const size = parseFloat(img.style.width);
      pieces.push({ src, where, left, reach: () => bottom + size / 2 + (size * Math.SQRT2) / 2 - over });
    }
  }
  return pieces;
}

const DESKTOP_WIDTHS = Array.from({ length: 29 }, (_, i) => 768 + i * 64);
const PHONE_WIDTHS = Array.from({ length: 15 }, (_, i) => 320 + i * 32);
/** How far across the words may reach, as a share of the width: their
 *  column's widest (.words), and its left edge, 2rem in on a desktop and 1rem
 *  on a phone, which is at most a twentieth of the narrowest window. */
const reach = (scope: typeof sheet) => parseFloat(rule(scope, ".words")["max-width"]) / 100 + 0.05;

describe("the ground under the slider's words", () => {
  let desktop: Piece[];
  let mobile: Piece[];
  beforeAll(async () => {
    desktop = groundUnderWords(false, reach(sheet));
    mobile = groundUnderWords(true, reach(phone));
    await Promise.all([...desktop, ...mobile].map((piece) => measure(piece.src)));
  }, 30_000);

  it("finds every season's ground there, on a desktop and on a phone", () => {
    for (const pieces of [desktop, mobile]) {
      const seasons = new Set(pieces.map((piece) => piece.where.split(" ")[0]));
      expect([...seasons].sort()).toEqual(["autumn", "spring", "summer", "winter"]);
    }
  });

  const cases = [
    ["a desktop", () => desktop, () => rule(sheet, ".section")["--ground-rise"], DESKTOP_WIDTHS],
    ["a phone", () => mobile, () => rule(phone, ".section")["--ground-rise"], PHONE_WIDTHS],
  ] as const;

  for (const [kind, pieces, rise, widths] of cases) {
    it(`never rises higher than the stylesheet allows for on ${kind}, at any width`, () => {
      for (const width of widths) {
        const allowed = px(rise(), width);
        for (const piece of pieces()) expect(piece.reach(width), `${piece.where}, ${width}px wide`).toBeLessThanOrEqual(allowed + 0.5);
      }
    });

    it(`is allowed for closely on ${kind}, so the words sit no higher than they need`, () => {
      for (const width of widths) {
        const highest = Math.max(...pieces().map((piece) => piece.reach(width)));
        expect(px(rise(), width) - highest, `${width}px wide`).toBeLessThan(12);
      }
    });
  }
});

describe("the panel", () => {
  const section = rule(sheet, ".section");
  /** The room the words keep above them and above the ground, in px. */
  const room = { top: px(section["--words-top"].replace("3.4rem", `${3.4 * 16}px`), 0), bottom: parseFloat(section["--words-room"]) };

  it("centres its words between the corner's flower and the ground", () => {
    const words = rule(sheet, ".words");
    expect(flat(words.top)).toBe("calc((var(--words-top) + 100% - var(--words-room) - var(--ground-rise)) / 2)");
    expect(words.transform).toBe("translateY(-50%)");
    // the old lift of the last line, a margin under it, is gone: the centring does it
    expect(() => rule(sheet, ".closing")).toThrow();
    // the flower is 3.4rem square, 8px in (globals.css .orn-corner, .corner here): the words start below it
    expect(rule(stylesheet("src/app/globals.css"), ".orn-corner").height).toBe("3.4rem");
    expect(rule(sheet, ".corner").top).toBe("8px");
    expect(room.top).toBeGreaterThanOrEqual(8 + 3.4 * 16 + 8);
  });

  it("is the window's height, or taller where the words, their room and the ground need more", () => {
    const grow = "calc(var(--words-height, 0px) + var(--words-top) + var(--words-room) + var(--ground-rise))";
    expect(flat(section["--panel"])).toBe(`max(100vh, ${grow})`);
    expect(section["min-height"]).toBe("var(--panel)");
    expect(rule(sheet, ".outer").height).toBe("var(--panel)");
    // a phone's panel is 70% of the window at least, as before
    expect(flat(rule(phone, ".section")["--panel"])).toBe(`max(70vh, ${grow})`);
    expect(() => rule(phone, ".outer")).toThrow();
  });

  it("keeps a usual laptop window as it is, and grows a short one only as far as it must", () => {
    // the words as tall as they are on a laptop (measured: 583px at 1280px wide, 550px from 1440px)
    const panel = (width: number, height: number, words: number) =>
      Math.max(height, words + room.top + room.bottom + px(section["--ground-rise"], width));
    expect(panel(1440, 900, 550)).toBe(900);
    expect(panel(1536, 864, 550)).toBe(864);
    expect(panel(1920, 1080, 531)).toBe(1080);
    // 1280 x 720: 583 + 70 + 16 + 162, a hundred pixels or so more
    expect(panel(1280, 720, 583)).toBeGreaterThan(720);
    expect(panel(1280, 720, 583)).toBeLessThan(840);
  });
});
