/**
 * The oval: a carved walnut cameo frame, as hung over Victorian mantelpieces.
 * A ring of pearls, a laurel wreath growing up both sides from a knot at the
 * foot, bound with ribbon at each side and tied in a bow at the crown, then
 * a row of small beads round the picture.
 *
 * It is drawn whole rather than cut into nine like the others (build.ts), and
 * stretched over its mount: the mount keeps the picture at 3 by 4, so the
 * frame is never stretched by more than a hair. It is 600 wide, and its ring
 * is 60 wide, as wide as the other mouldings, so the same carving fits.
 */
import { Carver, cove, flat, ogee, ramp, torus, type Point, type Profile } from "./carving";
import { svgDocument } from "./build";
import { el, hp, n, pts, carvingRandom } from "./svg";
import { woodFilter, type Wood } from "./woods";

/** The ring's width, as a share of the frame's width: the mount's padding (site-pages.css). */
export const OVAL_RING = 0.1;
export const OVAL_W = 600;
const T = OVAL_W * OVAL_RING;
/** The window holds a 3 by 4 picture; the ring is the same width all round. */
export const OVAL_H = ((OVAL_W - 2 * T) * 4) / 3 + 2 * T;
const CX = OVAL_W / 2;
const CY = OVAL_H / 2;

/** A place on the ring: `d` in from the outer edge, at angle `a` round it. */
interface Spot {
  x: number;
  y: number;
  /** The direction along the ring, in degrees. */
  along: number;
}

function at(d: number, a: number): Spot {
  const rx = CX - d;
  const ry = CY - d;
  return {
    x: CX + rx * Math.cos(a),
    y: CY + ry * Math.sin(a),
    along: (Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) * 180) / Math.PI,
  };
}

/** Angles round the ring at depth `d`, from `a0` to `a1`, spaced `pitch` apart along it. */
function spaced(d: number, a0: number, a1: number, pitch: number): number[] {
  const steps = 1600;
  const lengths = [0];
  for (let k = 1; k <= steps; k++) {
    const p = at(d, a0 + ((a1 - a0) * (k - 1)) / steps);
    const q = at(d, a0 + ((a1 - a0) * k) / steps);
    lengths.push(lengths[k - 1] + Math.hypot(q.x - p.x, q.y - p.y));
  }
  const total = lengths[steps];
  const count = Math.max(1, Math.round(total / pitch));
  const out: number[] = [];
  let k = 0;
  for (let i = 0; i < count; i++) {
    const want = ((i + 0.5) * total) / count;
    while (lengths[k + 1] < want) k++;
    const t = (want - lengths[k]) / (lengths[k + 1] - lengths[k] || 1);
    out.push(a0 + ((a1 - a0) * (k + t)) / steps);
  }
  return out;
}

/** The ring from `d0` to `d1`, shaped across its width by `profile`: drawn as fine rings, outside in. */
function ring(d0: number, d1: number, profile: Profile) {
  const step = 0.75;
  const out: string[] = [];
  for (let d = d0; d < d1 - 1e-6; d += step) {
    const mid = Math.min(d + step / 2, d1);
    out.push(el("ellipse", { cx: CX, cy: CY, rx: CX - mid, ry: CY - mid, fill: "none", stroke: hp(profile((mid - d0) / (d1 - d0))), "stroke-width": step + 0.35 }));
  }
  return out.join("");
}

function groove(c: Carver, d: number) {
  return el("ellipse", { cx: CX, cy: CY, rx: CX - d, ry: CY - d, fill: "none", stroke: hp(0), "stroke-opacity": 0.6, "stroke-width": 0.7, filter: c.soften(0.25) });
}

/** Something drawn round the origin, set down at a spot and turned to run along the ring. */
function place(s: Spot, markup: string, turn = 0) {
  return el("g", { transform: `translate(${n(s.x)} ${n(s.y)}) rotate(${n(s.along + turn)})` }, markup);
}

/** A laurel leaf, its base at the origin, pointing along +x. */
function laurel(c: Carver, length: number, width: number) {
  const d = `M0 0 C${n(length * 0.3)} ${n(-width)} ${n(length * 0.75)} ${n(-width * 0.7)} ${n(length)} 0 C${n(length * 0.75)} ${n(width * 0.7)} ${n(length * 0.3)} ${n(width)} 0 0Z`;
  return el(
    "g",
    { filter: c.soften(width * 0.16) },
    el("path", { d, fill: hp(0.88) }) + el("path", { d: `M${n(length * 0.08)} 0 L${n(length * 0.85)} 0`, stroke: hp(0), "stroke-opacity": 0.35, "stroke-width": width * 0.16 }),
  );
}

function wreath(c: Carver, d: number): string {
  const out: string[] = [];
  const top = -Math.PI / 2;
  const foot = Math.PI / 2;
  // a stem round the middle of the band, mostly hidden by its leaves
  out.push(el("ellipse", { cx: CX, cy: CY, rx: CX - d, ry: CY - d, fill: "none", stroke: hp(0.6), "stroke-width": 2, filter: c.soften(0.5) }));
  // two branches grow from the foot, up each side, to the crown
  for (const side of [1, -1]) {
    // room at the foot for the knot, and at the crown for the bow
    const angles = spaced(d, foot - side * 0.05, (side === 1 ? top : top + Math.PI * 2) + side * 0.16, 10.5);
    angles.forEach((a, i) => {
      const s = at(d, a);
      // growing upward: on the right that is against the ring's direction
      const grow = side === 1 ? 180 : 0;
      const jitter = c.between(-5, 5);
      out.push(place(s, laurel(c, 19, 6.4), grow - 34 + jitter), place(s, laurel(c, 18, 6), grow + 34 + jitter));
      if (i % 3 === 1) {
        const berry = at(d + (i % 6 === 1 ? -6.5 : 6.5), a);
        out.push(el("circle", { cx: berry.x, cy: berry.y, r: 2.6, fill: c.dome(0.5, 0.97) }));
      }
    });
  }
  // a rosette at each side, where the wreath is bound
  for (const a of [0, Math.PI]) out.push(rosette(c, at(d, a)));
  // the knot at the foot, where the branches cross
  out.push(rosette(c, at(d, foot)));
  // and a bow at the crown: two loops, and two tails trailing down over the leaves
  const crown = at(d, top);
  const loop = (s: number) => `M0 0 C${n(s * 9)} -13 ${n(s * 31)} -14 ${n(s * 30)} -1 C${n(s * 29)} 10 ${n(s * 10)} 9 0 0Z`;
  const tail = (s: number) => `M${n(s * 2)} 1 C${n(s * 10)} 4 ${n(s * 22)} 5 ${n(s * 34)} 10 L${n(s * 33)} 13.5 L${n(s * 38)} 13 C${n(s * 22)} 9 ${n(s * 9)} 8 ${n(-s * 1)} 4Z`;
  const bow = [
    el("path", { d: tail(1), fill: hp(0.86) }),
    el("path", { d: tail(-1), fill: hp(0.86) }),
    el("path", { d: loop(1), fill: hp(0.97) }),
    el("path", { d: loop(-1), fill: hp(0.97) }),
    // the folds inside each loop
    el("path", { d: "M5 -2 C12 -6 20 -6 25 -1M-5 -2 C-12 -6 -20 -6 -25 -1", fill: "none", stroke: hp(0), "stroke-opacity": 0.4, "stroke-width": 1.1 }),
  ].join("");
  out.push(el("g", { transform: `translate(${n(crown.x)} ${n(crown.y + 1)})`, filter: c.soften(0.7) }, bow));
  out.push(el("ellipse", { cx: crown.x, cy: crown.y, rx: 5.5, ry: 6, fill: c.dome(0.65, 1) }));
  return out.join("");
}

/** A carved flower: six petals round a domed heart. */
function rosette(c: Carver, s: Spot) {
  const petals = Array.from({ length: 6 }, (_, k) =>
    el("ellipse", { cx: 0, cy: -5.2, rx: 3.4, ry: 5, fill: c.dome(0.5, 0.9), transform: `rotate(${k * 60 + 30})` }),
  ).join("");
  return place(s, el("g", { filter: c.soften(0.35) }, petals) + el("circle", { r: 3.6, fill: c.dome(0.7, 1) }));
}

/** The grain: lines running round the ring, each a sum of whole waves, so it closes on itself. */
function grain(seed: number) {
  const rand = carvingRandom(seed);
  const out: string[] = [];
  for (let j = 0; j < 30; j++) {
    const base = (j + rand()) * (T / 30);
    const waves = [2, 3, 5, 7].map((k) => ({ k, a: (rand() * 2.2) / Math.sqrt(k), phase: rand() * Math.PI * 2 }));
    const points: Point[] = Array.from({ length: 241 }, (_, i) => {
      const a = (i / 240) * Math.PI * 2;
      const d = base + waves.reduce((sum, w) => sum + w.a * Math.sin(a * w.k + w.phase), 0);
      const s = at(d, a);
      return [s.x, s.y];
    });
    const broad = rand() < 0.2;
    out.push(
      el("polyline", {
        points: pts(points),
        fill: "none",
        stroke: "rgb(0,0,255)",
        "stroke-opacity": n(broad ? 0.35 : 0.45 + rand() * 0.55),
        "stroke-width": n(broad ? 2.5 + rand() * 3 : 0.3 + rand() * 0.7),
      }),
    );
  }
  return out.join("");
}

export function buildOval(wood: Wood, scale: number): string {
  const c = new Carver(T, T, 101);
  const body: string[] = [
    ring(0, 4, ogee(0.12, 0.55)),
    ring(4, 11, cove(0.3, 0.46)),
    ring(11, 13, flat(0.5)),
    ring(13, 44, cove(0.14, 0.42)),
    ring(44, 47, flat(0.5)),
    ring(47, 53, torus(0.3, 0.5)),
    ring(53, T - 1.2, ramp(0.42, 0.2)),
    ring(T - 1.2, T, ramp(0.16, 0.02)),
    groove(c, 11),
    groove(c, 13),
    groove(c, 44),
    groove(c, 47),
    groove(c, 53),
  ];
  // pearls round the outside, small beads round the picture
  for (const a of spaced(7.5, 0, Math.PI * 2, 7.3)) {
    const s = at(7.5, a);
    body.push(el("circle", { cx: s.x, cy: s.y, r: 3.2 * c.between(0.95, 1.02), fill: c.dome(0.36, 0.86) }));
  }
  for (const a of spaced(50, 0, Math.PI * 2, 6)) {
    const s = at(50, a);
    body.push(place(s, el("ellipse", { rx: 2.4, ry: 2.6, fill: c.dome(0.34, 0.8) })));
  }
  body.push(wreath(c, 28.5));
  const defs = [...c.defs.values(), woodFilter("wood", wood, { x: -2, y: -2, width: OVAL_W + 4, height: OVAL_H + 4 }, scale)].join("");
  return svgDocument(OVAL_W, OVAL_H, scale, defs, el("g", { filter: "url(#wood)" }, body.join("") + el("g", { style: "mix-blend-mode:lighten" }, grain(113))));
}
