import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coverMap, seeded } from "./cover";
import sharp from "sharp";
import { GROUND_ART, drawGround, groundArtSrc, type Tuft } from "./ground";
import { CANDLE_CYCLE, GLITTER_CYCLE, drawScene, ellipseDistance, sparkle, spreadOnFoliage } from "./scene";
import { FALLING_ART } from "./sprites";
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
    for (const [x, y, radius, shape] of land.eyes) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeLessThan(0.6);
      expect(radius).toBeLessThanOrEqual(7);
      expect([0, 1, 2, 3, 4]).toContain(shape);
    }
    // Every eye shape is used, so they do not all glare the same way.
    expect(new Set(land.eyes.map((eye) => eye[3])).size).toBe(5);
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
      const points = spreadOnFoliage(land, w, h, 0.3, 20, seeded(71));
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
    const a = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, seeded(71));
    const b = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, seeded(71));
    expect(a).toEqual(b);
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        expect(Math.hypot(a[i][0] - a[j][0], a[i][1] - a[j][1])).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it.each(LANDS)("keeps to the ellipse it is given in %s", (_name, land) => {
    for (const [w, h] of BOXES) {
      for (const [x, y] of spreadOnFoliage(land, w, h, 1.5, 8, seeded(5), land.blossomTree)) {
        const [fx, fy] = toPicture(land, w, h, x, y);
        // a point may sit anywhere in a cell whose middle is inside
        expect(ellipseDistance(land.blossomTree, fx, fy), `${w}x${h}`).toBeLessThan(1.25);
        expect(cellAt(land, w, h, x, y)).toBe("1");
      }
    }
  });

  it("is denser for lights than for blossom, and empty with no box", () => {
    const lights = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.3, 20, seeded(1)).length;
    const blossom = spreadOnFoliage(HERO_LANDSCAPE, 1280, 800, 0.13, 46, seeded(1)).length;
    expect(lights).toBeGreaterThan(blossom);
    expect(blossom).toBeGreaterThan(5);
    expect(spreadOnFoliage(HERO_LANDSCAPE, 0, 0, 0.3, 20, seeded(1))).toEqual([]);
  });
});

describe("drawScene", () => {
  it("draws nothing into an unmeasured box", () => {
    expect(drawScene("winter", HERO_LANDSCAPE, "t", 0, 0)).toBe("");
  });

  it("autumn: a pair of small glowing eyes per position, no bodies", () => {
    const html = drawScene("autumn", HERO_LANDSCAPE, "t", 1280, 800);
    expect(html.match(/class="season-eyes"/g)).toHaveLength(HERO_LANDSCAPE.eyes.length);
    expect(html).toContain('class="season-pupil"');
    expect(html).not.toMatch(/owl|wing|body/);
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
    const css = readFileSync(join(process.cwd(), "src/app/seasons.css"), "utf8");
    const body = css.match(/@keyframes season-candle \{([\s\S]*?)\n\}/)![1];
    const steps = [...body.matchAll(/([\d.]+)%(?:, [\d.]+%)? \{ opacity: ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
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
    expect(html.match(/class="season-twinkle"/g)!.length).toBeGreaterThan(20);
    // circles only: a wire would be a path or a line
    expect(html).not.toMatch(/<path|<line|<polyline/);
  });

  it.each(LANDS)("spring: one tree in %s heavy with the owner's blossom, and none anywhere else", (_name, land) => {
    const pictures: string[] = [...BLOSSOM_ART, ...PETAL_ART].map((art) => art.src);
    for (const [w, h] of BOXES) {
      const html = drawScene("spring", land, "t", w, h);
      const blossom = blossomIn(html);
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

  it("spring: dew, mostly in the grass and a little on the leaves, and nothing else: no beams, no clouds", () => {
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
    const css = readFileSync(join(process.cwd(), "src/app/seasons.css"), "utf8");
    const sparksIn = (name: string) => {
      const body = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))![1];
      const steps = [...body.matchAll(/([\d.]+)% \{ opacity: ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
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
    expect([...FALLING_ART.spring!.large].sort()).toEqual(BLOSSOM_ART.map((art) => art.src).sort());
  });

  it("summer: fireflies", () => {
    const html = drawScene("summer", HERO_LANDSCAPE, "t", 390, 780);
    expect(html.match(/class="season-firefly"/g)).toHaveLength(46);
  });

  it("gives each landscape its own filter ids", () => {
    expect(drawScene("winter", HERO_LANDSCAPE, "hero-scene", 800, 600)).toContain('id="hero-scene-halo"');
    expect(drawScene("winter", ABOUT_LANDSCAPE, "about-scene", 800, 600)).toContain('url(#about-scene-halo)');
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

describe("ground artwork", () => {
  it("every listed pile is in public/", () => {
    for (const art of Object.values(GROUND_ART)) {
      const front = [art.front, art.behind].flatMap((row) => [...(row?.desktop ?? []), ...(row?.mobile ?? [])]);
      for (const src of [art.main, art.second ?? [], ...(art.standing ?? []).map((piece) => piece.src), ...front.map((piece) => piece.src)].flat()) {
        expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
      }
    }
  });

  it("stands in for autumn's two pictures, taking several mains in turn", () => {
    expect(groundArtSrc("spring", "/pile of leaves 2.png", 5)).toBe("/seasons/spring/pile-alt.webp");
    expect(groundArtSrc("spring", "/pile of leaves 3.png", 0)).toBe("/seasons/spring/pile-main-1.webp");
    expect(groundArtSrc("spring", "/pile of leaves 3.png", 1)).toBe("/seasons/spring/pile-alt.webp");
    expect(groundArtSrc("spring", "/pile of leaves 3.png", 2)).toBe("/seasons/spring/pile-main-1.webp");
  });

  it("summer has one clump of grass and dandelions, standing in for both of autumn's pictures", () => {
    for (const [autumnSrc, index] of [["/pile of leaves 3.png", 0], ["/pile of leaves 3.png", 3], ["/pile of leaves 2.png", 6]] as const) {
      expect(groundArtSrc("summer", autumnSrc, index)).toBe("/seasons/summer/pile-dandelions.webp");
    }
    expect(GROUND_ART.summer!.second).toBeUndefined();
  });

  it("summer's standing dandelions are whole clocks, none half blown (it looked cut off)", () => {
    expect(new Set(GROUND_ART.summer!.standing!.map((piece) => piece.src))).toEqual(new Set(["/seasons/summer/stem-1.webp"]));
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

  it("summer has thick grass behind the wispy clumps, edge to edge, its foot hidden by the front rows at any width", async () => {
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

  it("no pile is faded: they sit over the footer as autumn's do", () => {
    for (const art of Object.values(GROUND_ART)) expect(art).not.toHaveProperty("blend");
  });

  it("has nothing for autumn, whose piles are untouched", () => {
    expect(Object.keys(GROUND_ART)).not.toContain("autumn");
  });
});
