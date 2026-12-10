import { existsSync, readFileSync } from "node:fs";

import { allRules, keyframes, media, rule, stylesheet } from "@/test/css";

const seasons = stylesheet("src/app/seasons.css");
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coverMap, sceneRandom } from "./cover";
import sharp from "sharp";
import { GROUND_ART, GROUND_ART_SEASONS, PILE_STRIP, drawGround, glowCeiling, glowClearance, groundArtSrc, type Standing, type Tuft } from "./ground";
import { SEASONS } from "../season";
import { CIRCUITS } from "./lights";
import { CANDLE_CYCLE, GLITTER_CYCLE, GLOW_REACH, LANTERN_GAP, LANTERN_SWAY, drawScene, ellipseDistance, sparkle, spreadOnFoliage } from "./scene";
import { FALLING_ART } from "./sprites";
import { TRUNK_COLS, TRUNK_ROWS } from "./trunks";
import { ABOUT_LANDSCAPE, BAT_ART, BLOSSOM_ART, HERO_LANDSCAPE, MASK_COLS, MASK_ROWS, PETAL_ART, PUMPKIN_ART, PUMPKIN_GLOW_ART, type Landscape } from "./scenery";

/** Phone, tablet, laptop, wide desktop: the sizes the placement was checked at. */
const BOXES: [number, number][] = [[400, 800], [820, 1000], [1280, 800], [1920, 1000]];
const LANDS: [string, Landscape][] = [["hero", HERO_LANDSCAPE], ["about", ABOUT_LANDSCAPE]];

/** A box point as fractions of the picture. */
function toPicture(land: Landscape, w: number, h: number, x: number, y: number): [number, number] {
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  return [(x - map.x(0)) / (map.x(1) - map.x(0)), (y - map.y(0)) / (map.y(1) - map.y(0))];
}

/** The mask cell a box point falls in, or null when it is off the picture. */
function cellAt(land: Landscape, w: number, h: number, x: number, y: number): string | null {
  const [fx, fy] = toPicture(land, w, h, x, y);
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return null;
  return land.mask.charAt(Math.floor(fy * MASK_ROWS) * MASK_COLS + Math.floor(fx * MASK_COLS));
}

/** Whether a drawn point is on foliage: its position is rounded to a tenth
 *  of a pixel, which can tip it just over the edge of its cell. */
function onFoliage(land: Landscape, w: number, h: number, x: number, y: number): boolean {
  return [[0, 0], [0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]].some(([dx, dy]) => cellAt(land, w, h, x + dx, y + dy) === "1");
}

/** Whether a box point is over the wood of the picture, a trunk or a bough. */
function woodAt(land: Landscape, w: number, h: number, x: number, y: number): boolean {
  const [fx, fy] = toPicture(land, w, h, x, y);
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return false;
  return land.trunks.charAt(Math.floor(fy * TRUNK_ROWS) * TRUNK_COLS + Math.floor(fx * TRUNK_COLS)) === "1";
}

/** The foliage cells whose middle is inside the ellipse. */
function cellsInCrown(land: Landscape): number {
  let count = 0;
  for (let i = 0; i < land.mask.length; i++) {
    const fx = ((i % MASK_COLS) + 0.5) / MASK_COLS;
    const fy = (Math.floor(i / MASK_COLS) + 0.5) / MASK_ROWS;
    if (land.mask.charAt(i) === "1" && ellipseDistance(land.blossomTree, fx, fy) <= 1) count++;
  }
  return count;
}

/** Spring's blossom in the tree: [picture, x, y, width, height] of each. */
function blossomIn(html: string): [string, number, number, number, number][] {
  return [...html.matchAll(/<image href="([^"]+)" x="[^"]+" y="[^"]+" width="([\d.]+)" height="([\d.]+)" transform="translate\(([-\d.]+) ([-\d.]+)\)/g)].map(
    (m) => [m[1], Number(m[4]), Number(m[5]), Number(m[2]), Number(m[3])],
  );
}

/** Drops of dew: where each sits, whether on a leaf or in the grass, and its
 *  glitter: which of the two patterns, its cycle and its delay in seconds. */
function dewIn(html: string): { x: number; y: number; kind: string; alt: boolean; cycle: number; delay: number }[] {
  const drop = /<g class="season-dewdrop" data-on="(\w+)" transform="translate\(([-\d.]+) ([-\d.]+)\)">.*?<g class="season-glitter( season-glitter-alt)?" style="animation-duration:([\d.]+)s;animation-delay:([-\d.]+)s">/g;
  return [...html.matchAll(drop)].map((m) => ({
    x: Number(m[2]), y: Number(m[3]), kind: m[1], alt: Boolean(m[4]), cycle: Number(m[5]), delay: Number(m[6]),
  }));
}

/** A WebP's width and height, from its header (VP8X, VP8L or VP8). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe("the landscapes", () => {
  it.each(LANDS)("%s has a full mask with real tree tops", (_name, land) => {
    expect(land.mask).toHaveLength(MASK_COLS * MASK_ROWS);
    expect(land.mask).toMatch(/^[01]+$/);
    const foliage = land.mask.split("1").length - 1;
    expect(foliage).toBeGreaterThan(150);
    expect(foliage).toBeLessThan(MASK_COLS * MASK_ROWS * 0.3);
    // No tree tops in the bottom third: that is ground, grass and water.
    expect(land.mask.slice(Math.floor(MASK_ROWS * 0.66) * MASK_COLS)).not.toContain("1");
    for (const [x, y, radius] of land.eyes) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeLessThan(0.6);
      expect(radius).toBeLessThanOrEqual(7);
    }
  });

  it.each(LANDS)("%s has one tree to flower in spring and grass for dew", (_name, land) => {
    const [x, y, across, down] = land.blossomTree;
    // one crown, in the trees: not the whole canopy
    expect(x - across).toBeGreaterThan(0);
    expect(x + across).toBeLessThan(1);
    expect(y + down).toBeLessThan(0.66);
    expect(across).toBeLessThan(0.1);
    expect(cellsInCrown(land)).toBeGreaterThanOrEqual(25);
    expect(cellsInCrown(land)).toBeLessThan((land.mask.split("1").length - 1) / 3);
    expect(land.dew.length).toBeGreaterThan(0);
    for (const [gx0, gx1, gy0, gy1, count] of land.dew) {
      expect(0 <= gx0 && gx0 < gx1 && gx1 <= 1, `${gx0}..${gx1}`).toBe(true);
      // grass: below the tree tops
      expect(0.3 <= gy0 && gy0 < gy1 && gy1 <= 1, `${gy0}..${gy1}`).toBe(true);
      expect(Number.isInteger(count) && count > 0).toBe(true);
    }
  });
});

describe("spreadOnFoliage", () => {
  it.each(LANDS)("keeps every piece on the tree tops of %s at every screen size", (_name, land) => {
    for (const [w, h] of BOXES) {
      const points = spreadOnFoliage(land, w, h, 0.3, 20, sceneRandom(71));
      expect(points.length, `${w}x${h}`).toBeGreaterThan(5);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThanOrEqual(-w / MASK_COLS);
        expect(x).toBeLessThanOrEqual(w + w / MASK_COLS);
        expect(y).toBeLessThanOrEqual(h + h / MASK_ROWS);
        expect(cellAt(land, w, h, x, y), `${w}x${h} at ${x},${y}`).toBe("1");
      }
    }
  });

  it("keeps pieces apart and lays out the same every time", () => {
    const a = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, sceneRandom(71));
    const b = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, sceneRandom(71));
    expect(a).toEqual(b);
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        expect(Math.hypot(a[i][0] - a[j][0], a[i][1] - a[j][1])).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it.each(LANDS)("keeps to the ellipse it is given in %s", (_name, land) => {
    for (const [w, h] of BOXES) {
      for (const [x, y] of spreadOnFoliage(land, w, h, 1.5, 8, sceneRandom(5), land.blossomTree)) {
        const [fx, fy] = toPicture(land, w, h, x, y);
        // a point may sit anywhere in a cell whose middle is inside
        expect(ellipseDistance(land.blossomTree, fx, fy), `${w}x${h}`).toBeLessThan(1.25);
        expect(cellAt(land, w, h, x, y)).toBe("1");
      }
    }
  });

  it("is denser for lights than for blossom, and empty with no box", () => {
    const lights = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, sceneRandom(1)).length;
    const blossom = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.13, 46, sceneRandom(1)).length;
    expect(lights).toBeGreaterThan(blossom);
    expect(blossom).toBeGreaterThan(5);
    expect(spreadOnFoliage(HERO_LANDSCAPE, 0, 0, 0.3, 20, sceneRandom(1))).toEqual([]);
  });
});

describe("drawScene", () => {
  it("draws nothing into an unmeasured box", () => {
    expect(drawScene("winter", HERO_LANDSCAPE, "t", 0, 0)).toBe("");
  });

  it("autumn: one pair of small glowing eyes, in the hero's trees, and none in the band", () => {
    expect(HERO_LANDSCAPE.eyes).toEqual([[0.64, 0.2, 6]]);
    expect(ABOUT_LANDSCAPE.eyes).toEqual([]);
    for (const [w, h] of BOXES) {
      const html = drawScene("autumn", HERO_LANDSCAPE, "t", w, h);
      expect(html.match(/class="season-eyes"/g), `${w}x${h}`).toHaveLength(1);
      // two almond eyes, each with a slit pupil that glances about
      expect(html.match(/class="season-pupil"/g), `${w}x${h}`).toHaveLength(2);
      expect(html.match(/<ellipse rx="[\d.]+" ry="[\d.]+" fill="#1a0f1f"\/>/g), `${w}x${h}`).toHaveLength(2);
      expect(html).not.toMatch(/owl|wing|body/);
      // on screen at every size: a phone shows only the middle of the picture
      const map = coverMap(w, h, HERO_LANDSCAPE.width, HERO_LANDSCAPE.height, HERO_LANDSCAPE.focusX, HERO_LANDSCAPE.focusY);
      const [fx, fy] = HERO_LANDSCAPE.eyes[0];
      expect(map.x(fx), `${w}x${h}`).toBeGreaterThan(0);
      expect(map.x(fx), `${w}x${h}`).toBeLessThan(w);
      expect(map.y(fy), `${w}x${h}`).toBeGreaterThan(0);
      expect(drawScene("autumn", ABOUT_LANDSCAPE, "t", w, h)).not.toContain("season-eyes");
    }
  });

  it("autumn: a few pumpkins on the ground, below the trees, the same every time", () => {
    for (const land of [HERO_LANDSCAPE, ABOUT_LANDSCAPE]) {
      const html = drawScene("autumn", land, "t", 1280, 800);
      expect(html.split(PUMPKIN_ART.src).length - 1).toBe(land.pumpkins.length);
      expect(land.pumpkins.length).toBeGreaterThanOrEqual(2);
      expect(land.pumpkins.length).toBeLessThanOrEqual(5);
      expect(drawScene("autumn", land, "t", 1280, 800)).toBe(html);
      for (const [x, y, size] of land.pumpkins) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(1);
        // the ground is the lower half of both pictures
        expect(y).toBeGreaterThan(0.45);
        expect(y).toBeLessThanOrEqual(1);
        expect(size).toBeGreaterThan(0.03);
        expect(size).toBeLessThan(0.15);
      }
    }
  });

  it("autumn: every pumpkin is a jack-o'-lantern, its candle flickering on its own", () => {
    for (const land of [HERO_LANDSCAPE, ABOUT_LANDSCAPE]) {
      const html = drawScene("autumn", land, "t", 1280, 800);
      // each pumpkin's markup, up to the next one or the end of the scene
      const pumpkins = html.split('<g class="season-pumpkin">').slice(1);
      expect(pumpkins).toHaveLength(land.pumpkins.length);
      const cycles: number[] = [];
      for (const pumpkin of pumpkins) {
        // the lit face laid exactly over the pumpkin, flipped with it
        const box = (src: string) => pumpkin.match(new RegExp(`<image (?:class="[^"]+" )?href="${src}" ([^/]*?)(?: style="[^"]*")?/>`))![1];
        expect(box(PUMPKIN_GLOW_ART.src)).toBe(box(PUMPKIN_ART.src));
        // the face drawn over the pumpkin, the light it throws under it
        expect(pumpkin.indexOf(PUMPKIN_GLOW_ART.src)).toBeGreaterThan(pumpkin.indexOf(PUMPKIN_ART.src));
        expect(pumpkin.indexOf("season-lantern-light")).toBeLessThan(pumpkin.indexOf(PUMPKIN_ART.src));
        expect(pumpkin).toMatch(/fill="url\(#t-lantern-halo\)"/);
        expect(pumpkin).toMatch(/fill="url\(#t-lantern-pool\)"/);
        // face and light on the one candle: the same flicker
        const timings = [...pumpkin.matchAll(/class="season-lantern(?:-light)?"[^>]*style="(animation-duration:([\d.]+)s;animation-delay:[-\d.]+s)"/g)];
        expect(timings).toHaveLength(2);
        expect(timings[0][1]).toBe(timings[1][1]);
        cycles.push(Number(timings[0][2]));
      }
      for (const cycle of cycles) {
        expect(cycle).toBeGreaterThanOrEqual(CANDLE_CYCLE[0]);
        expect(cycle).toBeLessThanOrEqual(CANDLE_CYCLE[1]);
      }
      // no two pumpkins flicker together
      expect(new Set(cycles).size).toBe(cycles.length);
    }
  });

  it("autumn: the candle flickers unevenly and never goes out", () => {
    const steps = keyframes(seasons, "season-candle").map(({ at, declarations }) => [parseFloat(at), Number(declarations.opacity)]);
    expect(steps.length).toBeGreaterThan(8);
    for (const [, opacity] of steps) {
      expect(opacity).toBeGreaterThan(0.7);
      expect(opacity).toBeLessThanOrEqual(1);
    }
    // dips of different depths at uneven intervals, as a flame does
    expect(new Set(steps.map(([, opacity]) => opacity)).size).toBeGreaterThan(6);
    const gaps = steps.slice(1).map(([at], i) => at - steps[i][0]);
    expect(new Set(gaps).size).toBeGreaterThan(3);
  });

  it("the lit face is in public/, the pumpkin's size, as the code states", () => {
    expect(PUMPKIN_GLOW_ART.width).toBe(PUMPKIN_ART.width);
    expect(PUMPKIN_GLOW_ART.height).toBe(PUMPKIN_ART.height);
    for (const art of [PUMPKIN_ART, PUMPKIN_GLOW_ART]) {
      expect(webpSize(join(process.cwd(), "public", art.src))).toEqual([art.width, art.height]);
    }
  });

  it("pumpkins belong to autumn only", () => {
    for (const season of ["winter", "spring", "summer"] as const) {
      expect(drawScene(season, HERO_LANDSCAPE, "t", 1280, 800)).not.toContain(PUMPKIN_ART.src);
    }
  });

  it("the pumpkin and the bat are in public/ at the size the code states", () => {
    for (const art of [PUMPKIN_ART, BAT_ART]) {
      expect(existsSync(join(process.cwd(), "public", art.src))).toBe(true);
      expect(art.width).toBeGreaterThan(0);
      expect(art.height).toBeGreaterThan(0);
    }
  });

  it("winter: lights only, no strings", () => {
    const html = drawScene("winter", HERO_LANDSCAPE, "t", 1280, 800);
    expect(html.match(/class="season-light"/g)!.length).toBeGreaterThan(20);
    // circles only: a wire would be a path or a line
    expect(html).not.toMatch(/<path|<line|<polyline/);
  });

  it.each(LANDS)("winter: in %s every bulb is wired to a circuit, each circuit's bulbs all over the trees", (_name, land) => {
    for (const [w, h] of BOXES) {
      const html = drawScene("winter", land, "t", w, h);
      const bulbs = [...html.matchAll(/<g class="season-light"><circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="(#[0-9a-f]{6})" fill-opacity="\.32"\/><circle [^>]+\/><g class="season-light-lit" data-circuit="(\d)"><circle [^>]+fill="(#[0-9a-f]{6})" fill-opacity="\.6" filter="url\(#t-halo\)"\/><circle [^>]+\/><circle [^>]+\/><\/g><\/g>/g)];
      // every light is a bulb of glass, dim, with its light over it in the same colour
      expect(bulbs.length, `${w}x${h}`).toBe(html.split('class="season-light"').length - 1);
      expect(bulbs.length, `${w}x${h}`).toBeGreaterThan(w >= 1280 ? 20 : 4);
      for (const bulb of bulbs) expect(bulb[5]).toBe(bulb[3]);
      // wired in turn from left to right, so the circuits are even
      const leftToRight = [...bulbs].sort((a, b) => Number(a[1]) - Number(b[1]));
      leftToRight.forEach((bulb, i) => {
        if (i > 0 && leftToRight[i - 1][1] === bulb[1]) return; // two at one x: either order
        expect(Number(bulb[4]), `${w}x${h} bulb ${i}`).toBe(i % CIRCUITS);
      });
      if (bulbs.length < CIRCUITS * 4) continue;
      // and every circuit has bulbs across the trees, not in one clump: some
      // in the left quarter of the lights and some in the right quarter
      const xs = leftToRight.map((bulb) => Number(bulb[1]));
      const leftQuarter = xs[Math.floor(xs.length / 4)];
      const rightQuarter = xs[Math.ceil((xs.length * 3) / 4) - 1];
      for (let circuit = 0; circuit < CIRCUITS; circuit++) {
        const own = bulbs.filter((bulb) => Number(bulb[4]) === circuit).map((bulb) => Number(bulb[1]));
        expect(Math.min(...own), `${w}x${h} circuit ${circuit}`).toBeLessThanOrEqual(leftQuarter);
        expect(Math.max(...own), `${w}x${h} circuit ${circuit}`).toBeGreaterThanOrEqual(rightQuarter);
      }
    }
  });

  it.each(LANDS)("spring: one tree in %s heavy with the owner's blossom, and none off the trees chosen to flower", (_name, land) => {
    const pictures: string[] = [...BLOSSOM_ART, ...PETAL_ART].map((art) => art.src);
    for (const [w, h] of BOXES) {
      const html = drawScene("spring", land, "t", w, h);
      const all = blossomIn(html);
      // the heavy tree is drawn first; the other trees in flower follow it
      const blossom = blossomIn(html.match(/<g class="season-blossom-tree"[\s\S]*?<\/g><\/g>/)![0]);
      for (const [src, x, y] of all) {
        expect(pictures).toContain(src);
        const [fx, fy] = toPicture(land, w, h, x, y);
        expect([land.blossomTree, ...land.blossomMore].some((crown) => ellipseDistance(crown, fx, fy) < 1.25), `${w}x${h} at ${x},${y}`).toBe(true);
        expect(onFoliage(land, w, h, x, y), `${w}x${h} at ${x},${y}`).toBe(true);
      }
      // Heavy wherever the tree is on screen. A phone crops the sides of the
      // picture: it shows part of the hero's crown, and the band's tree not at all.
      const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
      const middle = map.x(land.blossomTree[0]);
      const shown = middle > 0 && middle < w ? (w >= 1280 ? 60 : 25) : -1;
      expect(blossom.length, `${w}x${h}`).toBeGreaterThan(shown);
      for (const [src, x, y] of blossom) {
        expect(pictures).toContain(src);
        const [fx, fy] = toPicture(land, w, h, x, y);
        expect(ellipseDistance(land.blossomTree, fx, fy), `${w}x${h} at ${x},${y}`).toBeLessThan(1.25);
        expect(onFoliage(land, w, h, x, y), `${w}x${h} at ${x},${y}`).toBe(true);
      }
      // the soft, out-of-focus flower is at the back, the sharp ones in front
      const soft = BLOSSOM_ART.find((art) => art.soft)!.src;
      expect(blossom.slice(0, blossom.filter(([src]) => src === soft).length).every(([src]) => src === soft)).toBe(true);
      // no drawn flowers of the old kind
      expect(html).not.toContain('fill="#e2a93b"');
    }
  });

  it("spring: more trees flower in the band, the ones the owner chose, and only the one in the hero", () => {
    expect(HERO_LANDSCAPE.blossomMore).toEqual([]);
    expect(ABOUT_LANDSCAPE.blossomMore).toHaveLength(6);
    const html = drawScene("spring", ABOUT_LANDSCAPE, "t", 1440, 900);
    expect(html.match(/<g class="season-blossom-tree"/g)).toHaveLength(7);
    const flowers = blossomIn(html).map(([, x, y]) => toPicture(ABOUT_LANDSCAPE, 1440, 900, x, y));
    ABOUT_LANDSCAPE.blossomMore.forEach((crown, i) => {
      // each has foliage to flower on, and flowers
      expect(flowers.filter(([fx, fy]) => ellipseDistance(crown, fx, fy) < 1.25).length, `tree ${i}`).toBeGreaterThan(3);
      // none is the heavy tree over again
      expect(ellipseDistance(ABOUT_LANDSCAPE.blossomTree, crown[0], crown[1]), `tree ${i}`).toBeGreaterThan(0.6);
    });
    // two of them on the left bank, behind the words
    expect(ABOUT_LANDSCAPE.blossomMore.filter(([x]) => x < 0.4)).toHaveLength(2);
    expect(drawScene("spring", ABOUT_LANDSCAPE, "t", 1440, 900)).toBe(html);
  });

  /** Spring's paper lanterns: where each hangs, its cord, its size, and its sway. */
  const lanternsIn = (html: string) =>
    [...html.matchAll(/<g class="season-paper-lantern" transform="translate\(([-\d.]+) ([-\d.]+)\)"><circle class="season-paper-bloom" cy="([\d.]+)" r="([\d.]+)" fill="url\(#t-paper-bloom\)" style="animation-duration:([\d.]+)s;animation-delay:([-\d.]+)s"\/><g class="season-paper-sway" style="animation-duration:([\d.]+)s;animation-delay:([-\d.]+)s"><line y2="([\d.]+)"[^>]*\/><use href="#t-lantern" transform="translate\(0 ([\d.]+)\) scale\(([\d.]+)\)"\/>/g)].map((m) => ({
      x: Number(m[1]), y: Number(m[2]), bloom: Number(m[4]), cycle: Number(m[5]), delay: Number(m[6]), swayCycle: Number(m[7]), cord: Number(m[9]), size: Number(m[11]),
    }));

  it.each(LANDS)("spring: small paper lanterns hang at random in the leaves of %s, never on a line or on the wood", (_name, land) => {
    for (const [w, h] of BOXES) {
      const html = drawScene("spring", land, "t", w, h);
      const lanterns = lanternsIn(html);
      expect(html.match(/class="season-paper-lantern"/g) ?? []).toHaveLength(lanterns.length);
      // no line strung between them
      expect(html).not.toMatch(/season-lantern-line|<polyline points="[^"]{40,}"/);
      const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
      const tall = land.height * map.scale * land.lanternSize;
      // small: a fiftieth of the picture's height or so, well under a tree-top cell and a half
      expect(land.lanternSize).toBeLessThan(0.016);
      for (const lantern of lanterns) {
        const label = `${w}x${h} at ${lantern.x},${lantern.y}`;
        expect(lantern.size, label).toBeGreaterThan(tall * 0.79);
        expect(lantern.size, label).toBeLessThan(tall * 1.21);
        // on a short cord, its light well beyond its paper
        expect(lantern.cord, label).toBeLessThan(lantern.size * 0.81);
        expect(lantern.bloom, label).toBeGreaterThan(lantern.size * 2);
        // in one of the trees chosen for them
        const [fx, fy] = toPicture(land, w, h, lantern.x, lantern.y);
        expect(land.lanternTrees.some(([x0, x1, y0, y1]) => fx >= x0 && fx <= x1 && fy >= y0 && fy <= y1), label).toBe(true);
        // among the leaves from where it hangs to its foot, and nowhere over the wood
        for (const part of [0, 0.5, 1]) {
          const y = lantern.y + lantern.cord + lantern.size * part;
          expect(onFoliage(land, w, h, lantern.x, y), `${label} leaves ${part}`).toBe(true);
          for (const side of [-0.4, 0, 0.4]) expect(woodAt(land, w, h, lantern.x + lantern.size * side, y), `${label} wood ${part} ${side}`).toBe(false);
        }
        // whole on screen
        expect(lantern.x - lantern.size / 2, label).toBeGreaterThan(0);
        expect(lantern.x + lantern.size / 2, label).toBeLessThan(w);
        // its sway and its light keep one time, its own
        expect(lantern.swayCycle).toBe(lantern.cycle);
        expect(lantern.cycle).toBeGreaterThanOrEqual(LANTERN_SWAY[0]);
        expect(lantern.cycle).toBeLessThanOrEqual(LANTERN_SWAY[1]);
        expect(lantern.delay).toBeLessThanOrEqual(0);
        expect(lantern.delay).toBeGreaterThanOrEqual(-lantern.cycle);
      }
      // scattered: no two nearer than LANTERN_GAP tree-top cells
      const cell = (land.width / MASK_COLS) * map.scale;
      lanterns.forEach((a, i) => lanterns.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(cell * LANTERN_GAP - 0.2)));
      // (to the hundredth of a second, two may chance on the same)
      expect(new Set(lanterns.map((lantern) => lantern.cycle)).size).toBeGreaterThanOrEqual(lanterns.length - 1);
      expect(drawScene("spring", land, "t", w, h)).toBe(html);
      // a few wherever the trees are on screen (a phone crops the band's away), never a crowd
      const shown = land.lanternTrees.some(([x0, x1]) => map.x((x0 + x1) / 2) > 0 && map.x((x0 + x1) / 2) < w);
      if (shown && w >= 1280) expect(lanterns.length, `${w}x${h}`).toBeGreaterThanOrEqual(3);
      expect(lanterns.length, `${w}x${h}`).toBeLessThanOrEqual(12);
      // not in a row: they hang at many heights
      if (lanterns.length >= 4) expect(Math.max(...lanterns.map((l) => l.y)) - Math.min(...lanterns.map((l) => l.y))).toBeGreaterThan(tall * 2.5);
    }
  });

  it("spring: the hero's lanterns keep right of the words and above the library stamp, and a phone shows some of them", () => {
    for (const [x0, , y0, y1] of HERO_LANDSCAPE.lanternTrees) {
      expect(x0).toBeGreaterThan(0.5);
      expect(y1).toBeLessThan(0.4);
      // below the nav, and the corner with the signature is left clear
      expect(x0 >= 0.87 ? y0 : 1).toBeGreaterThanOrEqual(0.2);
    }
    expect(lanternsIn(drawScene("spring", HERO_LANDSCAPE, "t", 390, 844)).length).toBeGreaterThanOrEqual(2);
  });

  it.each(LANDS)("spring: no lantern hangs in the tree tops of %s, only from the middle and lower boughs", (_name, land) => {
    // the top quarter of the tree in flower's crown is clear of lanterns
    const [, ty, , ry] = land.blossomTree;
    const top = ty - ry + (ry * 2) / 4;
    for (const [w, h] of BOXES) {
      for (const lantern of lanternsIn(drawScene("spring", land, "t", w, h))) {
        expect(toPicture(land, w, h, lantern.x, lantern.y)[1], `${w}x${h} at ${lantern.x},${lantern.y}`).toBeGreaterThanOrEqual(top);
      }
    }
  });

  it.each(LANDS)("spring: a soft light in the trees of %s where the owner asked, subtle, breathing with the rest", (_name, land) => {
    const [w, h] = [1440, 900];
    const html = drawScene("spring", land, "t", w, h);
    const glows = [...html.matchAll(/<g class="season-soft-glow">(.*?)<\/g>/g)];
    expect(glows).toHaveLength(land.glows.length);
    expect(land.glows.length).toBeGreaterThan(0);
    land.glows.forEach(([x, y, rx, ry, strength], i) => {
      const layers = [...glows[i][1].matchAll(/<ellipse cx="([-\d.]+)" cy="([-\d.]+)" rx="[\d.]+" ry="[\d.]+" fill="url\(#t-crown\)" fill-opacity="([\d.]+)"\/>/g)];
      expect(layers).toHaveLength(Math.ceil(strength));
      // the layers together give its strength
      expect(layers.reduce((sum, m) => sum + Number(m[3]), 0)).toBeCloseTo(strength, 1);
      for (const m of layers) expect(Number(m[3])).toBeLessThanOrEqual(1);
      const [fx, fy] = toPicture(land, w, h, Number(layers[0][1]), Number(layers[0][2]));
      expect(fx).toBeCloseTo(x, 2);
      expect(fy).toBeCloseTo(y, 2);
      // a soft light in the trees, never a flood: smaller than the tree in flower's crown
      expect(rx * ry).toBeLessThan(land.blossomTree[2] * land.blossomTree[3]);
    });
    // behind the blossom, with the rest of the trees' glow
    expect(html.indexOf('class="season-soft-glow"')).toBeLessThan(html.indexOf('class="season-blossom-tree"'));
  });

  it("spring's soft light: under the hero's signature, and on the band's two trees behind the words, laid on more there as the words dim it", () => {
    expect(HERO_LANDSCAPE.glows).toHaveLength(1);
    const [hx, hy, , , hs] = HERO_LANDSCAPE.glows[0];
    expect(hx).toBeGreaterThan(0.85);
    expect(hy).toBeLessThan(0.34);
    expect(hs).toBeLessThanOrEqual(1);
    // the band's are on its two left-bank trees in flower, under the words' veil
    expect(ABOUT_LANDSCAPE.glows).toHaveLength(2);
    for (const [x, y, , , strength] of ABOUT_LANDSCAPE.glows) {
      expect(ABOUT_LANDSCAPE.blossomMore.some((crown) => ellipseDistance(crown, x, y) < 0.3)).toBe(true);
      expect(x).toBeLessThan(0.4);
      expect(strength).toBeGreaterThan(1);
    }
    const css = readFileSync(join(process.cwd(), "src/app/seasons.css"), "utf8");
    expect(css).toMatch(/\.season-soft-glow,\n\.season-uplight \{\n  animation/);
    expect(css.slice(css.indexOf("/* ── Reduced motion"))).toContain(".season-soft-glow,");
  });

  it("the wood of each picture is a full mask, with trunks and leaves both in the tree tops", () => {
    for (const [, land] of LANDS) {
      expect(land.trunks).toHaveLength(TRUNK_COLS * TRUNK_ROWS);
      expect(land.trunks).toMatch(/^[01]+$/);
      // some of the foliage is over wood (a lantern must not hang there), and most of the tree in flower is clear of it
      let wood = 0;
      let clear = 0;
      for (let i = 0; i < land.mask.length; i++) {
        if (land.mask.charAt(i) !== "1") continue;
        const fx = ((i % MASK_COLS) + 0.5) / MASK_COLS;
        const fy = (Math.floor(i / MASK_COLS) + 0.5) / MASK_ROWS;
        const isWood = land.trunks.charAt(Math.floor(fy * TRUNK_ROWS) * TRUNK_COLS + Math.floor(fx * TRUNK_COLS)) === "1";
        if (isWood) wood++;
        else if (ellipseDistance(land.blossomTree, fx, fy) <= 1) clear++;
      }
      expect(wood).toBeGreaterThan(10);
      expect(clear).toBeGreaterThan(cellsInCrown(land) * 0.6);
    }
  });

  it("spring: the paper lantern is the festival's: wider at the top, three faces, a blossom crest, a strip of paper below", () => {
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1280, 800);
    const lantern = html.match(/<g id="t-lantern">([\s\S]*?)<\/g><\/defs>/)![1];
    const [body] = [...lantern.matchAll(/<polygon points="([^"]+)" fill="url\(#t-paper\)"\/>/g)].map((m) => m[1].split(" ").map((point) => point.split(",").map(Number)));
    const [topLeft, topRight, footRight, footLeft] = body;
    expect(topRight[0] - topLeft[0]).toBeGreaterThan((footRight[0] - footLeft[0]) * 1.4);
    expect(footLeft[1] - topLeft[1]).toBeGreaterThan(topRight[0] - topLeft[0]);
    // two side faces turned from the light, either side of the lit middle one
    expect(lantern.match(/<polygon points="[^"]+" fill="#e8668a" fill-opacity="\.26"\/>/g)).toHaveLength(2);
    expect(lantern).toContain('fill="url(#t-lamp)"');
    // five petals
    expect(lantern.match(/<ellipse cy="-\.07"[^>]*transform="rotate\(\d+\)"\/>/g)).toHaveLength(5);
    // the strip hangs below the foot
    expect(lantern).toMatch(/<rect x="-\.034" y="1\.055" width="\.068" height="\.7"/);
    // no writing on it: no festival's name to get wrong
    expect(html).not.toContain("<text");
  });

  it.each(LANDS)("spring: the trees glow in %s: light in the tree tops, brighter nearer the tree in flower, its crown lit, a pool at its foot", (_name, land) => {
    const [w, h] = [1440, 900];
    const html = drawScene("spring", land, "t", w, h);
    // behind the blossom, the lanterns in front of it
    expect(html.indexOf('class="season-tree-glow"')).toBeLessThan(html.indexOf('class="season-blossom-tree"'));
    expect(html.lastIndexOf('class="season-blossom-tree"')).toBeLessThan(html.indexOf('class="season-uplight"'));
    expect(html.indexOf('class="season-uplight"')).toBeLessThan(html.indexOf('class="season-paper-lantern"'));
    const tops = [...html.match(/<g class="season-tree-tops"[^>]*>(.*?)<\/g>/)![1].matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="[\d.]+" fill-opacity="([\d.]+)"\/>/g)].map((m) => {
      const [fx, fy] = toPicture(land, w, h, Number(m[1]), Number(m[2]));
      const [tx, ty, rx, ry] = land.blossomTree;
      return { x: Number(m[1]), y: Number(m[2]), off: Math.hypot((fx - tx) / rx, (fy - ty) / ry), light: Number(m[3]) };
    });
    expect(tops.length).toBeGreaterThan(8);
    for (const top of tops) {
      expect(onFoliage(land, w, h, top.x, top.y), `${top.x},${top.y}`).toBe(true);
      // soft: never more than half opaque, and gone GLOW_REACH tree-widths off
      expect(top.light).toBeLessThan(0.5);
      expect(top.off).toBeLessThan(GLOW_REACH);
    }
    const mean = (list: typeof tops) => list.reduce((sum, top) => sum + top.light, 0) / list.length;
    expect(mean(tops.filter((top) => top.off < 2))).toBeGreaterThan(mean(tops.filter((top) => top.off > 3)));
    // one crown glow for each tree in flower, the heavy tree's first and widest
    const crowns = [...html.matchAll(/<ellipse class="season-crown-glow" cx="([-\d.]+)" cy="([-\d.]+)" rx="([\d.]+)"/g)];
    expect(crowns).toHaveLength(1 + land.blossomMore.length);
    const [fx, fy] = toPicture(land, w, h, Number(crowns[0][1]), Number(crowns[0][2]));
    expect(fx).toBeCloseTo(land.blossomTree[0], 2);
    expect(fy).toBeCloseTo(land.blossomTree[1], 2);
    // the pool on the grass under it, below the crown, and a lamp either side
    const pool = html.match(/<ellipse class="season-ground-pool" cx="([-\d.]+)" cy="([-\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/)!;
    expect(toPicture(land, w, h, Number(pool[1]), Number(pool[2]))[1]).toBeGreaterThan(land.blossomTree[1] + land.blossomTree[3]);
    expect(Number(pool[3])).toBeGreaterThan(Number(pool[4]) * 2);
    const lamps = [...html.matchAll(/<circle class="season-ground-lamp" cx="([-\d.]+)"/g)].map((m) => Number(m[1]));
    expect(lamps).toHaveLength(2);
    expect(lamps[0]).toBeLessThan(Number(pool[1]));
    expect(lamps[1]).toBeGreaterThan(Number(pool[1]));
  });

  it("spring: the light is warm and pale, never a hard colour, and fades to nothing", () => {
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1280, 800);
    for (const name of ["paper-bloom", "crown", "pool", "lamp"]) {
      const stops = [...html.match(new RegExp(`<radialGradient id="t-${name}"[^>]*>(.*?)</radialGradient>`))![1].matchAll(/stop-color="#([0-9a-f]{6})" stop-opacity="([\d.]+)"/g)];
      expect(stops.length, name).toBeGreaterThan(2);
      expect(Number(stops[stops.length - 1][2]), name).toBe(0);
      for (const [, hex, opacity] of stops) {
        const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
        // pale and warm: red the strongest, nothing dark
        expect(r, name).toBeGreaterThanOrEqual(Math.max(g, b));
        expect(Math.min(r, g, b), name).toBeGreaterThan(170);
        expect(Number(opacity), name).toBeLessThan(1);
      }
    }
  });

  it("spring: lanterns sway and the light breathes gently, and hold still with reduced motion", () => {
    const turns = keyframes(seasons, "season-paper-sway").flatMap(({ declarations }) =>
      [...(declarations.transform ?? "").matchAll(/rotate\((-?[\d.]+)deg\)/g)].map((m) => Number(m[1])),
    );
    expect(turns.length).toBeGreaterThan(1);
    expect(Math.max(...turns)).toBeLessThanOrEqual(3);
    expect(Math.min(...turns)).toBeGreaterThanOrEqual(-3);
    expect(Math.max(...turns)).toBe(-Math.min(...turns));
    // from where it hangs
    expect(rule(seasons, ".season-paper-sway")["transform-origin"]).toBe("50% 0");
    const dims = keyframes(seasons, "season-paper-breathe").flatMap(({ declarations }) => (declarations.opacity === undefined ? [] : [Number(declarations.opacity)]));
    expect(dims.length).toBeGreaterThan(1);
    // never out, nor near it: a light breathing, not a flash
    expect(Math.min(...dims)).toBeGreaterThan(0.75);
    const still = allRules(media(seasons, "(prefers-reduced-motion: reduce)"));
    for (const piece of [".season-paper-sway", ".season-paper-bloom", ".season-crown-glow", ".season-soft-glow", ".season-uplight"]) {
      expect(still.some(({ selector, declarations }) => selector.split(", ").includes(piece) && declarations.animation === "none"), piece).toBe(true);
    }
  });

  it("spring's light belongs to spring only", () => {
    for (const season of ["autumn", "winter", "summer"] as const) {
      for (const [, land] of LANDS) expect(drawScene(season, land, "t", 1280, 800)).not.toMatch(/season-paper|season-tree-glow|season-crown-glow|season-uplight/);
    }
  });

  it("spring: the crown is round, thinning and smaller towards its edge", () => {
    // a laptop, where the whole crown is on screen (a wide screen crops its top)
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1440, 900);
    // the sharp flowers: not the soft one at the back, nor the loose petals
    const sharp = blossomIn(html).filter(([src]) => BLOSSOM_ART.some((art) => art.src === src && !art.soft));
    const reach = sharp.map(([, x, y, bw, bh]) => {
      const [fx, fy] = toPicture(HERO_LANDSCAPE, 1440, 900, x, y);
      return [ellipseDistance(HERO_LANDSCAPE.blossomTree, fx, fy), Math.max(bw, bh)];
    });
    const middle = reach.filter(([d]) => d < 0.6);
    const edge = reach.filter(([d]) => d > 0.9);
    const mean = (list: number[][]) => list.reduce((sum, [, size]) => sum + size, 0) / list.length;
    expect(middle.length).toBeGreaterThan(10);
    expect(edge.length).toBeGreaterThan(0);
    expect(mean(edge)).toBeLessThan(mean(middle));
    // thinner: fewer flowers for the area, the middle (inside 0.6) against the rim (0.9 to 1.2)
    expect(edge.length / (1.2 ** 2 - 0.9 ** 2)).toBeLessThan(middle.length / 0.6 ** 2);
  });

  it("spring: blossom in clumps, of many sizes, not one even carpet", () => {
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1440, 900);
    const sizes = blossomIn(html).map(([, , , bw, bh]) => Math.max(bw, bh)).sort((a, b) => a - b);
    const map = coverMap(1440, 900, HERO_LANDSCAPE.width, HERO_LANDSCAPE.height, HERO_LANDSCAPE.focusX, HERO_LANDSCAPE.focusY);
    const cell = (HERO_LANDSCAPE.width / MASK_COLS) * map.scale;
    const at = (share: number) => sizes[Math.floor(sizes.length * share)];
    // most flowers smaller than a tree-top cell, and a wide spread of sizes
    expect(at(0.5)).toBeLessThan(cell * 0.8);
    expect(at(0.9) / at(0.1)).toBeGreaterThan(2.2);
    // single petals among the flowers
    expect(blossomIn(html).some(([src]) => src.includes("/petal-"))).toBe(true);
  });

  it("spring: the blossom is soft and a little see-through, the far flowers softer than the near", () => {
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1280, 800);
    expect(html).toMatch(/<g class="season-blossom-tree" opacity="0?\.\d+">/);
    const far = html.match(/<g filter="url\(#t-far\)">(.*?)<\/g><g filter="url\(#t-near\)">/)![1];
    expect(far.match(/<image /g)!.length).toBeGreaterThan(20);
    const blur = (name: string) => Number(html.match(new RegExp(`<filter id="t-${name}"[^>]*><feGaussianBlur stdDeviation="([\\d.]+)"`))![1]);
    expect(blur("far")).toBeGreaterThan(blur("near"));
    expect(blur("near")).toBeGreaterThan(0);
    for (const m of html.matchAll(/<image [^>]*opacity="([\d.]+)"/g)) expect(Number(m[1])).toBeLessThanOrEqual(0.9);
  });

  it("spring: dew, mostly in the grass and a little on the leaves, and nothing in the sky: no beams, no clouds", () => {
    for (const [, land] of LANDS) {
      const html = drawScene("spring", land, "t", 1280, 800);
      expect(drawScene("spring", land, "t", 1280, 800)).toBe(html);
      // drops are beads that flash into sparkles: the only shapes are the two
      // sparkles, drawn once among the definitions; nothing in the sky
      expect(html.replace(/<defs>[\s\S]*?<\/defs>/g, "")).not.toMatch(/<path|season-beam|season-cloud|season-glint|season-sparkle|season-glisten/);
      expect(html.match(/<path id="t-spark[48]"/g)).toHaveLength(2);
      expect(html.match(/<use href="#t-spark[48]"/g)).toHaveLength(dewIn(html).length);
      const dew = dewIn(html);
      const leaves = dew.filter((drop) => drop.kind === "leaf");
      const grass = dew.filter((drop) => drop.kind === "grass");
      expect(leaves.length + grass.length).toBe(dew.length);
      expect(html.match(/class="season-dewdrop"/g)).toHaveLength(dew.length);
      // a little on the leaves; at least two and a half times as much in the grass
      expect(leaves.length).toBeGreaterThan(3);
      expect(grass.length).toBeGreaterThan(leaves.length * 2.5);
      for (const { x, y } of leaves) expect(onFoliage(land, 1280, 800, x, y), `${x},${y}`).toBe(true);
      for (const { x, y } of grass) {
        const [fx, fy] = toPicture(land, 1280, 800, x, y);
        expect(land.dew.some(([x0, x1, y0, y1]) => fx >= x0 && fx <= x1 && fy >= y0 && fy <= y1), `${fx},${fy}`).toBe(true);
      }
      const all = land.dew.reduce((sum, zone) => sum + zone[4], 0);
      // a drop right at the foot of a cropped picture may be off screen
      expect(grass.length).toBeGreaterThan(all * 0.8);
      expect(grass.length).toBeLessThanOrEqual(all);
    }
    // the hero's grass is all on screen
    expect(dewIn(drawScene("spring", HERO_LANDSCAPE, "t", 1280, 800)).filter((drop) => drop.kind === "grass")).toHaveLength(
      HERO_LANDSCAPE.dew.reduce((sum, zone) => sum + zone[4], 0),
    );
  });

  it("spring: each drop glitters at its own random moments, never in step", () => {
    for (const [name, land] of LANDS) {
      for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
        const dew = dewIn(drawScene("spring", land, "t", w, h));
        if (dew.length < 8) continue;
        const label = `${name} ${w}`;
        // every drop on its own cycle, across the whole range
        expect(new Set(dew.map((drop) => drop.cycle)).size, label).toBeGreaterThan(dew.length * 0.8);
        for (const drop of dew) {
          expect(drop.cycle).toBeGreaterThanOrEqual(GLITTER_CYCLE[0]);
          expect(drop.cycle).toBeLessThanOrEqual(GLITTER_CYCLE[1]);
          // started somewhere in its cycle already
          expect(drop.delay).toBeLessThanOrEqual(0);
          expect(drop.delay).toBeGreaterThanOrEqual(-drop.cycle);
        }
        // both patterns of spark, in a fair mix
        const alt = dew.filter((drop) => drop.alt).length;
        expect(alt, label).toBeGreaterThan(dew.length * 0.2);
        expect(alt, label).toBeLessThan(dew.length * 0.8);
        // no wave across the picture: when a drop sparks has nothing to do with
        // where it is (measured where there are drops enough to tell)
        if (dew.length < 25) continue;
        const phase = dew.map((drop) => -drop.delay / drop.cycle);
        const xs = dew.map((drop) => drop.x);
        const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;
        const [mx, mp] = [mean(xs), mean(phase)];
        const cov = xs.reduce((sum, x, i) => sum + (x - mx) * (phase[i] - mp), 0);
        const spread = Math.sqrt(xs.reduce((sum, x) => sum + (x - mx) ** 2, 0) * phase.reduce((sum, p) => sum + (p - mp) ** 2, 0));
        expect(Math.abs(cov / spread), label).toBeLessThan(0.4);
      }
    }
  });

  it("spring: a drop flashes into a sparkle: eight points, long and short by turns, or four on a small one", () => {
    // the tips of a sparkle path, from its middle: the ends of each curve
    const tips = (d: string) => [...d.matchAll(/(?:M|Q[-\d.]+ [-\d.]+ )([-\d.]+) ([-\d.]+)/g)].map((m) => Math.hypot(Number(m[1]), Number(m[2])));
    const waists = (d: string) => [...d.matchAll(/Q([-\d.]+) ([-\d.]+)/g)].map((m) => Math.hypot(Number(m[1]), Number(m[2])));
    const eight = tips(sparkle(8)).slice(0, 8);
    expect(eight).toHaveLength(8);
    eight.forEach((radius, k) => expect(radius, `point ${k}`).toBeCloseTo(k % 2 === 0 ? 1 : 0.56, 2));
    const four = tips(sparkle(4)).slice(0, 4);
    expect(four).toHaveLength(4);
    for (const radius of four) expect(radius).toBeCloseTo(1, 2);
    // the sides curve in close to the middle: fine points, a solid middle
    for (const radius of [...waists(sparkle(8)), ...waists(sparkle(4))]) expect(radius).toBeLessThan(0.2);
    // the long points up, down and to the sides
    expect(sparkle(8).startsWith("M0 -1")).toBe(true);

    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1440, 900);
    const uses = [...html.matchAll(/<use href="#t-spark(\d)" transform="translate\([^)]+\) rotate\(([-\d.]+)\) scale\(([\d.]+)\)"/g)];
    const big = uses.filter((m) => m[1] === "8");
    // most drops flash the eight-pointed one, the rest the four
    expect(big.length).toBeGreaterThan(uses.length * 0.5);
    expect(big.length).toBeLessThan(uses.length * 0.85);
    // of many sizes and tilts, never all alike
    expect(new Set(uses.map((m) => m[3])).size).toBeGreaterThan(uses.length * 0.5);
    expect(new Set(uses.map((m) => m[2])).size).toBeGreaterThan(uses.length * 0.5);
    for (const m of uses) expect(Math.abs(Number(m[2]))).toBeLessThanOrEqual(12);
  });

  it("spring: the glitter is a brief spark, two to a cycle, unevenly spaced, and dark the rest of the time", () => {
    const sparksIn = (name: string) => {
      // every step, each of a shared step's stops on its own, in order
      const steps = keyframes(seasons, name)
        .filter(({ declarations }) => declarations.opacity !== undefined)
        .flatMap(({ at, declarations }) => at.split(", ").map((stop) => [parseFloat(stop), Number(declarations.opacity)]))
        .sort(([a], [b]) => a - b);
      // each spark: a run of lit steps between two dark ones
      const sparks: { from: number; to: number; peak: number; at: number }[] = [];
      steps.forEach(([when, opacity], i) => {
        if (opacity === 0) return;
        const last = sparks[sparks.length - 1];
        if (last && steps[i - 1][1] > 0) {
          if (opacity > last.peak) Object.assign(last, { peak: opacity, at: when });
          return;
        }
        sparks.push({ from: steps[i - 1][0], to: steps.slice(i).find(([, o]) => o === 0)![0], peak: opacity, at: when });
      });
      return sparks;
    };
    for (const name of ["season-glitter", "season-glitter-alt"]) {
      const sparks = sparksIn(name);
      expect(sparks, name).toHaveLength(2);
      // from dark to dark within 4 % of the cycle: a blink, long enough to see its shape
      for (const spark of sparks) {
        expect(spark.to - spark.from, `${name} ${spark.at}%`).toBeLessThanOrEqual(4);
        expect(spark.to - spark.from, `${name} ${spark.at}%`).toBeGreaterThanOrEqual(3);
      }
      // the second spark is not halfway: the gaps between sparks differ
      expect(Math.abs(sparks[1].from - sparks[0].from - 50), name).toBeGreaterThan(5);
      expect(Math.max(...sparks.map((spark) => spark.peak)), name).toBe(1);
    }
    // the two patterns space their sparks differently
    expect(Math.abs(sparksIn("season-glitter")[1].from - sparksIn("season-glitter-alt")[1].from)).toBeGreaterThan(10);
  });

  it("spring: grass dew is smaller further off, up the picture, and larger near the foot", () => {
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1440, 900);
    const drops = [...html.matchAll(/<g class="season-dewdrop" data-on="grass" transform="translate\([-\d.]+ ([-\d.]+)\)">.*?<ellipse rx="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const far = drops.filter(([y]) => y < 450).map(([, r]) => r);
    const near = drops.filter(([y]) => y > 700).map(([, r]) => r);
    const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;
    expect(far.length).toBeGreaterThan(5);
    expect(near.length).toBeGreaterThan(5);
    expect(mean(near)).toBeGreaterThan(mean(far) * 1.3);
  });

  it("spring's blossom pictures are in public/ at the size the code states", () => {
    for (const art of BLOSSOM_ART) {
      const file = join(process.cwd(), "public", art.src);
      expect(existsSync(file)).toBe(true);
      expect(webpSize(file)).toEqual([art.width, art.height]);
    }
    // the same pictures that fall
    expect([...FALLING_ART.spring.large].sort()).toEqual(BLOSSOM_ART.map((art) => art.src).sort());
  });

  it("summer: fireflies", () => {
    const html = drawScene("summer", HERO_LANDSCAPE, "t", 390, 780);
    expect(html.match(/class="season-firefly"/g)).toHaveLength(46);
  });

  it("gives each landscape its own filter ids", () => {
    expect(drawScene("winter", HERO_LANDSCAPE, "hero-scene", 800, 600)).toContain('id="hero-scene-halo"');
    expect(drawScene("winter", ABOUT_LANDSCAPE, "about-scene", 800, 600)).toContain("url(#about-scene-halo)");
  });
});

describe("drawGround", () => {
  it("draws a drift, a flower bed and tall grass, the same every time", () => {
    for (const season of ["winter", "spring", "summer"] as const) {
      const svg = drawGround(season, "#221d1a");
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).toBe(drawGround(season, "#221d1a"));
    }
    expect(drawGround("winter", "#000")).toContain('fill="#fbf7ef"');
    expect(drawGround("spring", "#000").match(/fill="#e9b93c"/g)).toHaveLength(46);
    expect(drawGround("summer", "#000")).toContain("<ellipse");
  });
});

describe("falling artwork", () => {
  it("every listed file is in public/, and each season has both whole and loose pieces", () => {
    for (const [season, art] of Object.entries(FALLING_ART)) {
      expect(art.large.length, season).toBeGreaterThan(0);
      expect(art.small.length, season).toBeGreaterThan(0);
      for (const src of [...art.large, ...art.small]) {
        expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
      }
    }
  });

  it("has nothing for autumn, whose leaves are untouched", () => {
    expect(Object.keys(FALLING_ART)).not.toContain("autumn");
  });
});

/** A dandelion clock's head is the top quarter of its picture. */
const CLOCK_HEAD = 0.25;

/** A length as summer's ground gives its own: "calc(Apx + Bvw)" or "calc(Bvw - Apx)", or a share of the strip ("N%"). */
function cssLength(value: string, vw: number, strip: number): number {
  if (value.endsWith("%")) return (parseFloat(value) / 100) * strip;
  let total = 0;
  for (const [, sign, amount, unit] of value.matchAll(/([+-]?)\s*([\d.]+)(px|vw)/g)) {
    total += (sign === "-" ? -1 : 1) * (unit === "vw" ? (Number(amount) / 100) * vw : Number(amount));
  }
  return total;
}

/** How high a standing clock's top comes above the foot of the strip, and how tall it is, on a page `vw` wide. */
function standingAt(clock: Standing, vw: number, strip: number) {
  const height = cssLength(clock.height, vw, strip);
  // leaning about its foot lowers its top a little
  return { top: cssLength(clock.bottom, vw, strip) + height * Math.cos(((clock.tilt ?? 0) * Math.PI) / 180), height };
}

/**
 * The round head of a dandelion clock picture: the largest piece of bright,
 * near-neutral white in it (the pale green stem is not), its holes filled.
 * Returns its width over its height, how much of its box it fills (a whole
 * disc fills 0.785; the half-blown clock, 0.54), its height as a share of the
 * drawing's, and its size in pixels.
 */
async function clockHead(file: string) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let top = h;
  let bottom = -1;
  const bright = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (y * w + x) * 4;
      if (data[at + 3] > 60) [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
      const lo = Math.min(data[at], data[at + 1], data[at + 2]);
      const hi = Math.max(data[at], data[at + 1], data[at + 2]);
      if (data[at + 3] > 150 && lo > 195 && hi - lo < 35) bright[y * w + x] = 1;
    }
  }
  // grown by 2 px, so the head's fine strokes do not split it
  const grown = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!bright[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) grown[(y + dy) * w + x + dx] = 1;
    }
  }
  // the largest connected piece
  const seen = new Uint8Array(w * h);
  let largest: number[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!grown[start] || seen[start]) continue;
    const piece = [start];
    seen[start] = 1;
    for (let k = 0; k < piece.length; k++) {
      const i = piece[k];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && grown[j] && !seen[j]) [seen[j], piece[piece.length]] = [1, j];
      }
    }
    if (piece.length > largest.length) largest = piece;
  }
  const xs = largest.map((i) => i % w);
  const ys = largest.map((i) => Math.floor(i / w));
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [bw, bh] = [Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1];
  // its holes filled: everything in its box but what is reached from the box's edge
  const inside = new Uint8Array(bw * bh);
  for (let k = 0; k < largest.length; k++) inside[(ys[k] - y0) * bw + xs[k] - x0] = 1;
  const outside = new Uint8Array(bw * bh);
  const queue: number[] = [];
  for (let i = 0; i < bw * bh; i++) {
    const x = i % bw;
    const y = (i - x) / bw;
    if ((x === 0 || y === 0 || x === bw - 1 || y === bh - 1) && !inside[i]) [outside[i], queue[queue.length]] = [1, i];
  }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    const x = i % bw;
    for (const j of [x > 0 ? i - 1 : -1, x < bw - 1 ? i + 1 : -1, i - bw, i + bw]) {
      if (j >= 0 && j < bw * bh && !inside[j] && !outside[j]) [outside[j], queue[queue.length]] = [1, j];
    }
  }
  return { aspect: bw / bh, fill: 1 - queue.length / (bw * bh), share: bh / (bottom - top + 1), width: bw, height: bh };
}

describe("ground artwork", () => {
  it("lists every season with art, in the seasons' order, each with its own", () => {
    expect(GROUND_ART_SEASONS.map(([season]) => season)).toEqual(SEASONS.filter((s) => s !== "autumn" && GROUND_ART[s]));
    for (const [season, art] of GROUND_ART_SEASONS) expect(art).toBe(GROUND_ART[season]);
  });

  it("every listed pile is in public/", () => {
    for (const art of Object.values(GROUND_ART)) {
      const front = [art.front, art.behind].flatMap((row) => [...(row?.desktop ?? []), ...(row?.mobile ?? [])]);
      const standing = [...(art.standing?.desktop ?? []), ...(art.standing?.mobile ?? [])];
      for (const src of [art.main ?? [], art.second ?? [], ...standing.map((piece) => piece.src), ...front.map((piece) => piece.src)].flat()) {
        expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
      }
    }
  });

  it("stands in for autumn's two pictures, taking several mains in turn", () => {
    expect(groundArtSrc("spring", "/seasons/autumn/pile-alt.png", 5)).toBe("/seasons/spring/pile-alt.webp");
    expect(groundArtSrc("spring", "/seasons/autumn/pile-main.png", 0)).toBe("/seasons/spring/pile-main-1.webp");
    expect(groundArtSrc("spring", "/seasons/autumn/pile-main.png", 1)).toBe("/seasons/spring/pile-alt.webp");
    expect(groundArtSrc("spring", "/seasons/autumn/pile-main.png", 2)).toBe("/seasons/spring/pile-main-1.webp");
  });

  it("summer has no piles: its tufts are its ground", () => {
    for (const [autumnSrc, index] of [["/seasons/autumn/pile-main.png", 0], ["/seasons/autumn/pile-main.png", 3], ["/seasons/autumn/pile-alt.png", 6]] as const) {
      expect(groundArtSrc("summer", autumnSrc, index)).toBeUndefined();
    }
    expect(GROUND_ART.summer!.main).toBeUndefined();
    expect(GROUND_ART.summer!.second).toBeUndefined();
  });

  it("summer's clocks are whole, none half blown (it looked cut off), and both pictures are drawn alike", async () => {
    const clocks = [...GROUND_ART.summer!.standing!.desktop, ...GROUND_ART.summer!.standing!.mobile];
    const pictures = [...new Set(clocks.map((piece) => piece.src))];
    expect(new Set(pictures)).toEqual(new Set(["/seasons/summer/stem-1.webp", "/seasons/summer/stem-seeds.webp"]));
    const heads = await Promise.all(pictures.map((src) => clockHead(join(process.cwd(), "public", src))));
    for (const [i, head] of heads.entries()) {
      // round and full, as a disc is (it fills 0.785 of its box)
      expect(head.aspect, pictures[i]).toBeGreaterThan(0.9);
      expect(head.aspect, pictures[i]).toBeLessThan(1.1);
      expect(head.fill, pictures[i]).toBeGreaterThan(0.7);
      // a quarter of the picture, as summer's sizes assume
      expect(head.share, pictures[i]).toBeCloseTo(CLOCK_HEAD, 1);
      // sharp at three times the size a phone or a large desktop shows it
      expect(head.height, pictures[i]).toBeGreaterThanOrEqual(90);
    }
    // the same clock at the same scale, with and without its seeds
    expect(Math.abs(heads[0].width - heads[1].width)).toBeLessThanOrEqual(2);
    // and the half-blown one would be refused
    const half = await clockHead(join(process.cwd(), "art/seasons/summer/stem-half.png"));
    expect(half.fill).toBeLessThan(0.6);
  });

  it("summer's clocks stand sparsely across the whole width, on a desktop and a phone, every one different", () => {
    for (const [kind, count, widest, closest] of [["desktop", [8, 12], 13, 3], ["mobile", [4, 6], 25, 15]] as const) {
      const clocks = GROUND_ART.summer!.standing![kind];
      expect(clocks.length, kind).toBeGreaterThanOrEqual(count[0]);
      expect(clocks.length, kind).toBeLessThanOrEqual(count[1]);
      const lefts = clocks.map((piece) => parseFloat(piece.left)).sort((a, b) => a - b);
      // from one edge to the other
      expect(lefts[0], kind).toBeLessThanOrEqual(5);
      expect(lefts[lefts.length - 1], kind).toBeGreaterThanOrEqual(85);
      // no stretch without one, and none crowding the next
      for (let i = 1; i < lefts.length; i++) {
        expect(lefts[i] - lefts[i - 1], `${kind} ${lefts[i]}%`).toBeLessThanOrEqual(widest);
        expect(lefts[i] - lefts[i - 1], `${kind} ${lefts[i]}%`).toBeGreaterThanOrEqual(closest);
      }
      // both pictures, mirrored and not, each leaning a little its own way
      expect(new Set(clocks.map((piece) => piece.src)).size, kind).toBe(2);
      expect(new Set(clocks.map((piece) => !!piece.flip)).size, kind).toBe(2);
      for (const piece of clocks) expect(Math.abs(piece.tilt ?? 0), piece.left).toBeLessThanOrEqual(8);
      for (let i = 1; i < clocks.length; i++) expect(clocks[i].tilt, clocks[i].left).not.toBe(clocks[i - 1].tilt);
    }
  });

  it("under the closing words a summer clock is never taller than the grass, its head among the tips; right of them, its head stands clear", async () => {
    const thick = await sharp(join(process.cwd(), "public/seasons/summer/front-thick.webp")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // how far down the tuft, from its top, its blades fill 5 % and 15 % of a row
    const filledFrom = (share: number) => {
      const { data, info } = thick;
      for (let y = 0; y < info.height; y++) {
        let ink = 0;
        for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 60) ink++;
        if (ink >= share * info.width) return y / info.height;
      }
      return 1;
    };
    const aspect = thick.info.height / thick.info.width;
    const [tips, mass] = [filledFrom(0.05), filledFrom(0.15)];
    // the words reach 38 % to 44 % across a desktop and 51 % to 66 % across a
    // phone (e2e/seasons-picker.spec.ts measures them on the page)
    for (const [kind, strip, reach, widths] of [
      ["desktop", 160, 0.44, [768, 1024, 1280, 1440, 1920, 2560]],
      ["mobile", 100, 0.66, [320, 360, 390, 430, 600, 767]],
    ] as const) {
      const behind = GROUND_ART.summer!.behind![kind];
      for (const vw of widths) {
        const tuft = (piece: Tuft) => (parseFloat(piece.width) / 100) * vw * aspect;
        // the lowest the grass reaches, and the highest its tips and its mass come
        const grassTop = Math.min(...behind.map((piece) => piece.bottom + tuft(piece)));
        const tipsLine = Math.max(...behind.map((piece) => piece.bottom + (1 - tips) * tuft(piece)));
        const massLine = Math.max(...behind.map((piece) => piece.bottom + (1 - mass) * tuft(piece)));
        for (const clock of GROUND_ART.summer!.standing![kind]) {
          const { top, height } = standingAt(clock, vw, strip);
          const headCentre = top - (CLOCK_HEAD * height) / 2;
          const where = `${kind} ${vw} px, clock at ${clock.left}`;
          if (parseFloat(clock.left) / 100 < reach) {
            expect(top, where).toBeLessThanOrEqual(grassTop);
            expect(headCentre, where).toBeGreaterThan(massLine);
          } else {
            expect(headCentre, where).toBeGreaterThan(tipsLine);
          }
        }
      }
    }
  });

  // a row of tufts as [left, right] across the page, in order
  const spans = (row: Tuft[]) =>
    row.filter((piece) => piece.src.includes("thick")).map((piece) => [parseFloat(piece.left), parseFloat(piece.left) + parseFloat(piece.width)]).sort((a, b) => a[0] - b[0]);
  const edgeToEdge = (row: Tuft[]) => {
    const across = spans(row);
    expect(across[0][0]).toBeLessThanOrEqual(0);
    expect(across[across.length - 1][1]).toBeGreaterThanOrEqual(100);
    // each tuft overlaps the next: no gap for the page to show through
    for (let i = 1; i < across.length; i++) expect(across[i][0]).toBeLessThan(across[i - 1][1]);
  };

  it("summer's front grass runs from edge to edge on a desktop and a phone", () => {
    edgeToEdge(GROUND_ART.summer!.front!.desktop);
    edgeToEdge(GROUND_ART.summer!.front!.mobile);
  });

  it("summer has thick grass behind its clocks, edge to edge, its foot hidden by the front rows at any width", async () => {
    const { width, height } = await sharp(join(process.cwd(), "public/seasons/summer/front-thick.webp")).metadata();
    const aspect = height! / width!;
    // narrowest page each list is drawn on (a desktop from 768 px, a phone from 320 px)
    for (const [kind, narrowest] of [["desktop", 768], ["mobile", 320]] as const) {
      const behind = GROUND_ART.summer!.behind![kind];
      const front = GROUND_ART.summer!.front![kind].filter((piece) => piece.src.includes("thick"));
      // the higher of the two front rows, itself edge to edge
      const higher = front.filter((piece) => piece.bottom > 0);
      edgeToEdge(higher);
      edgeToEdge(behind);
      // the thick lower 60 % of that row's tufts at their smallest
      const frontBody = Math.min(...higher.map((piece) => piece.bottom + 0.6 * (parseFloat(piece.width) / 100) * narrowest * aspect));
      for (const piece of behind) {
        // set higher than every front tuft, so it fills above them
        expect(piece.bottom, kind).toBeGreaterThan(Math.max(...front.map((tuft) => tuft.bottom)));
        // but low enough that its ragged foot never shows as a seam
        expect(piece.bottom, kind).toBeLessThan(frontBody);
      }
    }
  });

  it("summer's olive tufts run edge to edge between the two front rows, their feet hidden by the lower one", async () => {
    const tuftAspect = async (src: string) => {
      const { width, height } = await sharp(join(process.cwd(), "public", src)).metadata();
      return height! / width!;
    };
    const thickAspect = await tuftAspect("/seasons/summer/front-thick.webp");
    for (const [kind, narrowest] of [["desktop", 768], ["mobile", 320]] as const) {
      const front = GROUND_ART.summer!.front![kind];
      const olive = front.filter((piece) => piece.src.includes("front-tuft-"));
      expect(new Set(olive.map((piece) => piece.src)), kind).toEqual(new Set(["/seasons/summer/front-tuft-1.webp", "/seasons/summer/front-tuft-2.webp"]));
      edgeToEdge(olive.map((piece) => ({ ...piece, src: "thick" })));
      const thick = front.filter((piece) => piece.src.includes("thick"));
      const higher = thick.filter((piece) => piece.bottom > 0);
      const lower = thick.filter((piece) => piece.bottom <= 0);
      // drawn in that order: the higher row, the olive tufts, then the lower row over their feet
      const at = (piece: Tuft) => front.indexOf(piece);
      expect(Math.max(...higher.map(at)), kind).toBeLessThan(Math.min(...olive.map(at)));
      expect(Math.max(...olive.map(at)), kind).toBeLessThan(Math.min(...lower.map(at)));
      // each foot above the lower row's, inside the thick lower 60 % of it at its smallest
      const lowerBody = Math.min(...lower.map((piece) => piece.bottom + 0.6 * (parseFloat(piece.width) / 100) * narrowest * thickAspect));
      for (const piece of olive) {
        expect(piece.bottom, kind).toBeGreaterThan(Math.max(...lower.map((tuft) => tuft.bottom)));
        expect(piece.bottom, kind).toBeLessThan(lowerBody);
        // and its blades rise above the lower row
        const height = (parseFloat(piece.width) / 100) * narrowest * (await tuftAspect(piece.src));
        expect(piece.bottom + height, kind).toBeGreaterThan(lowerBody / 0.6);
      }
    }
  });

  // the widths each arrangement is drawn at: a desktop from 768 px, a phone below
  const GLOW_WIDTHS = [
    ["desktop", [768, 1024, 1280, 1366, 1440, 1920, 2560]],
    ["mobile", [320, 360, 390, 430, 600, 767]],
  ] as const;

  it("summer glows the same on a phone and any desktop: the grass's tips two fifths of the way up it, its foot hidden, every head in it", async () => {
    const { width, height } = await sharp(join(process.cwd(), "public/seasons/summer/front-thick.webp")).metadata();
    const aspect = height! / width!;
    for (const [kind, widths] of GLOW_WIDTHS) {
      const { height: strip, overFooter } = PILE_STRIP[kind];
      const glow = GROUND_ART.summer!.glow![kind];
      const behind = GROUND_ART.summer!.behind![kind];
      const higher = GROUND_ART.summer!.front![kind].filter((piece) => piece.src.includes("thick") && piece.bottom > 0);
      for (const vw of widths) {
        const where = `${kind} ${vw} px`;
        const tuft = (piece: Tuft) => (parseFloat(piece.width) / 100) * vw * aspect;
        // its foot is on the footer's top edge (Footer.tsx sets it there), so
        // nothing glows on the footer, and that edge, where it is brightest,
        // lies inside the thick lower 60 % of the front row, never seen
        const tall = cssLength(glow.height, vw, strip);
        const frontBody = Math.min(...higher.map((piece) => piece.bottom + 0.6 * tuft(piece)));
        expect(overFooter, where).toBeLessThan(frontBody);
        // the tips of the grass behind the clocks stand two fifths of the way
        // up it at every width: as much light shows above the grass on a wide
        // desktop as on a phone (it was once a fixed height, and a desktop's
        // taller grass hid most of it)
        const tips = Math.max(...behind.map((piece) => piece.bottom + tuft(piece))) - overFooter;
        expect(tips / tall, where).toBeGreaterThan(0.38);
        expect(tips / tall, where).toBeLessThan(0.42);
        // and it fades out above the tallest clock's head, so every head is in its light
        const heads = GROUND_ART.summer!.standing![kind].map((clock) => standingAt(clock, vw, strip).top);
        expect(overFooter + tall - Math.max(...heads), where).toBeGreaterThanOrEqual(35);
      }
    }
  });

  it("each clock's halo grows with it, some two fifths of its head across, on a phone and any desktop", () => {
    for (const [kind, widths] of GLOW_WIDTHS) {
      const { height: strip } = PILE_STRIP[kind];
      for (const vw of widths) {
        const halo = cssLength(GROUND_ART.summer!.glow![kind].halo, vw, strip);
        for (const clock of GROUND_ART.summer!.standing![kind]) {
          const head = CLOCK_HEAD * cssLength(clock.height, vw, strip);
          expect(halo / head, `${kind} ${vw} px, clock at ${clock.left}`).toBeGreaterThan(0.28);
          expect(halo / head, `${kind} ${vw} px, clock at ${clock.left}`).toBeLessThan(0.55);
        }
      }
    }
  });

  it("the glow is warm, soft and fades to nothing; each clock in it has a halo; it gives way to words and the nav", () => {
    const glow = rule(seasons, ".season-ground-glow");
    // behind everything in the ground, and never in the way of a click
    expect(glow["z-index"]).toBe("0");
    expect(glow["pointer-events"]).toBe("none");
    // never taller than GroundGlow.tsx allows it, below the nav
    expect(glow["max-height"]).toBe("var(--glow-max, none)");
    // a warm light: more red than green, more green than blue
    const [r, g, b] = glow["--glow"].split(" ").map(Number);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b + 50);
    // soft: never more than two thirds opaque, and every layer fading to nothing
    const alphas = [...Object.values(glow).join(";").matchAll(/\/ ([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(Math.max(...alphas)).toBeLessThanOrEqual(0.66);
    const fade = glow["--glow-fade"];
    expect(fade.trim()).toMatch(/\/ 0\)$/);
    const layers = glow.background;
    expect(layers.match(/radial-gradient\([^)]*var\(--glow-fade\)\)/g)!.length).toBeGreaterThanOrEqual(4);
    expect(layers.trim()).toMatch(/\/ 0\) 60%\)$/);
    // a halo round each clock, of the same warm light, as wide as GROUND_ART.glow gives it
    const halo = rule(seasons, ".season-ground-glow ~ .season-ground-standing").filter;
    expect(halo).toMatch(/^drop-shadow\(0 0 var\(--glow-halo, \d+px\) rgb\(255 \d+ \d+ \/ 0\.\d+\)\)$/);
    // over words it rises only to their lowest line, fading in softly round them
    const clear = rule(seasons, ".season-ground-glow[data-clear]");
    for (const property of ["-webkit-mask-image", "mask-image"]) {
      const mask = clear[property];
      expect(mask, property).toContain("transparent var(--clear-left), transparent var(--clear-right)");
      expect(mask, property).toContain("transparent var(--clear-height)");
      const feathers = [...mask.matchAll(/var\(--clear-(?:left|right|height)\) [-+] (\d+)px/g)].map((m) => Number(m[1]));
      expect(feathers, property).toHaveLength(3);
      for (const feather of feathers) expect(feather, property).toBeGreaterThanOrEqual(40);
    }
  });

  describe("glowClearance", () => {
    const glow = { left: 0, right: 1440, top: 400, bottom: 668 };
    const line = (left: number, right: number, top: number, bottom: number) => ({ left, right, top, bottom });

    it("is nothing when no words reach into the glow", () => {
      expect(glowClearance(glow, [])).toBeNull();
      // above it, below it, beside it, or no line at all
      expect(glowClearance(glow, [line(30, 600, 300, 340), line(30, 600, 700, 740), line(1500, 1600, 500, 540), line(30, 30, 500, 540)])).toBeNull();
    });

    it("spans the lines in it and lets the light rise to the foot of the lowest", () => {
      expect(glowClearance(glow, [line(32, 596, 380, 410), line(32, 420, 520.4, 551.6), line(800, 900, 100, 140)])).toEqual({ left: 32, right: 596, height: 116 });
    });

    it("measures from the glow's own edges", () => {
      expect(glowClearance({ left: -20, right: 1420, top: 400, bottom: 668 }, [line(32, 596, 500, 540)])).toEqual({ left: 52, right: 616, height: 128 });
    });

    it("lets no light rise at all over words reaching down into the grass", () => {
      expect(glowClearance(glow, [line(32, 596, 640, 690)])).toEqual({ left: 32, right: 596, height: 0 });
    });
  });

  describe("glowCeiling", () => {
    it("keeps the glow's top below the nav's bar, scrolled to the very foot of the page", () => {
      // a 1440 x 700 window, the foot 500 px above the page's end: it comes to 200 px down the window
      expect(glowCeiling({ height: 700, scrollHeight: 5000, foot: 4500, bar: 64 })).toBe(128);
      expect(glowCeiling({ height: 700, scrollHeight: 5000, foot: 4500, bar: 64 }, 0)).toBe(136);
      // a tall window: room to spare
      expect(glowCeiling({ height: 1080, scrollHeight: 5000, foot: 4500, bar: 64 })).toBe(508);
    });

    it("counts a page shorter than the window as not scrolling at all", () => {
      expect(glowCeiling({ height: 900, scrollHeight: 600, foot: 400, bar: 64 })).toBe(328);
    });

    it("is never less than nothing", () => {
      expect(glowCeiling({ height: 600, scrollHeight: 5000, foot: 4500, bar: 64 })).toBe(28);
      expect(glowCeiling({ height: 500, scrollHeight: 5000, foot: 4500, bar: 64 })).toBe(0);
    });
  });

  it("no pile is faded: they sit over the footer as autumn's do", () => {
    for (const art of Object.values(GROUND_ART)) expect(art).not.toHaveProperty("blend");
  });

  it("has nothing for autumn, whose piles are untouched", () => {
    expect(Object.keys(GROUND_ART)).not.toContain("autumn");
  });
});
