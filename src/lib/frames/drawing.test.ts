/**
 * The frames as drawings (docs/frames.md): each a well-formed SVG of its
 * picture's size, whose every reference is to something it defines, drawn
 * the same every time, from carving that keeps to its repeat.
 */
import { describe, expect, it } from "vitest";

import { Carver, cove, flat, ogee, ramp, torus } from "./carving";
import { FRAME_NAMES, frameSize, frameSvg } from "./index";
import { hp, n, carvingRandom } from "./svg";

describe("each frame's drawing", () => {
  it.each(FRAME_NAMES)("%s is a well-formed SVG of its picture's size", (name) => {
    const svg = frameSvg(name);
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    const root = doc.documentElement;
    expect(root.tagName).toBe("svg");
    expect({ width: Number(root.getAttribute("width")), height: Number(root.getAttribute("height")) }).toEqual(frameSize(name));
    // every filter, clip, gradient and copy it refers to, it defines
    const ids = new Set(Array.from(doc.querySelectorAll("[id]"), (node) => node.id));
    const refs = [...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    expect(refs.length).toBeGreaterThan(0);
    expect(refs.filter((ref) => !ids.has(ref))).toEqual([]);
    // and it is lit as wood
    expect(doc.querySelector("filter#wood feDiffuseLighting")).not.toBeNull();
  });

  it("is the same every time it is drawn", () => {
    for (const name of FRAME_NAMES) expect(frameSvg(name), name).toBe(frameSvg(name));
  });
});

describe("the carver", () => {
  it("shapes a moulding across its width with profiles from 0 to 1", () => {
    for (const profile of [torus(0.3, 0.8), cove(0.2, 0.5), ramp(0.6, 0.1), ogee(0.1, 0.6), flat(0.4)]) {
      for (let t = 0; t <= 1; t += 0.05) {
        const h = profile(t);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThanOrEqual(1);
      }
    }
    expect(torus(0.3, 0.8)(0.5)).toBeCloseTo(0.8, 6);
    expect(ramp(0.6, 0.1)(0)).toBeCloseTo(0.6, 6);
    expect(ramp(0.6, 0.1)(1)).toBeCloseTo(0.1, 6);
  });

  it("lays every ground of a repeat across the whole repeat, so the repeats meet", () => {
    const c = new Carver(60, 60, 1);
    c.run(0, 10, torus(0.3, 0.6));
    c.run(10, 20, flat(0.5));
    for (const ground of c.grounds) {
      const x = Number(/x="(-?[\d.]+)"/.exec(ground)?.[1]);
      const width = Number(/width="([\d.]+)"/.exec(ground)?.[1]);
      expect(x).toBeLessThanOrEqual(0);
      expect(x + width).toBeGreaterThanOrEqual(60);
    }
  });

  it("writes a height into red and a slip into green", () => {
    expect(hp(1)).toBe("rgb(255,0,0)");
    expect(hp(0.5, 1)).toBe("rgb(128,255,0)");
    expect(hp(0)).toBe("rgb(0,0,0)");
  });

  it("writes numbers short, and never as -0", () => {
    expect([n(1), n(1.004), n(-0.001), n(2.5), n(1 / 3)]).toEqual(["1", "1", "0", "2.5", "0.33"]);
  });

  it("draws the same chance every time from the same seed", () => {
    const a = carvingRandom(5);
    const b = carvingRandom(5);
    const c = carvingRandom(6);
    const first = [a(), a(), a()];
    expect(first).toEqual([b(), b(), b()]);
    expect(first).not.toEqual([c(), c(), c()]);
    for (const x of first) expect(x >= 0 && x < 1).toBe(true);
  });
});
