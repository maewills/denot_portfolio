// @vitest-environment node
/**
 * The carved frames on the Art page (docs/frames.md): that every picture in
 * public/frames is drawn from the code as it stands, joins round its frame
 * without a seam, and is hung by site-pages.css; and that the wall hangs them
 * as it says. drawing.test.ts checks the drawings themselves.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { DRAWINGS, SECTIONS } from "@/lib/site/art";
import { allRules, rule, stylesheet } from "@/test/css";

import { FRAME_NAMES, FRAMES, FRAMES_DIR, FRAMES_URL, frameSize, frameSvg, SCALE, SLICE, type FrameName } from "./index";
import { averageColour, MANIFEST_PATH, svgHash, type Manifest } from "./manifest";
import { OVAL_H, OVAL_RING, OVAL_W } from "./oval";
import { CHAPTER_OFFSET, frameFor, PLATE_FRAMES, WALL } from "./wall";

const ROOT = path.resolve(__dirname, "../../..");
const manifest: Manifest = JSON.parse(readFileSync(path.join(ROOT, MANIFEST_PATH), "utf8"));
const css = stylesheet("src/app/site-pages.css");
/** The frame each `.pg-mount[data-frame="…"]` rule hangs, with its declarations. */
const mounts = allRules(css).flatMap(({ selector, declarations }) => {
  const name = /^\.pg-mount\[data-frame="([^"]+)"\]$/.exec(selector)?.[1];
  return name ? [{ name, declarations }] : [];
});
const picture = (name: string) => path.join(ROOT, FRAMES_DIR, `${name}.webp`);
const rectangular = FRAME_NAMES.filter((name) => FRAMES[name].kind === "moulding");
const svgs = new Map(FRAME_NAMES.map((name) => [name, frameSvg(name)]));

/** A picture's pixels, four bytes (RGBA) to each. */
async function pixels(name: FrameName) {
  const { data, info } = await sharp(picture(name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => Array.from(data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4));
  return { at, width: info.width, height: info.height };
}

/** How far apart two runs of pixels are: the mean difference of their colours, 0 to 255. */
function apart(a: number[][], b: number[][]) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) for (let c = 0; c < 3; c++) sum += Math.abs(a[i][c] - b[i][c]);
  return sum / (a.length * 3);
}

describe("the frames fit the CSS", () => {
  it("cuts every moulding to whole pixels, its width the CSS slice", () => {
    for (const name of rectangular) {
      const frame = FRAMES[name];
      if (frame.kind !== "moulding") continue;
      const { T, P } = frame.moulding;
      expect(T * SCALE, name).toBe(SLICE);
      // whole pixels, so the corners and the repeat are cut cleanly
      expect((2 * T + P) * SCALE, name).toBeCloseTo(frameSize(name).width, 6);
      expect(frameSize(name).width, name).toBeGreaterThan(2 * SLICE);
    }
    // every frame hung as a border image (the oval is not: it is a picture of its own)
    const borders = allRules(css)
      .map(({ declarations }) => declarations["border-image"])
      .filter((border) => border?.startsWith("url("));
    expect(borders.length).toBeGreaterThan(0);
    for (const border of borders) expect(border).toMatch(/^url\("\/frames\/\w+\.webp"\) 100 round$/);
    expect(SLICE).toBe(100);
  });

  it("makes the oval's window 3 by 4, its ring a tenth of its width, as the CSS hangs it", () => {
    const window = { width: OVAL_W * (1 - 2 * OVAL_RING), height: OVAL_H - 2 * OVAL_W * OVAL_RING };
    expect(window.width / window.height).toBeCloseTo(3 / 4, 6);
    // a picture set in Notion hangs the same, its <img> inside a <picture>
    const oval = rule(css, '.pg-mount[data-frame="oval"] > img, .pg-mount[data-frame="oval"] > picture > img');
    expect(oval.width).toBe(`${100 * (1 - 2 * OVAL_RING)}%`);
    expect(oval.margin).toBe(`${100 * OVAL_RING}%`);
    expect(rule(css, ".pg-gallery .pg-mount > img, .pg-gallery .pg-mount > picture > img")["aspect-ratio"]).toBe("3 / 4");
  });
});

describe("the pictures in public/frames", () => {
  it.each(FRAME_NAMES)("%s is drawn from the code as it stands (else run npm run frames)", (name) => {
    expect(manifest[name]?.hash, `${name}'s picture is stale: run npm run frames`).toBe(svgHash(svgs.get(name)!));
  });

  it.each(FRAME_NAMES)("%s is a WebP of the right size, open in the middle", async (name) => {
    const meta = await sharp(picture(name)).metadata();
    expect(meta.format).toBe("webp");
    expect({ width: meta.width, height: meta.height }).toEqual(frameSize(name));
    expect(meta.hasAlpha).toBe(true);
    const { at, width, height } = await pixels(name);
    expect(at(width >> 1, height >> 1)[3], "the picture shows through the middle").toBe(0);
    expect(at(width >> 1, 8)[3], "the frame is solid at its edge").toBe(255);
  });

  it.each(rectangular)("%s lies on its own colour in site-pages.css, so no hairline shows between its pieces", async (name) => {
    const wood = averageColour(await sharp(picture(name)).ensureAlpha().raw().toBuffer());
    expect(manifest[name].wood).toBe(wood);
    expect(rule(css, `.pg-mount[data-frame="${name}"]`)["--wood"], `set --wood: ${wood}; in .pg-mount[data-frame="${name}"]`).toBe(wood);
  });

  it("holds no picture that is not a frame", () => {
    const files = readdirSync(path.join(ROOT, FRAMES_DIR)).filter((file) => !file.endsWith(".svg"));
    expect(files.sort()).toEqual(FRAME_NAMES.map((name) => `${name}.webp`).sort());
  });

  it.each(rectangular)("%s repeats round its sides without a seam", async (name) => {
    const { at, width } = await pixels(name);
    const across = Array.from({ length: SLICE - 8 }, (_, k) => k + 4);
    // border-image repeats [SLICE, width - SLICE) along each side: where one
    // repeat ends the next begins, so the column after it must be its first
    const column = (x: number) => across.map((y) => at(x, y));
    const row = (y: number) => across.map((x) => at(x, y));
    const end = width - SLICE;
    const seams = { top: apart(column(end), column(SLICE)), left: apart(row(end), row(SLICE)) };
    // closer than two neighbouring columns within a repeat: what is left is the WebP's own loss
    const neighbours = apart(column(SLICE + 1), column(SLICE));
    for (const [side, seam] of Object.entries(seams)) {
      expect(seam, side).toBeLessThan(3);
      expect(seam, side).toBeLessThan(neighbours / 2);
    }
  });
});

describe("the frames on the wall", () => {
  /** Every frame picture a rule's declarations ask for. */
  const pictures = (declarations: Record<string, string>) =>
    [...Object.values(declarations).join(" ").matchAll(/url\("\/frames\/([^"]+)\.webp"\)/g)].map((m) => m[1]);

  it("has a rule in site-pages.css for every frame, and for nothing else", () => {
    for (const name of FRAME_NAMES) {
      const hung = mounts.filter((mount) => mount.name === name).flatMap(({ declarations }) => pictures(declarations));
      expect(hung, name).toContain(name);
      expect(`${FRAMES_URL}/${name}.webp`).toBe(`/frames/${name}.webp`);
    }
    const ruled = new Set(allRules(css).flatMap(({ selector }) => [...selector.matchAll(/data-frame="([^"]+)"/g)].map((m) => m[1])));
    expect([...ruled].filter((name) => !FRAME_NAMES.includes(name as FrameName))).toEqual([]);
    const linked = allRules(css).flatMap(({ declarations }) => pictures(declarations));
    expect(linked.filter((name) => !FRAME_NAMES.includes(name as FrameName))).toEqual([]);
  });

  it("hangs every frame somewhere, and no two alike side by side", () => {
    expect(new Set(WALL)).toEqual(new Set(FRAME_NAMES));
    WALL.forEach((name, i) => expect(name, `${i}`).not.toBe(WALL[(i + 1) % WALL.length]));
    expect(new Set(PLATE_FRAMES).size).toBe(PLATE_FRAMES.length);
    for (const name of PLATE_FRAMES) expect(FRAME_NAMES).toContain(name);
  });

  it("never squeezes a landscape into the oval", () => {
    for (let i = 0; i < WALL.length * 2; i++) expect(frameFor(i, true)).not.toBe("oval");
    const frames = DRAWINGS.map((drawing, i) => ({ frame: frameFor(i, drawing.width > drawing.height), wide: drawing.width > drawing.height }));
    expect(frames.filter(({ frame, wide }) => wide && frame === "oval")).toEqual([]);
    frames.slice(1).forEach(({ frame }, i) => expect(frame, `drawing ${i + 1}`).not.toBe(frames[i].frame));
    expect(frames.map(({ frame }) => frame)).toContain("oval");
    // a chapter's pictures all hang in the chapter's frame, along the wall from the drawings
    SECTIONS.forEach((section, i) => {
      for (const p of section.pictures) if (p.width > p.height) expect(frameFor(i + CHAPTER_OFFSET, true)).not.toBe("oval");
    });
  });
});
