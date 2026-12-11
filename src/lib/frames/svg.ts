/**
 * Small helpers for drawing the frames (src/lib/frames): numbers written the
 * same way on every machine, a seeded random number generator, and the
 * "height paint" every carving is drawn in.
 *
 * A frame is first drawn as a height map, not as a picture. Each colour
 * channel means something:
 *
 * - red is height: 0 is the deepest cut, 255 the highest point of the carving;
 * - green marks the second wood (an inlaid slip of another timber);
 * - blue is the grain, the dark figure of the wood.
 *
 * The lighting filter (woods.ts) then reads those channels and lights the
 * carving from the top left, as a room is lit from a window.
 */

/** A number for an attribute: at most two decimals, so the files never churn. */
export function n(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** A list of points for a polygon or polyline. */
export function pts(points: [number, number][]): string {
  return points.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
}

/** An element, with its attributes in the order given. */
export function el(tag: string, attrs: Record<string, string | number | undefined>, children = ""): string {
  const list = Object.entries(attrs)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${typeof value === "number" ? n(value) : value}"`)
    .join("");
  return children ? `<${tag}${list}>${children}</${tag}>` : `<${tag}${list}/>`;
}

const byte = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 255);

/**
 * Height paint: `h` is the height (0 to 1), `slip` is 1 on the second wood.
 * Grain is never painted this way: it is laid on top (carving.ts, `grain`).
 */
export function hp(h: number, slip = 0): string {
  return `rgb(${byte(h)},${byte(slip)},0)`;
}

/** A seeded random number generator (mulberry32): the same carving on every build. */
export function carvingRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point on a cubic Bezier curve. */
export function bezier(p0: number[], p1: number[], p2: number[], p3: number[], t: number): [number, number] {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]) as [number, number];
}
