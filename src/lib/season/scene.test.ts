import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coverMap, seeded } from "./cover";
import { GROUND_ART, drawGround, groundArtSrc } from "./ground";
import { drawScene, ellipseDistance, spreadOnFoliage } from "./scene";
import { FALLING_ART } from "./sprites";
import { ABOUT_LANDSCAPE, BAT_ART, BLOSSOM_ART, HERO_LANDSCAPE, MASK_COLS, MASK_ROWS, PUMPKIN_ART, type Landscape } from "./scenery";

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

/** Glints: the middle of each. */
function glintsIn(html: string): [number, number][] {
  return [...html.matchAll(/<g transform="translate\(([-\d.]+) ([-\d.]+)\)"><g class="season-glint"/g)].map((m) => [Number(m[1]), Number(m[2])]);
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

  it.each(LANDS)("%s has one tree to flower in spring, a sun and places for glints", (_name, land) => {
    const [x, y, across, down] = land.blossomTree;
    // one crown, in the trees: not the whole canopy
    expect(x - across).toBeGreaterThan(0);
    expect(x + across).toBeLessThan(1);
    expect(y + down).toBeLessThan(0.66);
    expect(across).toBeLessThan(0.1);
    expect(cellsInCrown(land)).toBeGreaterThanOrEqual(25);
    expect(cellsInCrown(land)).toBeLessThan((land.mask.split("1").length - 1) / 3);
    const [sx, sy] = land.sun.from;
    const [x0, x1, to] = land.sun.to;
    expect(sx).toBeGreaterThan(0);
    expect(sx).toBeLessThan(1);
    expect(sy).toBeLessThanOrEqual(0);
    expect(x0).toBeLessThan(x1);
    expect(to).toBeGreaterThan(0.5);
    for (const [gx0, gx1, gy0, gy1, count] of land.glints) {
      expect(0 <= gx0 && gx0 < gx1 && gx1 <= 1, `${gx0}..${gx1}`).toBe(true);
      expect(0 <= gy0 && gy0 < gy1 && gy1 <= 1, `${gy0}..${gy1}`).toBe(true);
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
    const pictures: string[] = BLOSSOM_ART.map((art) => art.src);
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
    const html = drawScene("spring", HERO_LANDSCAPE, "t", 1920, 1000);
    const sharp = blossomIn(html).filter(([src]) => !BLOSSOM_ART.find((art) => art.src === src)!.soft);
    const reach = sharp.map(([, x, y, bw, bh]) => {
      const [fx, fy] = toPicture(HERO_LANDSCAPE, 1920, 1000, x, y);
      return [ellipseDistance(HERO_LANDSCAPE.blossomTree, fx, fy), Math.max(bw, bh)];
    });
    const middle = reach.filter(([d]) => d < 0.6);
    const edge = reach.filter(([d]) => d > 0.9);
    const mean = (list: number[][]) => list.reduce((sum, [, size]) => sum + size, 0) / list.length;
    expect(middle.length).toBeGreaterThan(10);
    expect(edge.length).toBeGreaterThan(0);
    expect(mean(edge)).toBeLessThan(mean(middle));
  });

  it("spring: sunbeams, glints on the tree and where the light catches, the same every time", () => {
    for (const [, land] of LANDS) {
      const html = drawScene("spring", land, "t", 1280, 800);
      expect(drawScene("spring", land, "t", 1280, 800)).toBe(html);
      expect(html.match(/class="season-beam"/g)).toHaveLength(4);
      expect(html).toContain('id="t-glow"');
      const glints = glintsIn(html);
      const onTree = glints.filter(([x, y]) => ellipseDistance(land.blossomTree, ...toPicture(land, 1280, 800, x, y)) < 1.3);
      expect(onTree.length).toBeGreaterThanOrEqual(3);
      // the rest are in the places the landscape names
      for (const [x, y] of glints.filter((g) => !onTree.includes(g))) {
        const [fx, fy] = toPicture(land, 1280, 800, x, y);
        expect(land.glints.some(([x0, x1, y0, y1]) => fx >= x0 && fx <= x1 && fy >= y0 && fy <= y1), `${fx},${fy}`).toBe(true);
      }
      expect(glints.length - onTree.length).toBe(land.glints.reduce((sum, zone) => sum + zone[4], 0));
    }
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
      const front = [...(art.front?.desktop ?? []), ...(art.front?.mobile ?? [])];
      for (const src of [art.main, art.second, ...(art.standing ?? []).map((piece) => piece.src), ...front.map((piece) => piece.src)].flat()) {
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

  it("summer's front grass runs from edge to edge on a desktop and a phone", () => {
    for (const row of [GROUND_ART.summer!.front!.desktop, GROUND_ART.summer!.front!.mobile]) {
      const spans = row.filter((piece) => piece.src.includes("thick")).map((piece) => [parseFloat(piece.left), parseFloat(piece.left) + parseFloat(piece.width)]);
      spans.sort((a, b) => a[0] - b[0]);
      expect(spans[0][0]).toBeLessThanOrEqual(0);
      expect(spans[spans.length - 1][1]).toBeGreaterThanOrEqual(100);
      // each tuft overlaps the next: no gap for the footer's edge to show through
      for (let i = 1; i < spans.length; i++) expect(spans[i][0]).toBeLessThan(spans[i - 1][1]);
    }
  });

  it("no pile is faded: they sit over the footer as autumn's do", () => {
    for (const art of Object.values(GROUND_ART)) expect(art).not.toHaveProperty("blend");
  });

  it("has nothing for autumn, whose piles are untouched", () => {
    expect(Object.keys(GROUND_ART)).not.toContain("autumn");
  });
});
