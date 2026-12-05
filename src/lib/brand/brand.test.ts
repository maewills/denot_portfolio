// @vitest-environment node
/**
 * Denot's mark (docs/brand.md): that the logo files and the site's icons are
 * the bookplate stamp on the site, words and all, and that every file in the
 * repo is drawn from the stamp as it stands. ico.test.ts checks the .ico
 * container; the e2e suite (site-pages.spec.ts) that the site serves them.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {}, artOff: [] }) }));

import manifestRoute from "@/app/manifest";
import { Bookplate } from "@/components/ornaments/Ornaments";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { THEME_COLOR } from "@/lib/season/season";

import { BRAND_FILES, brandFile, servedAt } from "./files";
import { icoSizes, pngSize } from "./ico";
import { HOME_SCREEN_ICONS, ICON_FILL, INK, MASKABLE_FILL, PAPER } from "./icons";
import lettering from "./lettering.json";
import { drawnFrom, MANIFEST_PATH, type Manifest } from "./manifest";
import { inkFilter, MARK, markSvg, STAMP_WORDS, stampDrawing, stampSvg } from "./stamp";

const ROOT = path.resolve(__dirname, "../../..");
const read = (file: string) => readFileSync(path.join(ROOT, file));
const css = read("src/app/globals.css").toString();
const manifest: Manifest = JSON.parse(read(MANIFEST_PATH).toString());
const RERUN_LETTERING = "the stamp has changed: run python3 scripts/brand-lettering.py, then npm run brand";

/** Every x, y pair in a path's data. Its commands are absolute (fontTools' pen writes them so). */
function points(d: string): [number, number][] {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  return Array.from({ length: nums.length / 2 }, (_, i) => [nums[2 * i], nums[2 * i + 1]]);
}

/** The colour of one pixel of a picture, as [r, g, b, a]. */
async function pixel(file: string, x: number, y: number) {
  const { data, info } = await sharp(read(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (y * info.width + x) * 4;
  return Array.from(data.subarray(at, at + 4));
}

const hex = (rgba: number[]) => `#${rgba.slice(0, 3).map((c) => c.toString(16).padStart(2, "0")).join("")}`;

describe("the stamp's colours", () => {
  it("are the site's purple and paper", () => {
    // The design tokens, in @theme at the top of globals.css (each season's live in season-tokens.css).
    const root = css.slice(css.indexOf("@theme {"));
    expect(root.match(/--color-purple:\s*(#[0-9a-f]{6})/i)?.[1].toLowerCase()).toBe(INK);
    expect(root.match(/--color-paper:\s*(#[0-9a-f]{6})/i)?.[1].toLowerCase()).toBe(PAPER);
    expect(css).toMatch(/\.bookplate \{[^}]*color: var\(--color-purple\)/);
  });
});

describe("the lettering", () => {
  const live = renderToStaticMarkup(createElement(Bookplate, { top: "", bottom: "" }));
  const rule = css.match(/\.bookplate text\s*\{([^}]*)\}/)?.[1] ?? "";

  it("says what the stamp on the site says", () => {
    expect(lettering.top.words, RERUN_LETTERING).toBe(DEFAULT_COPY["ex.bookplate.top"]);
    expect(lettering.bottom.words, RERUN_LETTERING).toBe(DEFAULT_COPY["ex.bookplate.bottom"]);
    expect(STAMP_WORDS).toBe("From the library of Denot · London");
  });

  it("follows the stamp's own arcs", () => {
    const arcs = [...live.matchAll(/<path id="[^"]+" d="([^"]+)"><\/path>/g)].map((m) => m[1]);
    expect(arcs, RERUN_LETTERING).toEqual([lettering.top.arc, lettering.bottom.arc]);
  });

  it("is set as the stamp sets it: Ysabeau Office Bold, its size and tracking", () => {
    expect(rule).toContain("font-family: var(--font-sans)");
    // the site's own copy of the face (next/font, src/app/fonts.ts), by name if that has not loaded
    expect(css).toMatch(/--font-sans: (?:var\(--font-ysabeau-office, )?"Ysabeau Office"/);
    expect(read("src/app/fonts.ts").toString()).toMatch(/Ysabeau_Office\(\{[^}]*variable: "--font-ysabeau-office"/);
    expect(rule).toContain("font-weight: 700");
    expect(lettering.font).toBe("Ysabeau Office Bold");
    expect(rule, RERUN_LETTERING).toContain(`font-size: ${lettering.size}px`);
    expect(rule, RERUN_LETTERING).toContain(`letter-spacing: ${lettering.tracking}px`);
    expect(rule).toContain("text-transform: uppercase");
  });

  it("stands on its arcs, inside the inner ring", () => {
    const capHeight = lettering.size * 0.75;
    for (const [end, grows] of [["top", 1], ["bottom", -1]] as const) {
      const [cx, cy, r] = [100, 104, end === "top" ? 70 : 78];
      for (const [x, y] of points(lettering[end].d)) {
        // Out from the arc over the top, in from it under the bottom; a little slack for curve handles.
        const out = (Math.hypot(x - cx, y - cy) - r) * grows;
        expect(out).toBeGreaterThan(-0.6);
        expect(out).toBeLessThan(capHeight);
        // The inner ring is r 88 about the stamp's centre, 0.9 wide.
        expect(Math.hypot(x - 100, y - 100)).toBeLessThan(88 - 0.45);
      }
    }
  });

  it("is centred: each arc of words balanced either side of the middle", () => {
    for (const end of ["top", "bottom"] as const) {
      const xs = points(lettering[end].d).map(([x]) => x);
      expect(Math.abs(Math.min(...xs) + Math.max(...xs) - 200)).toBeLessThan(1.5);
    }
  });
});

describe("the logo", () => {
  const { rings, art } = stampDrawing();
  const stamp = stampSvg();

  it("is the stamp on the site, line for line, its words in outline", () => {
    // The rings, then the words, then what grows inside them, as the stamp lays them down.
    const words = `<g fill="${INK}"><path d="${lettering.top.d}"></path><path d="${lettering.bottom.d}"></path></g>`;
    expect(stamp).toContain(rings.replaceAll("currentColor", INK) + words + art.replaceAll("currentColor", INK));
    expect(stamp).not.toMatch(/<text|currentColor|class=|font-family/);
    expect(stamp).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 200 200" role="img"><title>From the library of Denot · London<\/title>/);
  });

  it("keeps the stamp's two rings, the book and its three flowers", () => {
    expect(rings.match(/<circle/g)).toHaveLength(2);
    expect(art.match(/scale\(1\.7\)|scale\(1\.2\)/g)).toHaveLength(3);
    expect(art).toContain("M100 122C86 112 68 111 54 117");
  });

  it("presses it through the site's own rubber-stamp ink when inked", () => {
    const inked = stampSvg({ inked: true });
    expect(inked).toContain(`<defs>${inkFilter()}</defs><g filter="url(#ink)">`);
    expect(inkFilter()).toMatch(/^<filter id="ink"[^>]*><feTurbulence type="fractalNoise" baseFrequency="0\.04"/);
  });

  it("reverses to paper for dark grounds", () => {
    const reversed = stampSvg({ ink: PAPER });
    expect(reversed).toContain(PAPER);
    expect(reversed).not.toContain(INK);
  });

  it("sits in the middle of a larger square of paper when asked", () => {
    expect(stampSvg({ ground: PAPER, fill: 0.8, size: 512 })).toMatch(/viewBox="-25 -25 250 250" width="512" height="512".*<rect x="-25" y="-25" width="250" height="250" fill="#f2e4c4">/);
  });
});

describe("the favicon's mark", () => {
  const mark = markSvg();

  it("is the seal's ring round the book and its flowers, on a disc of paper, with no words", () => {
    expect(mark).toContain(`<circle cx="100" cy="100" r="${MARK.disc}" fill="${PAPER}">`);
    expect(mark).toContain(`r="${MARK.ring.r}" fill="none" stroke="${INK}" stroke-width="${MARK.ring.width}"`);
    expect(mark).toContain("M100 122C86 112 68 111 54 117");
    expect(mark).not.toContain(lettering.top.d.slice(0, 40));
    expect(mark).not.toMatch(/<text|currentColor/);
  });

  it("leaves off the speckle and draws its lines bolder, to hold at 16 pixels", () => {
    expect(mark).not.toContain('<circle cx="62" cy="92" r="1.4">');
    expect(mark).toContain(`stroke-width="${1.4 * MARK.bolder}"`);
    expect(mark).toContain(`fill-opacity="${MARK.wash}"`);
  });

  it("keeps the book and flowers inside the ring", () => {
    // The book's outer corners are the furthest out (54 and 146, 134).
    const { scale, centre, lift } = MARK.art;
    const corner = Math.hypot((54 - centre.x) * scale, (134 - centre.y) * scale + lift) + (1.4 * MARK.bolder * scale) / 2;
    expect(corner).toBeLessThan(MARK.ring.r - MARK.ring.width / 2);
  });
});

describe("the files", () => {
  it("are every one drawn from the stamp as it stands", () => {
    for (const file of BRAND_FILES) {
      const on = path.join(ROOT, file.path);
      expect(existsSync(on), `${file.path} is missing: run npm run brand`).toBe(true);
      if (file.kind === "svg") expect(read(file.path).toString(), `${file.path} is stale: run npm run brand`).toBe(file.svg() + "\n");
      else expect(manifest[file.path], `${file.path} is stale: run npm run brand`).toBe(drawnFrom(file));
    }
    expect(Object.keys(manifest).sort()).toEqual(BRAND_FILES.filter((f) => f.kind !== "svg").map((f) => f.path).sort());
  });

  it("are each the size they say", () => {
    for (const file of BRAND_FILES) {
      if (file.kind === "png") expect(pngSize(read(file.path)), file.path).toEqual({ width: file.size, height: file.size });
      if (file.kind === "ico") {
        expect(icoSizes(read(file.path)).map(({ listed, width, height }) => [listed, width, height])).toEqual(file.sizes.map((s) => [s, s, s]));
      }
    }
  });

  it("leave the logo's ground clear, and lay the icons on paper", async () => {
    expect((await pixel("public/brand/denot-stamp.png", 0, 0))[3]).toBe(0);
    expect((await pixel("public/brand/denot-stamp-inked.png", 0, 0))[3]).toBe(0);
    expect((await pixel("public/brand/denot-stamp-reversed.png", 0, 0))[3]).toBe(0);
    for (const icon of ["src/app/apple-icon.png", "public/brand/icon-192.png", "public/brand/icon-512.png", "public/brand/icon-maskable-512.png", "public/brand/denot-stamp-avatar.png"]) {
      const corner = await pixel(icon, 0, 0);
      expect(corner[3], icon).toBe(255);
      expect(hex(corner), icon).toBe(PAPER);
    }
  });

  it("put the stamp's ink where the stamp is", async () => {
    // The top of the outer ring, at the middle: r 94 about the centre, 2.4 wide.
    const at = Math.round(4096 * ((100 - 94) / 200));
    const ink = await pixel("public/brand/denot-stamp.png", 2048, at);
    expect(ink[3]).toBeGreaterThan(200);
    expect(hex(ink)).toBe(INK);
    expect(hex(await pixel("public/brand/denot-stamp-reversed.png", 2048, at))).toBe(PAPER);
  });

  it("keep a maskable icon's stamp inside the middle 80% a phone may cut to", () => {
    // The outer ring's outside edge, 95.2 from the centre of the stamp's 200, plus the ink's wander.
    expect(((95.2 + 1.2) / 100) * MASKABLE_FILL).toBeLessThanOrEqual(0.8);
    expect(brandFile("public/brand/icon-maskable-512.png").svg(512)).toContain('viewBox="-25 -25 250 250"');
    expect(ICON_FILL).toBeLessThanOrEqual(1);
  });

  it("are all written up in docs/brand.md", () => {
    const docs = read("docs/brand.md").toString();
    for (const file of BRAND_FILES) expect(docs, file.path).toContain(file.path.startsWith("public/") ? servedAt(file) : file.path);
  });
});

describe("the web app manifest", () => {
  it("names Denot and shows the stamp on a home screen", async () => {
    const made = await manifestRoute();
    expect(made).toMatchObject({
      name: "Denot",
      short_name: "Denot",
      start_url: "/",
      display: "browser",
      background_color: PAPER,
      theme_color: THEME_COLOR.autumn,
    });
    expect(made.description).toMatch(/^Denot is the London studio of Megan Aileen Williams/);
    expect(made.icons).toEqual([
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ]);
    for (const { src } of HOME_SCREEN_ICONS) expect(BRAND_FILES.some((f) => f.path === `public${src}`), src).toBe(true);
  });
});
