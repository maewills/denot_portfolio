import { describe, expect, it } from "vitest";

import type { Moulding } from "./build";
import { Carver } from "./carving";
import * as DESIGNS from "./designs";

const ALL = Object.entries(DESIGNS) as [string, Moulding][];
const carved = (m: Moulding, seed = 7) => {
  const c = new Carver(m.P, m.T, seed);
  m.carve(c);
  return { c, grain: m.grain(c), corner: m.corner?.(c) };
};

/** The y of each ground's strip (a run's rect: x="-1" y=… height=…). */
const strips = (grounds: string[]) =>
  grounds.flatMap((g) => {
    const m = /<rect x="-1" y="(-?[\d.]+)" width="[\d.]+" height="([\d.]+)"/.exec(g);
    return m ? [[Number(m[1]), Number(m[1]) + Number(m[2])] as const] : [];
  });

describe("the mouldings", () => {
  it("are the seven woods' designs", () => {
    expect(ALL.map(([name]) => name).sort()).toEqual(["chestnut", "ebony", "fruitwood", "mahogany", "oak", "pine", "walnut"]);
  });

  it.each(ALL)("%s is 60 wide with a whole repeat", (_, m) => {
    expect(m.T).toBe(60);
    expect(Number.isInteger(m.P)).toBe(true);
    expect(m.P).toBeGreaterThan(0);
  });

  it.each(ALL)("%s lays grounds that cover the width from the outer edge to the sight edge, without gaps", (_, m) => {
    const runs = strips(carved(m).c.grounds).sort((a, b) => a[0] - b[0]);
    expect(runs[0][0]).toBe(0);
    let reached = 0;
    for (const [y0, y1] of runs) {
      expect(y0).toBeLessThanOrEqual(reached + 1e-9);
      reached = Math.max(reached, y1);
    }
    expect(reached).toBe(m.T);
    for (const [y0, y1] of runs) {
      expect(y0).toBeGreaterThanOrEqual(0);
      expect(y1).toBeLessThanOrEqual(m.T);
    }
  });

  it.each(ALL)("%s carves ornament and grain", (_, m) => {
    const { c, grain } = carved(m);
    expect(c.cuts.length).toBeGreaterThan(0);
    expect(grain.length).toBeGreaterThan(0);
  });

  it.each(ALL)("%s carves the same from the same seed", (_, m) => {
    const a = carved(m);
    const b = carved(m);
    expect(a.c.grounds).toEqual(b.c.grounds);
    expect(a.c.cuts).toEqual(b.c.cuts);
    expect(a.grain).toBe(b.grain);
    expect(a.corner).toBe(b.corner);
  });

  it("puts a corner ornament on oak and chestnut only", () => {
    const withCorner = ALL.filter(([, m]) => m.corner).map(([name]) => name).sort();
    expect(withCorner).toEqual(["chestnut", "oak"]);
    for (const name of withCorner) {
      const corner = carved(DESIGNS[name as keyof typeof DESIGNS]).corner!;
      expect(corner.length, name).toBeGreaterThan(0);
    }
  });

  it("lays walnut's last part on its slip of the second wood", () => {
    // green (the slip channel) is full on the sight edge's section
    const { c } = carved(DESIGNS.walnut);
    expect([...c.defs.values()].some((def) => /stop-color="rgb\(\d+,255,0\)"/.test(def))).toBe(true);
    const { c: oak } = carved(DESIGNS.oak);
    expect([...oak.defs.values()].some((def) => /stop-color="rgb\(\d+,255,0\)"/.test(def))).toBe(false);
  });

  it("gives oak's acanthus scroll a clip to its own run", () => {
    const { c } = carved(DESIGNS.oak);
    expect(c.defs.has("run-125-400")).toBe(true);
  });
});
