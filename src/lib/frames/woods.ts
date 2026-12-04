/**
 * The woods, and the light that falls on them.
 *
 * Each frame's height map (svg.ts) goes through one filter, which:
 * 1. lights the carving from the top left, as from a window;
 * 2. colours it: the wood, a second wood for an inlaid slip, the grain;
 * 3. ages it: a century of wax and dust settles in every hollow, darker the
 *    deeper the cut, and the high points are rubbed a little brighter;
 * 4. gives it the soft sheen of old wax polish.
 */
import { el } from "./svg";

export interface Wood {
  /** The colour of the wood in daylight. */
  base: string;
  /** The second wood, for a slip (green in the height map). */
  slip: string;
  /** The dark figure of the grain, and how strongly it shows. */
  grain: [color: string, opacity: number];
  /** What settles in the hollows, and how dark it gets. */
  dust: [color: string, opacity: number];
  /** Wax polish: its colour, strength and tightness (a higher number is a smaller, glossier highlight). */
  sheen: [color: string, strength: number, tightness: number];
  /** How deep the carving looks (the height of 1 in the map, in pixels at REFERENCE_SCALE). */
  relief: number;
}

/**
 * The pixels to one unit of carving that the woods were judged at. The light
 * reads the slope of the carving per pixel, so a frame drawn at another scale
 * has its relief scaled to match, and looks as deep.
 */
export const REFERENCE_SCALE = 5 / 3;

/** Where the light comes from: the top left, a little above the frame. */
const LIGHT = el("feDistantLight", { azimuth: 225, elevation: 42 });

export const WOODS = {
  /** Old oak, quarter-sawn, with its flecks, darkened by two centuries of wax and gone dull. */
  oak: { base: "#8c7050", slip: "#6b543a", grain: ["#2e1a0b", 0.72], dust: ["#1c1007", 0.8], sheen: ["#efe0cc", 0.16, 7], relief: 7 },
  /** Dark walnut, with a slip of pale fruitwood. */
  walnut: { base: "#5a3a22", slip: "#8a6c50", grain: ["#1d0f06", 0.6], dust: ["#0f0803", 0.8], sheen: ["#f3dcc0", 0.3, 10], relief: 7 },
  /** Mahogany, red-brown and French-polished. */
  mahogany: { base: "#6a311e", slip: "#4e2213", grain: ["#220a03", 0.65], dust: ["#140602", 0.8], sheen: ["#ffd9c0", 0.3, 12], relief: 7 },
  /** Ebonised pear: black, with the grain just showing through. */
  ebony: { base: "#2b2320", slip: "#2b2320", grain: ["#000000", 0.45], dust: ["#000000", 0.6], sheen: ["#efe4d6", 0.4, 14], relief: 6 },
  /** Chestnut, a warm middle brown. */
  chestnut: { base: "#7d4c27", slip: "#5f381b", grain: ["#33190a", 0.5], dust: ["#140904", 0.85], sheen: ["#ffdcb4", 0.3, 9], relief: 8 },
  /** Cherry, a fruitwood, gone a deep red-brown with age, its polish worn soft. */
  fruitwood: { base: "#8a5236", slip: "#6f4029", grain: ["#3a1a0b", 0.7], dust: ["#1d0d06", 0.8], sheen: ["#f4dccb", 0.16, 7], relief: 8 },
  /** Stripped antique pine: pale and warm, its grain in strong dark lines, and matte, as stripped wood is. */
  pine: { base: "#b99a74", slip: "#9c7d58", grain: ["#5e3a1a", 0.75], dust: ["#33200f", 0.65], sheen: ["#fff1dc", 0.1, 6], relief: 7 },
} satisfies Record<string, Wood>;

export type WoodName = keyof typeof WOODS;

/** The filter that lights, colours and ages a height map, over the area given, for a frame drawn at `scale` pixels to the unit. */
export function woodFilter(id: string, wood: Wood, area: { x: number; y: number; width: number; height: number }, scale: number): string {
  const relief = (wood.relief * scale) / REFERENCE_SCALE;
  const [grainColor, grainOpacity] = wood.grain;
  const [dustColor, dustOpacity] = wood.dust;
  const [sheenColor, sheenStrength, sheenTightness] = wood.sheen;
  const fe = (tag: string, attrs: Record<string, string | number>, children = "") => el(tag, attrs, children);
  const channel = (row: string) => `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${row} 0 0`;
  return el(
    "filter",
    { id, filterUnits: "userSpaceOnUse", x: area.x, y: area.y, width: area.width, height: area.height, "color-interpolation-filters": "sRGB" },
    [
      // the height map, its edges softened, laid on black so a thin edge is a low edge
      fe("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 0.35, result: "soft" }),
      fe("feFlood", { "flood-color": "#000", result: "black" }),
      fe("feComposite", { in: "soft", in2: "black", operator: "over", result: "flat" }),
      fe("feColorMatrix", { in: "flat", type: "matrix", values: channel("1 0 0"), result: "height" }),
      fe("feColorMatrix", { in: "flat", type: "matrix", values: channel("0 1 0"), result: "slip" }),
      fe("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: channel("0 0 1"), result: "figure" }),
      // light
      fe("feDiffuseLighting", { in: "height", surfaceScale: relief, diffuseConstant: 1, "lighting-color": "#fff", result: "diffuse" }, LIGHT),
      fe("feSpecularLighting", { in: "height", surfaceScale: relief, specularConstant: sheenStrength, specularExponent: sheenTightness, "lighting-color": sheenColor, result: "sheen" }, LIGHT),
      // the hollows: where the carving sits below the carving around it
      fe("feGaussianBlur", { in: "height", stdDeviation: 2.2, result: "around" }),
      fe("feComposite", { in: "around", in2: "height", operator: "arithmetic", k2: 5, k3: -5, result: "hollows" }),
      // the wood, the slip and the grain
      fe("feFlood", { "flood-color": wood.base, result: "wood" }),
      fe("feFlood", { "flood-color": wood.slip }),
      fe("feComposite", { in2: "slip", operator: "in", result: "slipwood" }),
      fe("feComposite", { in: "slipwood", in2: "wood", operator: "over", result: "woods" }),
      fe("feFlood", { "flood-color": grainColor, "flood-opacity": grainOpacity }),
      fe("feComposite", { in2: "figure", operator: "in", result: "grain" }),
      fe("feComposite", { in: "grain", in2: "woods", operator: "over", result: "timber" }),
      // lit: a little light from the room everywhere, the window's light on what faces it
      fe("feComposite", { in: "timber", in2: "diffuse", operator: "arithmetic", k1: 1.05, k2: 0.28, result: "lit" }),
      // aged: dust in the hollows
      fe("feFlood", { "flood-color": dustColor, "flood-opacity": dustOpacity }),
      fe("feComposite", { in2: "hollows", operator: "in", result: "dust" }),
      fe("feComposite", { in: "dust", in2: "lit", operator: "over", result: "aged" }),
      // polished
      fe("feComposite", { in: "aged", in2: "sheen", operator: "arithmetic", k2: 1, k3: 1, result: "polished" }),
      fe("feComposite", { in: "polished", in2: "SourceGraphic", operator: "in" }),
    ].join(""),
  );
}

