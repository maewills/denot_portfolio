// @vitest-environment node
/**
 * Denot's mark (docs/brand.md): that the logo files and the site's icons are
 * the bookplate stamp on the site, words and all, that the repo's card is the
 * home page's first screen, and that every file in the repo is drawn from
 * them as they stand. ico.test.ts checks the .ico container,
 * src/app/manifest.test.ts the web app manifest, and the e2e suite
 * (site-pages.spec.ts) that the site serves them.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { declared, rule, stylesheet } from "@/test/css";
import { Bookplate, OrnamentDefs } from "@/components/ornaments/Ornaments";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { SEASONS } from "@/lib/season/season";
import { HERO_LANDSCAPE } from "@/lib/season/scene/scenery";
import { AUTUMN } from "@/lib/season/tokens/palette";

import cardType from "./card.json";
import { CARD, CARD_LAYOUT, CARD_SEASON, CARD_WORDS, cardBoxes, cardSvg, fleuronImage, GLYPH_AT_REST, glyphMarkup, HAZE, landscapeBox, WASH, WASH_RUNS_ON } from "./card";
import { BRAND_FILES, brandFile, servedAt } from "./files";
import { icoSizes, pngSize } from "./ico";
import { ICON_FILL, INK, MASKABLE_FILL, PAPER } from "./icons";
import lettering from "./lettering.json";
import { drawnFrom, MANIFEST_PATH, type Manifest } from "./manifest";
import { inkFilter, MARK, markSvg, STAMP_WORDS, stampDrawing, stampSvg } from "./stamp";

const ROOT = path.resolve(__dirname, "../../..");
const read = (file: string) => readFileSync(path.join(ROOT, file));
const css = stylesheet("src/app/globals.css");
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
    expect(declared(css, "--color-purple").map((value) => value.toLowerCase())).toEqual([INK]);
    expect(declared(css, "--color-paper").map((value) => value.toLowerCase())).toEqual([PAPER]);
    expect(rule(css, ".bookplate").color).toBe("var(--color-purple)");
  });
});

describe("the lettering", () => {
  const live = renderToStaticMarkup(createElement(Bookplate, { top: "", bottom: "" }));
  const lettered = rule(css, ".bookplate text");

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
    expect(lettered["font-family"]).toBe("var(--font-sans)");
    // the site's own copy of the face (next/font, src/app/fonts.ts), by name if that has not loaded
    expect(declared(css, "--font-sans")[0]).toMatch(/^(?:var\(--font-ysabeau-office, )?"Ysabeau Office"/);
    // (its variable: src/app/fonts.test.ts)
    expect(lettered["font-weight"]).toBe("700");
    expect(lettering.font).toBe("Ysabeau Office Bold");
    expect(lettered["font-size"], RERUN_LETTERING).toBe(`${lettering.size}px`);
    expect(lettered["letter-spacing"], RERUN_LETTERING).toBe(`${lettering.tracking}px`);
    expect(lettered["text-transform"]).toBe("uppercase");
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

  it("draws the lines the site's Bookplate and ink draw, element for element", () => {
    const site = renderToStaticMarkup(createElement(Bookplate, { top: "", bottom: "" }));
    expect(site).toContain(rings);
    expect(site).toContain(art);
    const ink = renderToStaticMarkup(createElement(OrnamentDefs));
    expect(ink).toContain(inkFilter("orn-ink"));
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
  it("are every one drawn from the stamp, and the card from the site, as they stand", () => {
    for (const file of BRAND_FILES) {
      const on = path.join(ROOT, file.path);
      expect(existsSync(on), `${file.path} is missing: run npm run brand`).toBe(true);
      if (file.kind === "svg") expect(read(file.path).toString(), `${file.path} is stale: run npm run brand`).toBe(file.svg() + "\n");
      else expect(manifest[file.path], `${file.path} is stale: run npm run brand`).toBe(drawnFrom(file));
    }
    expect(Object.keys(manifest).sort()).toEqual(BRAND_FILES.filter((f) => f.kind !== "svg").map((f) => f.path).sort());
  });

  it("are each the size they say", async () => {
    for (const file of BRAND_FILES) {
      if (file.kind === "png") expect(pngSize(read(file.path)), file.path).toEqual({ width: file.size, height: file.size });
      if (file.kind === "ico") {
        expect(icoSizes(read(file.path)).map(({ listed, width, height }) => [listed, width, height])).toEqual(file.sizes.map((s) => [s, s, s]));
      }
      if (file.kind === "jpg") {
        const { format, width, height } = await sharp(read(file.path)).metadata();
        expect({ format, width, height }, file.path).toEqual({ format: "jpeg", width: file.width, height: file.height });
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

describe("the repo's card", () => {
  const card = cardSvg(CARD.width);
  const hero = read("src/components/home/Hero.tsx").toString();
  const tokens = read("src/app/season-tokens.css").toString();
  /** One season's block of the generated season stylesheet. */
  const block = (season: string) => {
    const start = tokens.indexOf(season === "autumn" ? ":root {" : `:root[data-season="${season}"] {`);
    return tokens.slice(start, tokens.indexOf("\n}", start));
  };
  const file = brandFile("public/brand/denot-social-preview.jpg");

  it("is the picture GitHub asks for: 1280 by 640, a JPEG well under its 1 MB, its colour at full detail", async () => {
    expect(CARD).toEqual({ width: 1280, height: 640, border: 40 });
    const jpeg = read(file.path);
    expect(jpeg.length).toBeLessThan(1024 * 1024);
    expect(jpeg.length).toBeLessThan(400 * 1024);
    const { format, width, height, chromaSubsampling } = await sharp(jpeg).metadata();
    expect({ format, width, height, chromaSubsampling }).toEqual({ format: "jpeg", width: 1280, height: 640, chromaSubsampling: "4:4:4" });
    expect(card).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1280 640" width="1280" height="640" role="img">/);
  });

  it("says the site's address, the hero's title and the line under it, as the code has them", () => {
    expect(cardType.kicker.slot).toBe("links.ui.home");
    expect(cardType.title.slot).toBe("hero.title");
    expect(cardType.subtitle.slot).toBe("hero.subtitle");
    for (const line of ["kicker", "title", "subtitle"] as const) {
      expect(lettering.card[line].words, RERUN_LETTERING).toBe(DEFAULT_COPY[cardType[line].slot as keyof typeof DEFAULT_COPY]);
    }
    expect(CARD_WORDS).toBe("Denot: AppCraft for the strange. denot.app");
    expect(card).toContain(`<title>${CARD_WORDS}</title>`);
    // Outlines, not text: nothing on the card waits on a font.
    expect(card).not.toMatch(/<text|font-family/);
  });

  it("sets each line in the site's own face, weight and tracking, as the hero does", () => {
    // The hero's prehead (medium, 0.26em, capitals) and its title and line (Fraunces 400, -0.03em).
    expect(hero).toMatch(/hero-prehead[\s\S]*?font-medium tracking-widest uppercase[\s\S]*?letterSpacing: "0\.26em"/);
    expect(hero.match(/letterSpacing: "-0\.03em",\s*lineHeight: 1,\s*fontWeight: 400/g)).toHaveLength(2);
    expect(cardType.kicker).toMatchObject({ family: "Ysabeau Office", weight: 500, tracking: 0.26, uppercase: true });
    expect(cardType.title).toMatchObject({ family: "Fraunces", weight: 400, tracking: -0.03, uppercase: false });
    expect(cardType.subtitle).toMatchObject({ family: "Fraunces", weight: 400, tracking: -0.03, uppercase: false });
    // The faces the outlines were cut from, Fraunces at its optical size for the line's size, as a browser sets it.
    expect(lettering.card.kicker.font, RERUN_LETTERING).toBe("Ysabeau Office Medium");
    for (const line of ["title", "subtitle"] as const) {
      expect(lettering.card[line].font, RERUN_LETTERING).toMatch(/^Fraunces .*Regular$/);
      expect(lettering.card[line].opsz, RERUN_LETTERING).toBe(Math.min(Math.max(cardType[line].size, 9), 144));
    }
    // The title is larger than the line under it, by about as much as the hero's (11rem to 3.2rem).
    expect(cardType.title.size / cardType.subtitle.size).toBeCloseTo(11 / 3.2, 0);
  });

  it("keeps every word, the glyphs and the stamp 40 pixels in from each edge, where GitHub never crops", () => {
    const boxes = cardBoxes();
    const all = [boxes.kicker.ink, ...boxes.kicker.fleurons, boxes.title.ink, boxes.subtitle.ink, ...boxes.glyphs, boxes.dot, boxes.stamp];
    for (const box of all) {
      expect(box.left).toBeGreaterThanOrEqual(CARD.border);
      expect(box.top).toBeGreaterThanOrEqual(CARD.border);
      expect(box.right).toBeLessThanOrEqual(CARD.width - CARD.border);
      expect(box.bottom).toBeLessThanOrEqual(CARD.height - CARD.border);
    }
    // The words line up on one left edge, and stand clear of the stamp.
    expect(boxes.title.ink.left).toBeCloseTo(CARD_LAYOUT.left, 5);
    expect(boxes.subtitle.ink.left).toBeCloseTo(CARD_LAYOUT.left, 5);
    expect(boxes.kicker.fleurons[0].left).toBe(CARD_LAYOUT.left);
    expect(Math.max(boxes.title.ink.right, boxes.subtitle.ink.right) + 80).toBeLessThan(boxes.stamp.left);
    // Each part below the one before it.
    expect(boxes.kicker.ink.bottom).toBeLessThan(boxes.title.ink.top);
    expect(boxes.title.ink.bottom).toBeLessThan(boxes.subtitle.ink.top);
    expect(boxes.subtitle.ink.bottom).toBeLessThan(boxes.glyphs[0].top);
    // Weighed as a whole, it sits in the middle, where a preview cut to another shape still shows it.
    const left = Math.min(...all.map((b) => b.left));
    const right = Math.max(...all.map((b) => b.right));
    const top = Math.min(...all.map((b) => b.top));
    const bottom = Math.max(...all.map((b) => b.bottom));
    expect(Math.abs((left + right) / 2 - CARD.width / 2)).toBeLessThan(20);
    expect(Math.abs((top + bottom) / 2 - CARD.height / 2)).toBeLessThan(30);
  });

  it("paints the hero's own landscape, framed as the hero frames it, with its haze", () => {
    expect(hero).toContain(`backgroundImage: "url('${HERO_LANDSCAPE.image}')"`);
    expect(hero).toContain(`backgroundPosition: "center ${HERO_LANDSCAPE.focusY * 100}%"`);
    expect(hero).toContain(`backgroundPosition: "center ${HAZE.focusY * 100}%"`);
    expect(hero).toMatch(new RegExp(`filter: "var\\(--hero-grade-soft\\)",\\s*opacity: ${HAZE.opacity}`));
    const picture = read(`public${HERO_LANDSCAPE.image}`).toString("base64");
    expect(card).toContain(`href="data:image/webp;base64,${picture}"`);
    // Covering the card, as background-size: cover does.
    const land = landscapeBox(HERO_LANDSCAPE.focusY);
    expect(land.width).toBeGreaterThanOrEqual(CARD.width);
    expect(land.height).toBeGreaterThanOrEqual(CARD.height);
    expect(land.y).toBeCloseTo((CARD.height - land.height) * 0.6, 5);
  });

  it("paints it in autumn alone, graded and washed as the site paints its hero in autumn", () => {
    expect(CARD_SEASON).toBe("autumn");
    const autumn = block("autumn");
    expect(card).toContain(`style="filter: ${autumn.match(/--hero-grade: ([^;]+);/)![1]}"`);
    expect(card).toContain(`style="filter: ${autumn.match(/--hero-grade-soft: ([^;]+);/)![1]}"`);
    // No other season's grade, and no season fading into another.
    for (const season of SEASONS.filter((s) => s !== "autumn")) expect(card).not.toContain(block(season).match(/--hero-grade: ([^;]+);/)![1]);
    expect(card).not.toMatch(/<mask id="turn|mask="url\(#turn/);
    expect(card.match(/<use href="#land"/g)).toHaveLength(2);
    // The hero's paper wash (Hero.tsx), stop for stop, in autumn's colours, run on past the foot as on the site.
    for (const { token, alpha, at } of WASH) expect(hero).toContain(`rgb(var(${token}) / ${alpha}) ${at * 100}%`);
    expect(hero).toContain('bottom: "-30vh"');
    expect(WASH_RUNS_ON).toBe(0.3);
    const stops = WASH.map(({ token, alpha, at }) => `<stop offset="${at}" stop-color="rgb(${autumn.match(new RegExp(`${token}: ([^;]+);`))![1]})" stop-opacity="${alpha}"></stop>`).join("");
    expect(card).toContain(`<linearGradient id="wash" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="832">${stops}</linearGradient>`);
  });

  it("is warm autumn paper all the way across, as a visitor sees the hero", async () => {
    const { data, info } = await sharp(read(file.path)).raw().toBuffer({ resolveWithObject: true });
    /** How much warmer than blue a strip of the card is, low down where the wash is thinnest. */
    const warmth = (share: number) => {
      const centre = Math.round(share * info.width);
      let sum = 0;
      let n = 0;
      for (let y = 520; y < 620; y++) {
        for (let x = centre - 20; x < centre + 20; x++) {
          const at = (y * info.width + x) * info.channels;
          sum += data[at] - data[at + 2];
          n++;
        }
      }
      return sum / n;
    };
    for (const share of [0.06, 0.375, 0.62, 0.94]) expect(warmth(share), `at ${share * 100}% across`).toBeGreaterThan(45);
  });

  it("sets its words dark on the light paper, to read at a glance", async () => {
    const { data, info } = await sharp(read(file.path)).raw().toBuffer({ resolveWithObject: true });
    const { ink } = cardBoxes().title;
    let darkest = 255;
    for (let y = Math.ceil(ink.top); y < ink.bottom; y++) {
      for (let x = Math.ceil(ink.left); x < ink.right; x++) {
        const at = (y * info.width + x) * info.channels;
        darkest = Math.min(darkest, (data[at] + data[at + 1] + data[at + 2]) / 3);
      }
    }
    expect(darkest).toBeLessThan(40);
    // The paper above the title, between the address and the stamp.
    const at = (60 * info.width + 640) * info.channels;
    expect((data[at] + data[at + 1] + data[at + 2]) / 3).toBeGreaterThan(200);
  });

  it("draws the season picker's own glyphs as the nav shows them in autumn: the leaf in purple with the orange dot under it, the rest at rest", () => {
    const seasons = read("src/app/seasons.css").toString();
    // The picker's rest, its chosen season and its dot (seasons.css), at the picker's stroke.
    expect(seasons).toMatch(new RegExp(`\\.season-glyph \\{[^}]*color: var\\(${GLYPH_AT_REST.token}\\);\\s*opacity: ${GLYPH_AT_REST.opacity};`));
    expect(seasons).toMatch(/\.season-glyphs input:checked \+ \.season-glyph \{\s*color: var\(--season-deep\);/);
    expect(seasons).toMatch(/\.season-dot \{[^}]*width: 4px;[^}]*background: var\(--season-accent\);/);
    expect(seasons).toContain(`stroke-width: ${CARD_LAYOUT.glyphs.stroke};`);
    const tail = `stroke-width="${CARD_LAYOUT.glyphs.stroke}" stroke-linecap="round" stroke-linejoin="round">`;
    expect(card).toContain(`stroke="${AUTUMN.deep}" color="${AUTUMN.deep}" ${tail}${glyphMarkup("autumn")}</svg>`);
    for (const season of SEASONS.filter((s) => s !== "autumn")) {
      expect(card).toContain(`stroke="#7a5c38" color="#7a5c38" opacity="${GLYPH_AT_REST.opacity}" ${tail}${glyphMarkup(season)}</svg>`);
    }
    // The dot, in autumn's orange, centred under the leaf.
    const { dot, glyphs } = cardBoxes();
    expect(card).toContain(`r="${CARD_LAYOUT.glyphs.dot.size / 2}" fill="${AUTUMN.accent}"></circle>`);
    expect((dot.left + dot.right) / 2).toBe((glyphs[0].left + glyphs[0].right) / 2);
    expect(dot.top).toBeGreaterThan(glyphs[0].bottom);
  });

  it("puts the site's fleuron either side of the address, in the pumpkin", () => {
    expect(fleuronImage()).toMatch(/^data:image\/svg\+xml,%3Csvg/);
    expect(read("src/app/globals.css").toString()).toContain(`--orn-fleuron: url("${fleuronImage()}")`);
    expect(card).toContain(`<image href="${fleuronImage()}" width="1" height="1"`);
    expect(card.match(/mask="url\(#fleuron\)"/g)).toHaveLength(2);
    expect(card).toContain('fill="#c4520a" mask="url(#fleuron)"');
  });

  it("presses the inked stamp on it, words and all, tilted as the hero presses it", () => {
    expect(rule(css, ".bookplate").transform).toBe(`rotate(${CARD_LAYOUT.stamp.tilt}deg)`);
    const logo = stampSvg({ inked: true });
    expect(card).toContain(logo.slice(logo.indexOf(" viewBox=")));
    const { x, y, width, tilt } = CARD_LAYOUT.stamp;
    expect(card).toContain(`<g transform="rotate(${tilt} ${x} ${y})"><svg x="${x - width / 2}" y="${y - width / 2}" width="${width}" height="${width}" viewBox="0 0 200 200" role="img">`);
  });
});
