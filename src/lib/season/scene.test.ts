import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coverMap, seeded } from "./cover";
import { GROUND_ART, drawGround, groundArtSrc } from "./ground";
import { drawScene, spreadOnFoliage } from "./scene";
import { FALLING_ART } from "./sprites";
import { ABOUT_LANDSCAPE, BAT_ART, HERO_LANDSCAPE, MASK_COLS, MASK_ROWS, PUMPKIN_ART, type Landscape } from "./scenery";

/** Phone, tablet, laptop, wide desktop: the sizes the placement was checked at. */
const BOXES: [number, number][] = [[400, 800], [820, 1000], [1280, 800], [1920, 1000]];
const LANDS: [string, Landscape][] = [["hero", HERO_LANDSCAPE], ["about", ABOUT_LANDSCAPE]];

/** The mask cell a box point falls in, or null when it is off the picture. */
function cellAt(land: Landscape, w: number, h: number, x: number, y: number): string | null {
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  const fx = (x - map.x(0)) / (map.x(1) - map.x(0));
  const fy = (y - map.y(0)) / (map.y(1) - map.y(0));
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return null;
  return land.mask.charAt(Math.floor(fy * MASK_ROWS) * MASK_COLS + Math.floor(fx * MASK_COLS));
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

  it("spring: blossom clusters of three to six flowers", () => {
    const html = drawScene("spring", ABOUT_LANDSCAPE, "t", 1280, 800);
    const clusters = html.match(/filter="url\(#t-haze\)"/g)!.length;
    const flowers = html.match(/fill="#e2a93b"/g)!.length;
    expect(clusters).toBeGreaterThan(8);
    expect(flowers / clusters).toBeGreaterThanOrEqual(3);
    expect(flowers / clusters).toBeLessThanOrEqual(6);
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
