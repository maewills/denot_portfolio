import { describe, expect, it } from "vitest";

import { REFERENCE_SCALE, WOODS, woodFilter, type Wood } from "./woods";

const AREA = { x: -2, y: -2, width: 104, height: 104 };
const parse = (svg: string) => {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg>`, "image/svg+xml");
  expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
  return doc.querySelector("filter")!;
};
const attr = (filter: Element, selector: string, name: string) => filter.querySelector(selector)!.getAttribute(name);

describe("WOODS", () => {
  it("gives every wood colours, strengths between 0 and 1, and a relief", () => {
    for (const [name, wood] of Object.entries(WOODS) as [string, Wood][]) {
      for (const colour of [wood.base, wood.slip, wood.grain[0], wood.dust[0], wood.sheen[0]]) expect(colour, name).toMatch(/^#[0-9a-f]{6}$/);
      for (const strength of [wood.grain[1], wood.dust[1], wood.sheen[1]]) {
        expect(strength, name).toBeGreaterThan(0);
        expect(strength, name).toBeLessThanOrEqual(1);
      }
      expect(wood.sheen[2], name).toBeGreaterThan(0);
      expect(wood.relief, name).toBeGreaterThan(0);
    }
  });

  it("has seven woods, each its own colour", () => {
    const bases = Object.values(WOODS).map((wood) => wood.base);
    expect(bases).toHaveLength(7);
    expect(new Set(bases).size).toBe(7);
  });
});

describe("woodFilter", () => {
  it("is a well-formed filter with the id and area given, in user space and sRGB", () => {
    const filter = parse(woodFilter("wood-oak", WOODS.oak, AREA, REFERENCE_SCALE));
    expect(filter.getAttribute("id")).toBe("wood-oak");
    expect(filter.getAttribute("filterUnits")).toBe("userSpaceOnUse");
    expect(filter.getAttribute("color-interpolation-filters")).toBe("sRGB");
    expect(["x", "y", "width", "height"].map((a) => filter.getAttribute(a))).toEqual(["-2", "-2", "104", "104"]);
  });

  it("carves at the wood's own relief at the reference scale, and scales it with the drawing", () => {
    const at = (scale: number) => Number(attr(parse(woodFilter("w", WOODS.chestnut, AREA, scale)), "feDiffuseLighting", "surfaceScale"));
    expect(at(REFERENCE_SCALE)).toBe(WOODS.chestnut.relief);
    expect(at(REFERENCE_SCALE * 2)).toBe(WOODS.chestnut.relief * 2);
    expect(at(REFERENCE_SCALE / 2)).toBe(WOODS.chestnut.relief / 2);
    const filter = parse(woodFilter("w", WOODS.chestnut, AREA, REFERENCE_SCALE * 2));
    expect(attr(filter, "feSpecularLighting", "surfaceScale")).toBe(attr(filter, "feDiffuseLighting", "surfaceScale"));
  });

  it("lights it from the top left, a little above", () => {
    const filter = parse(woodFilter("w", WOODS.oak, AREA, 1));
    for (const light of filter.querySelectorAll("feDistantLight")) {
      expect(light.getAttribute("azimuth")).toBe("225");
      expect(light.getAttribute("elevation")).toBe("42");
    }
    expect(filter.querySelectorAll("feDistantLight")).toHaveLength(2);
  });

  it("colours it with the wood, the slip, the grain, the dust and the polish", () => {
    const wood = WOODS.walnut;
    const filter = parse(woodFilter("w", wood, AREA, 1));
    const floods = Array.from(filter.querySelectorAll("feFlood"), (f) => [f.getAttribute("flood-color"), f.getAttribute("flood-opacity")]);
    expect(floods).toContainEqual([wood.base, null]);
    expect(floods).toContainEqual([wood.slip, null]);
    expect(floods).toContainEqual([wood.grain[0], String(wood.grain[1])]);
    expect(floods).toContainEqual([wood.dust[0], String(wood.dust[1])]);
    const specular = filter.querySelector("feSpecularLighting")!;
    expect(specular.getAttribute("lighting-color")).toBe(wood.sheen[0]);
    expect(specular.getAttribute("specularConstant")).toBe(String(wood.sheen[1]));
    expect(specular.getAttribute("specularExponent")).toBe(String(wood.sheen[2]));
  });

  it("ends cut to the shape of the height map, so nothing is painted outside the carving", () => {
    const last = parse(woodFilter("w", WOODS.pine, AREA, 1)).lastElementChild!;
    expect(last.tagName).toBe("feComposite");
    expect(last.getAttribute("in2")).toBe("SourceGraphic");
    expect(last.getAttribute("operator")).toBe("in");
  });

  it("names every result it reads before reading it", () => {
    const filter = parse(woodFilter("w", WOODS.mahogany, AREA, 1));
    const made = new Set(["SourceGraphic"]);
    for (const step of Array.from(filter.children)) {
      for (const input of ["in", "in2"]) {
        const name = step.getAttribute(input);
        if (name) expect(made.has(name), `${step.tagName} ${input}=${name}`).toBe(true);
      }
      const result = step.getAttribute("result");
      if (result) made.add(result);
    }
  });
});
