/**
 * The sums behind the link-in-bio page's landscape (docs/links.md), and the
 * three places that must agree on them: this module, the script that cuts
 * the layers (scripts/links-scene.py) and the page's stylesheet
 * (src/app/links/links.css).
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  DOLLY,
  LEAN,
  REACH,
  SCENE_LAYERS,
  TILT_RANGE,
  TRAVEL,
  approach,
  clamp,
  layerShift,
  layerSrc,
  lean,
  pointerUnit,
  rise,
  scrollProgress,
  tiltUnit,
  translate,
} from "./parallax";

const root = path.resolve(__dirname, "../../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("the layers", () => {
  it("run back to front, each nearer one moving at least as far", () => {
    expect(SCENE_LAYERS.map((layer) => layer.name)).toEqual(["back", "right", "ground-far", "ground-near", "left"]);
    for (let i = 1; i < SCENE_LAYERS.length; i++) {
      expect(SCENE_LAYERS[i].depth).toBeGreaterThanOrEqual(SCENE_LAYERS[i - 1].depth);
    }
    for (const { depth } of SCENE_LAYERS) {
      expect(depth).toBeGreaterThan(0);
      expect(depth).toBeLessThanOrEqual(1);
    }
  });

  it("move the far meadow with the trees whose feet it covers", () => {
    const depth = (name: string) => SCENE_LAYERS.find((layer) => layer.name === name)?.depth;
    expect(depth("ground-far")).toBe(depth("right"));
  });

  it("are cut at the depths they are moved at", () => {
    const script = read("scripts/links-scene.py");
    const match = script.match(/^DEPTH = \{(.+)\}$/m);
    expect(match, "DEPTH in scripts/links-scene.py").not.toBeNull();
    const cut = Object.fromEntries(
      [...match![1].matchAll(/"([\w-]+)":\s*([\d.]+)/g)].map(([, name, value]) => [name, Number(value)]),
    );
    expect(cut).toEqual(Object.fromEntries(SCENE_LAYERS.map((layer) => [layer.name, layer.depth])));
    const order = script.match(/^ORDER = \[(.+)\]$/m)?.[1].match(/[\w-]+/g);
    expect(order).toEqual(SCENE_LAYERS.map((layer) => layer.name));
  });

  it("are each served, as the size the script cuts them", () => {
    for (const { name } of SCENE_LAYERS) {
      const file = path.join(root, "public", layerSrc(name));
      expect(existsSync(file), file).toBe(true);
      const head = readFileSync(file).subarray(0, 30);
      expect(head.subarray(0, 4).toString("latin1")).toBe("RIFF");
      expect(head.subarray(8, 12).toString("latin1")).toBe("WEBP");
    }
  });

  it("has a sprite for every autumn leaf the stylesheet lets fall", () => {
    const css = read("src/app/links/links.css");
    const leaves = [...css.matchAll(/\/links\/(leaf-\d+)\.webp/g)].map(([, name]) => name);
    expect(leaves.length).toBeGreaterThan(0);
    const cut = read("scripts/links-scene.py").match(/^LEAVES = \[(.+)\]$/m)![1].split(",").length;
    for (const name of leaves) {
      expect(Number(name.split("-")[1])).toBeLessThanOrEqual(cut);
      expect(existsSync(path.join(root, "public/links", `${name}.webp`)), name).toBe(true);
    }
  });

  it("walk into the picture in CSS by the same distance as the script fallback", () => {
    const css = read("src/app/links/links.css");
    const walk = css.match(/@keyframes bio-walk \{[^}]*\}/)?.[0] ?? "";
    expect(walk).toContain(`var(--depth) * -${TRAVEL}px`);
    expect(walk).toContain(`1 + var(--depth) * ${DOLLY}`);
    expect(css).toMatch(/animation-timeline:\s*scroll\(root block\)/);
  });

  it("fade into the page once, at the stops the script measured", () => {
    const script = read("scripts/links-scene.py");
    const css = read("src/app/links/links.css");
    const stops = css.match(/linear-gradient\(180deg, #000 ([\d.]+)%, transparent ([\d.]+)%\)/);
    expect(stops, "the frame's mask in links.css").not.toBeNull();
    expect(script).toContain("links.css");
    expect(Number(stops![1])).toBeLessThan(Number(stops![2]));
  });
});

describe("approach", () => {
  it("closes the given share of the gap in a 60th of a second", () => {
    expect(approach(0, 1, 0.25, 1000 / 60)).toBeCloseTo(0.25, 10);
    expect(approach(10, 0, 0.5, 1000 / 60)).toBeCloseTo(5, 10);
  });

  it("covers the same ground whatever the frame rate", () => {
    let at60 = 0;
    for (let i = 0; i < 60; i++) at60 = approach(at60, 1, 0.1, 1000 / 60);
    let at120 = 0;
    for (let i = 0; i < 120; i++) at120 = approach(at120, 1, 0.1, 1000 / 120);
    let at30 = 0;
    for (let i = 0; i < 30; i++) at30 = approach(at30, 1, 0.1, 1000 / 30);
    expect(at120).toBeCloseTo(at60, 10);
    expect(at30).toBeCloseTo(at60, 10);
  });

  it("stays put without time, and never overshoots", () => {
    expect(approach(3, 9, 0.5, 0)).toBe(3);
    expect(approach(3, 9, 0.5, Number.NaN)).toBe(3);
    expect(approach(3, 9, 2, 16)).toBe(9);
    expect(approach(3, 9, 0.5, 10_000)).toBeCloseTo(9, 10);
  });
});

describe("scrollProgress", () => {
  it("runs 0 at the top to 1 at the foot", () => {
    expect(scrollProgress(0, 2000, 800)).toBe(0);
    expect(scrollProgress(600, 2000, 800)).toBe(0.5);
    expect(scrollProgress(1200, 2000, 800)).toBe(1);
  });

  it("holds at the ends when the page bounces past them", () => {
    expect(scrollProgress(-40, 2000, 800)).toBe(0);
    expect(scrollProgress(1300, 2000, 800)).toBe(1);
  });

  it("is the top on a page that does not scroll", () => {
    expect(scrollProgress(0, 800, 800)).toBe(0);
    expect(scrollProgress(10, 600, 800)).toBe(0);
  });
});

describe("pointerUnit", () => {
  it("is 0 at the centre and ±1 at the edges", () => {
    expect(pointerUnit(500, 300, 1000, 600)).toEqual({ x: 0, y: 0 });
    expect(pointerUnit(0, 0, 1000, 600)).toEqual({ x: -1, y: -1 });
    expect(pointerUnit(1000, 600, 1000, 600)).toEqual({ x: 1, y: 1 });
    expect(pointerUnit(1500, -50, 1000, 600)).toEqual({ x: 1, y: -1 });
  });

  it("is the centre on a screen with no size", () => {
    expect(pointerUnit(5, 5, 0, 600)).toEqual({ x: 0, y: 0 });
  });
});

describe("tiltUnit", () => {
  it("starts still however the phone is held, and reaches the edge at the range", () => {
    const rest = { beta: 40, gamma: -5 };
    expect(tiltUnit(40, -5, rest)).toEqual({ x: 0, y: 0 });
    expect(tiltUnit(40 + TILT_RANGE.beta, -5 + TILT_RANGE.gamma, rest)).toEqual({ x: 1, y: 1 });
    expect(tiltUnit(40 - TILT_RANGE.beta * 3, -90, rest)).toEqual({ x: -1, y: -1 });
  });
});

describe("layerShift", () => {
  it("moves a layer against the pointer by its depth", () => {
    const shift = layerShift(0.5, { x: 1, y: -1 }, 0);
    expect(shift.x).toBe(-0.5 * REACH.x);
    expect(shift.y).toBe(0.5 * REACH.y);
    expect(shift.rise).toBe(-0);
    expect(shift.scale).toBe(1);
  });

  it("swings the near layers further than the far ones", () => {
    const pointer = { x: 0.6, y: 0.3 };
    const [back, , , , left] = SCENE_LAYERS.map((layer) => layerShift(layer.depth, pointer, 0.5));
    expect(Math.abs(left.x)).toBeGreaterThan(Math.abs(back.x));
    expect(Math.abs(left.rise)).toBeGreaterThan(Math.abs(back.rise));
    expect(left.scale).toBeGreaterThan(back.scale);
  });

  it("lifts a layer of depth 1 by the full travel at the foot of the page", () => {
    const shift = layerShift(1, { x: 0, y: 0 }, 1);
    expect(shift.rise).toBe(-TRAVEL);
    expect(shift.scale).toBe(1 + DOLLY);
  });

  it("never moves a layer far enough to show past the frame's spare edge", () => {
    // the frame is 40px larger than the screen on every side (links.css)
    for (const { depth } of SCENE_LAYERS) {
      const shift = layerShift(depth, { x: 1, y: 1 }, 0);
      expect(Math.abs(shift.x)).toBeLessThan(40);
      expect(Math.abs(shift.y)).toBeLessThan(40);
    }
  });
});

describe("transforms", () => {
  it("are short and stay on the compositor", () => {
    expect(translate(1.23456, -7)).toBe("translate3d(1.23px, -7.00px, 0)");
    expect(rise(-12.3456, 1.023456)).toBe("translate3d(0, -12.35px, 0) scale(1.0235)");
  });
});

describe("lean", () => {
  it("lies flat with the pointer at the centre, about a real axis", () => {
    expect(lean(150, 30, 300, 60)).toEqual({ rx: 0, ry: 0, ax: 1, ay: 0, angle: 0, mx: 50, my: 50 });
  });

  it("dips the side under the pointer, the full lean at the edge", () => {
    const right = lean(300, 30, 300, 60);
    expect(right.ry).toBe(LEAN);
    expect(right.rx).toBe(0);
    expect(right).toMatchObject({ ax: 0, ay: 1, angle: LEAN, mx: 100, my: 50 });
    const left = lean(0, 30, 300, 60);
    expect(left.ry).toBe(-LEAN);
    expect(left.ay).toBe(-1);
  });

  it("leans a wide button less top to bottom than side to side", () => {
    const top = lean(150, 0, 300, 60);
    expect(top.rx).toBeCloseTo(LEAN * (60 / 300), 2);
    expect(top.ry).toBe(0);
    const corner = lean(300, 0, 300, 60);
    expect(Math.abs(corner.rx)).toBeLessThan(Math.abs(corner.ry));
    expect(corner.angle).toBeCloseTo(Math.hypot(corner.rx, corner.ry), 1);
    expect(Math.hypot(corner.ax, corner.ay)).toBeCloseTo(1, 3);
  });

  it("holds the light on the button when the pointer slips off it", () => {
    expect(lean(-20, 90, 300, 60)).toMatchObject({ mx: 0, my: 100 });
  });

  it("has no negative zero to write into a style", () => {
    const flat = lean(150, 30, 300, 60);
    for (const value of Object.values(flat)) expect(Object.is(value, -0)).toBe(false);
  });

  it("is flat for a button with no size", () => {
    expect(lean(5, 5, 0, 0).angle).toBe(0);
  });
});

describe("clamp", () => {
  it("keeps a number between two others", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
  });
});
