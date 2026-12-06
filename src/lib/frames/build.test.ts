import { describe, expect, it, vi } from "vitest";

import { buildFrame, svgDocument, type Moulding } from "./build";
import { Carver, flat } from "./carving";
import { WOODS } from "./woods";

const parse = (svg: string) => {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
  return doc;
};

/** A plain moulding: T 10, P 20, so S is 40. */
const plain = (corner?: Moulding["corner"]): Moulding => ({
  T: 10,
  P: 20,
  carve: (c) => {
    c.run(0, 10, flat(0.5));
    c.cut('<rect class="ornament"/>');
  },
  grain: () => '<path class="grain"/>',
  ...(corner ? { corner } : {}),
});

describe("svgDocument", () => {
  it("sizes the document in pixels for the scale, its view box in units", () => {
    const svg = svgDocument(40, 30, 2.5, "<g id='d'/>", "<rect/>");
    const root = parse(svg).documentElement;
    expect(root.getAttribute("width")).toBe("100");
    expect(root.getAttribute("height")).toBe("75");
    expect(root.getAttribute("viewBox")).toBe("0 0 40 30");
    expect(svg).toContain("<defs><g id='d'/></defs><rect/></svg>");
  });

  it("writes sizes to at most two decimals", () => {
    expect(parse(svgDocument(10, 10, 1 / 3, "", "")).documentElement.getAttribute("width")).toBe("3.33");
  });
});

describe("buildFrame", () => {
  it("draws a square S = 2T + P units a side, scaled to pixels", () => {
    const root = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 2)).documentElement;
    expect(root.getAttribute("viewBox")).toBe("0 0 40 40");
    expect(root.getAttribute("width")).toBe("80");
  });

  it("carves the repeat once, and lays its grounds, cuts and grain into the defs", () => {
    const moulding = plain();
    const carve = vi.spyOn(moulding, "carve");
    const doc = parse(buildFrame(moulding, WOODS.oak, new Carver(20, 10, 1), 1));
    expect(carve).toHaveBeenCalledTimes(1);
    expect(doc.querySelector("#repeat-ground rect")).not.toBeNull();
    expect(doc.querySelector("#repeat-cut .ornament")).not.toBeNull();
    expect(doc.querySelector("#repeat-grain .grain")).not.toBeNull();
    expect(doc.querySelector("filter#wood")).not.toBeNull();
  });

  it("runs each length from two repeats before the frame to beyond it, grounds before cuts", () => {
    const doc = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 1));
    const uses = Array.from(doc.querySelectorAll("#length > use"));
    // ceil(40 / 20) + 3 = 5 repeats, at T + (k - 2) * P
    const xs = [-30, -10, 10, 30, 50];
    expect(uses.map((u) => [u.getAttribute("href"), Number(u.getAttribute("x"))])).toEqual([...xs.map((x) => ["#repeat-ground", x]), ...xs.map((x) => ["#repeat-cut", x])]);
    const last = xs.at(-1)! + 20;
    expect(last).toBeGreaterThanOrEqual(40);
    expect(Array.from(doc.querySelectorAll("#length-grain > use"), (u) => u.getAttribute("href"))).toEqual(Array(5).fill("#repeat-grain"));
  });

  it("cuts four mitred sides, each its length turned a quarter more", () => {
    const doc = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 1));
    expect(Array.from(doc.querySelectorAll("clipPath polygon"), (p) => p.getAttribute("points"))).toEqual([
      "0,0 40,0 30,10 10,10",
      "40,0 40,40 30,30 30,10",
      "40,40 0,40 10,30 30,30",
      "0,40 0,0 10,10 10,30",
    ]);
    const sides = Array.from(doc.querySelectorAll('g[clip-path] > use[href="#length"]'), (u) => u.getAttribute("transform"));
    expect(sides).toEqual([null, "translate(40 0) rotate(90)", "translate(40 40) rotate(180)", "translate(0 40) rotate(270)"]);
  });

  it("lights the whole frame through the wood filter", () => {
    const doc = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 1));
    const lit = doc.querySelector('g[filter="url(#wood)"]')!;
    expect(lit).not.toBeNull();
    expect(lit.querySelector('path[fill-rule="evenodd"]')).not.toBeNull();
    expect(lit.querySelector('path[stroke="rgb(0,0,255)"]')).not.toBeNull();
  });

  it("glues an ornament over each corner only when the design has one", () => {
    const without = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 1));
    expect(without.querySelector("#corner")).toBeNull();
    expect(without.querySelectorAll('use[href="#corner"]')).toHaveLength(0);
    const withCorner = parse(buildFrame(plain(() => '<circle class="rosette"/>'), WOODS.oak, new Carver(20, 10, 1), 1));
    expect(withCorner.querySelector("#corner .rosette")).not.toBeNull();
    expect(withCorner.querySelectorAll('use[href="#corner"]')).toHaveLength(4);
  });

  it("puts the carver's gradients and clips in the defs", () => {
    const doc = parse(buildFrame(plain(), WOODS.oak, new Carver(20, 10, 1), 1));
    expect(doc.querySelector("defs linearGradient")).not.toBeNull();
  });
});
