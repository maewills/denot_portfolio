/**
 * The carver's tools: every moulding (designs.ts) is built from these.
 *
 * A moulding is drawn one repeat at a time, lying flat: `x` runs along the
 * length of the moulding from 0 to `P` (one repeat of its ornament) and `y`
 * runs across it, from the outer edge of the frame (0) to the sight edge
 * beside the picture (`T`). Everything is height paint (svg.ts).
 *
 * The carver works in two passes, as a real one does:
 * - the ground: the plain mouldings (`run`), shaped across their width;
 * - the cuts: the ornament carved into and onto that ground.
 * Every ground of the whole length is laid before any ornament (build.ts),
 * so an ornament that leans over into the next repeat is never painted out
 * by that repeat's ground.
 *
 * Two kinds of paint:
 * - solid paint sets the height outright;
 * - a wash is see-through, so it adds to or takes from the height beneath:
 *   ripples, reeds and fine sunk lines that follow the curve of a moulding.
 *   A wash is painted exactly once over each repeat (clipped to it), because
 *   two coats would cut twice as deep and leave a line at every join.
 */
import { bezier, el, hp, n, pts, carvingRandom } from "./svg";

export type Profile = (t: number) => number;
export type Point = [number, number];

/** A rounded bead: low at both edges, high in the middle. */
export const torus = (low: number, high: number): Profile => (t) => low + (high - low) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
/** A hollow: high at both edges, low in the middle. */
export const cove = (low: number, high: number): Profile => (t) => high - (high - low) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
/** A straight slope. */
export const ramp = (from: number, to: number): Profile => (t) => from + (to - from) * t;
/** An S-curve from one height to another. */
export const ogee = (from: number, to: number): Profile => (t) => from + ((to - from) * (1 - Math.cos(Math.PI * t))) / 2;
/** A flat. */
export const flat = (h: number): Profile => () => h;

/** A path through points, as straight segments. */
export const through = (points: Point[]) => `M${pts(points).replace(/ /g, " L")}`;

export class Carver {
  readonly defs = new Map<string, string>();
  readonly grounds: string[] = [];
  readonly cuts: string[] = [];
  readonly rand: () => number;

  constructor(
    /** The length of one repeat. */
    readonly P: number,
    /** The width of the moulding, outer edge to sight edge. */
    readonly T: number,
    seed: number,
  ) {
    this.rand = carvingRandom(seed);
  }

  /** A random number between `a` and `b`, the same on every build. */
  between(a: number, b: number) {
    return a + (b - a) * this.rand();
  }

  /** Lays a ground (the first pass). */
  ground(markup: string) {
    this.grounds.push(markup);
  }

  /** Carves an ornament (the second pass). */
  cut(markup: string) {
    this.cuts.push(markup);
  }

  private def(id: string, markup: string) {
    if (!this.defs.has(id)) this.defs.set(id, markup);
    return `url(#${id})`;
  }

  /** A dome: `low` at its rim, `high` at its crown. Round things: beads, eggs, balls. */
  dome(low: number, high: number, slip = 0) {
    const id = `dome-${n(low * 100)}-${n(high * 100)}-${slip}`;
    const stops = [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.9, 0.96, 1]
      .map((r) => el("stop", { offset: r, "stop-color": hp(low + (high - low) * Math.sqrt(1 - r * r), slip) }))
      .join("");
    return this.def(id, el("radialGradient", { id, cx: 0.42, cy: 0.42, r: 0.58, fx: 0.42, fy: 0.42 }, stops));
  }

  /** A cross-section, as a gradient from the top of a shape to its foot. */
  section(profile: Profile, slip = 0, steps = 14) {
    const stops = Array.from({ length: steps + 1 }, (_, i) => i / steps).map((t) => [t, profile(t)] as const);
    const id = `sec-${stops.map(([, h]) => Math.round(h * 255).toString(36)).join("")}-${slip}`;
    return this.def(id, el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, stops.map(([t, h]) => el("stop", { offset: n(t), "stop-color": hp(h, slip) })).join("")));
  }

  /** A soft blur, to round over a cut: the larger `r`, the softer. */
  soften(r: number) {
    const id = `soft-${n(r * 100)}`;
    return this.def(id, el("filter", { id, x: "-30%", y: "-30%", width: "160%", height: "160%" }, el("feGaussianBlur", { stdDeviation: r })));
  }

  /** A clip to a strip across the moulding, so an ornament stays in its run. */
  within(y0: number, y1: number) {
    const id = `run-${n(y0 * 10)}-${n(y1 * 10)}`;
    return this.def(id, el("clipPath", { id }, el("rect", { x: -this.P, y: y0, width: this.P * 3, height: y1 - y0 })));
  }

  /** A clip to exactly one repeat, for a wash. */
  once(y0 = -1, y1 = this.T + 1) {
    const id = `once-${n(y0 * 10)}-${n(y1 * 10)}`;
    return this.def(id, el("clipPath", { id }, el("rect", { x: 0, y: y0, width: this.P, height: y1 - y0 })));
  }

  /** A run of moulding from `y0` to `y1`, with the given cross-section. */
  run(y0: number, y1: number, profile: Profile, slip = 0) {
    this.ground(el("rect", { x: -1, y: y0, width: this.P + 2, height: y1 - y0, fill: this.section(profile, slip) }));
  }

  /** A fine sunk line along the moulding, as a carver's V-tool leaves. */
  line(y: number, width: number, depth: number, slip = 0) {
    this.cut(
      el("g", { "clip-path": this.once() }, el("rect", { x: -2, y: y - width / 2, width: this.P + 4, height: width, fill: hp(0, slip), "fill-opacity": depth, filter: this.soften(width * 0.35) })),
    );
  }

  /** Reeds: fine ridges running along the moulding. */
  reeds(y0: number, y1: number, count: number, depth: number, slip = 0) {
    const pitch = (y1 - y0) / count;
    const reeds = Array.from({ length: count }, (_, i) =>
      el("rect", { x: -2, y: y0 + i * pitch + pitch * 0.2, width: this.P + 4, height: pitch * 0.6, fill: hp(1, slip), "fill-opacity": depth }),
    ).join("");
    this.cut(el("g", { "clip-path": this.once() }, el("g", { filter: this.soften(pitch * 0.22) }, reeds)));
  }

  /** Pearls: a row of round beads. */
  pearls(y0: number, y1: number, count: number, low: number, high: number, slip = 0) {
    const pitch = this.P / count;
    const r = Math.min(pitch * 0.44, (y1 - y0) / 2);
    const cy = (y0 + y1) / 2;
    this.cut(Array.from({ length: count }, (_, i) => el("circle", { cx: (i + 0.5) * pitch, cy, r: r * this.between(0.95, 1.02), fill: this.dome(low, high, slip) })).join(""));
  }

  /** Bead and reel: a long bead, then two thin discs. */
  beadAndReel(y0: number, y1: number, count: number, low: number, high: number, slip = 0) {
    const pitch = this.P / count;
    const cy = (y0 + y1) / 2;
    const ry = (y1 - y0) / 2;
    this.cut(
      Array.from({ length: count }, (_, i) => {
        const x = i * pitch;
        return (
          el("ellipse", { cx: x + pitch * 0.37, cy, rx: pitch * 0.31, ry: ry * 0.92, fill: this.dome(low, high, slip) }) +
          el("ellipse", { cx: x + pitch * 0.79, cy, rx: pitch * 0.06, ry: ry * 0.72, fill: this.dome(low, high * 0.94, slip) }) +
          el("ellipse", { cx: x + pitch * 0.93, cy, rx: pitch * 0.06, ry: ry * 0.72, fill: this.dome(low, high * 0.94, slip) })
        );
      }).join(""),
    );
  }

  /** Egg and dart: eggs in carved cups, with an arrow between each pair. */
  eggAndDart(y0: number, y1: number, count: number, slip = 0) {
    const pitch = this.P / count;
    const h = y1 - y0;
    this.run(y0, y1, cove(0.1, 0.32), slip);
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const x = i * pitch;
      const cx = x + pitch / 2;
      // the cup: a rim that wraps the egg
      const cup = `M${n(cx - pitch * 0.43)} ${n(y0 + h * 0.02)} C${n(cx - pitch * 0.45)} ${n(y0 + h * 0.75)} ${n(cx - pitch * 0.2)} ${n(y0 + h * 0.98)} ${n(cx)} ${n(y0 + h * 0.98)} C${n(cx + pitch * 0.2)} ${n(y0 + h * 0.98)} ${n(cx + pitch * 0.45)} ${n(y0 + h * 0.75)} ${n(cx + pitch * 0.43)} ${n(y0 + h * 0.02)}`;
      out.push(el("path", { d: cup, fill: "none", stroke: hp(0.72, slip), "stroke-width": pitch * 0.1, "stroke-linecap": "round", filter: this.soften(pitch * 0.025) }));
      // the egg, a little fuller at the top
      const egg = `M${n(cx)} ${n(y0 + h * 0.1)} C${n(cx + pitch * 0.33)} ${n(y0 + h * 0.1)} ${n(cx + pitch * 0.3)} ${n(y0 + h * 0.86)} ${n(cx)} ${n(y0 + h * 0.86)} C${n(cx - pitch * 0.3)} ${n(y0 + h * 0.86)} ${n(cx - pitch * 0.33)} ${n(y0 + h * 0.1)} ${n(cx)} ${n(y0 + h * 0.1)}Z`;
      out.push(el("path", { d: egg, fill: this.dome(0.38, 0.98, slip) }));
      // the dart, pointing to the picture
      out.push(
        el("path", {
          d: `M${n(x)} ${n(y0 + h * 0.08)} L${n(x)} ${n(y0 + h * 0.62)} M${n(x - pitch * 0.11)} ${n(y0 + h * 0.6)} L${n(x)} ${n(y0 + h * 0.94)} L${n(x + pitch * 0.11)} ${n(y0 + h * 0.6)} Z`,
          fill: hp(0.78, slip),
          stroke: hp(0.78, slip),
          "stroke-width": pitch * 0.05,
          "stroke-linejoin": "round",
          filter: this.soften(pitch * 0.02),
        }),
      );
    }
    this.cut(el("g", { "clip-path": this.within(y0, y1) }, out.join("")));
  }

  /** Rope twist: strands laid on the slant, as a cable. */
  rope(y0: number, y1: number, count: number, high: number, slip = 0) {
    const pitch = this.P / count;
    const h = y1 - y0;
    const slant = h * 0.9;
    this.run(y0, y1, torus(0.2, 0.42), slip);
    const strands = Array.from({ length: count }, (_, i) => {
      const x = i * pitch;
      const d = `M${n(x - slant / 2)} ${n(y0 - 1)} C${n(x - slant * 0.05)} ${n(y0 + h * 0.2)} ${n(x + slant * 0.05)} ${n(y1 - h * 0.2)} ${n(x + slant / 2)} ${n(y1 + 1)}`;
      return el("path", { d, fill: "none", stroke: hp(high, slip), "stroke-width": pitch * 0.68, "stroke-linecap": "round" });
    }).join("");
    this.cut(el("g", { "clip-path": this.within(y0, y1) }, el("g", { filter: this.soften(pitch * 0.17) }, strands)));
  }

  /** Ripples: the waved ridges of a Dutch ebony frame, across the moulding (a wash). */
  ripples(y0: number, y1: number, count: number, waves: number, depth: number, slip = 0) {
    const pitch = this.P / count;
    const h = y1 - y0;
    const amp = pitch * 0.3;
    const ridges = Array.from({ length: count + 2 }, (_, i) => {
      const x = (i - 1) * pitch;
      const points: Point[] = Array.from({ length: 25 }, (_, k) => {
        const t = k / 24;
        return [x + amp * Math.sin(t * waves * 2 * Math.PI), y0 - 0.5 + t * (h + 1)];
      });
      return el("polyline", { points: pts(points), fill: "none", stroke: hp(1, slip), "stroke-opacity": depth, "stroke-width": pitch * 0.5 });
    }).join("");
    this.cut(el("g", { "clip-path": this.once(y0, y1) }, el("g", { filter: this.soften(pitch * 0.16) }, ridges)));
  }

  /** Waves along the moulding: a ripple that runs its length (a wash). */
  waves(y0: number, y1: number, lines: number, repeats: number, depth: number, slip = 0) {
    const pitch = (y1 - y0) / lines;
    const amp = pitch * 0.35;
    const out = Array.from({ length: lines }, (_, j) => {
      const y = y0 + (j + 0.5) * pitch;
      const points: Point[] = Array.from({ length: 51 }, (_, k) => {
        const x = ((k - 5) / 40) * this.P;
        return [x, y + amp * Math.sin(((x * repeats) / this.P) * 2 * Math.PI + j * 1.3)];
      });
      return el("polyline", { points: pts(points), fill: "none", stroke: hp(1, slip), "stroke-opacity": depth, "stroke-width": pitch * 0.5 });
    }).join("");
    this.cut(el("g", { "clip-path": this.once(y0, y1) }, el("g", { filter: this.soften(pitch * 0.18) }, out)));
  }

  /** Gadroons: fat lobes on the slant, with deep cuts between. */
  gadroons(y0: number, y1: number, count: number, low: number, high: number, slip = 0) {
    const pitch = this.P / count;
    const h = y1 - y0;
    const w = pitch * 0.8;
    const slant = h * 0.5;
    this.run(y0, y1, flat(low), slip);
    const lobes = Array.from({ length: count }, (_, i) => {
      const x = i * pitch + pitch / 2;
      const d = `M${n(x - slant / 2)} ${n(y0 + w * 0.42)} L${n(x + slant / 2)} ${n(y1 - w * 0.42)}`;
      return el("path", { d, fill: "none", stroke: hp(high, slip), "stroke-width": w, "stroke-linecap": "round" });
    }).join("");
    this.cut(el("g", { "clip-path": this.within(y0, y1) }, el("g", { filter: this.soften(w * 0.24) }, lobes)));
  }

  /** Balls: a bobbin moulding, round beads as big as the run is wide, with collars between. */
  balls(y0: number, y1: number, count: number, slip = 0) {
    const pitch = this.P / count;
    const cy = (y0 + y1) / 2;
    const r = Math.min(pitch * 0.45, (y1 - y0) / 2);
    this.run(y0, y1, cove(0.08, 0.28), slip);
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const x = i * pitch;
      out.push(el("ellipse", { cx: x, cy, rx: pitch * 0.07, ry: r * 0.5, fill: this.dome(0.2, 0.55, slip) }));
      out.push(el("circle", { cx: x + pitch / 2, cy, r: r * this.between(0.97, 1.01), fill: this.dome(0.16, 1, slip) }));
    }
    this.cut(out.join(""));
  }

  /** Leaf tips: small pointed leaves, each with a midrib, pointing to the picture. */
  leafTips(y0: number, y1: number, count: number, low: number, high: number, slip = 0) {
    const pitch = this.P / count;
    const h = y1 - y0;
    this.run(y0, y1, flat(low), slip);
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const cx = (i + 0.5) * pitch;
      const w = pitch * 0.46;
      const d = `M${n(cx)} ${n(y0 + h * 0.04)} C${n(cx + w)} ${n(y0 + h * 0.2)} ${n(cx + w * 0.7)} ${n(y0 + h * 0.75)} ${n(cx)} ${n(y1 - h * 0.04)} C${n(cx - w * 0.7)} ${n(y0 + h * 0.75)} ${n(cx - w)} ${n(y0 + h * 0.2)} ${n(cx)} ${n(y0 + h * 0.04)}Z`;
      out.push(el("path", { d, fill: hp(high, slip), filter: this.soften(pitch * 0.07) }));
      out.push(el("path", { d: `M${n(cx)} ${n(y0 + h * 0.18)} L${n(cx)} ${n(y1 - h * 0.15)}`, stroke: hp(0, slip), "stroke-opacity": 0.4, "stroke-width": pitch * 0.07, filter: this.soften(pitch * 0.03) }));
      out.push(el("circle", { cx: i * pitch, cy: y1 - h * 0.25, r: pitch * 0.12, fill: this.dome(low, high * 0.92, slip) }));
    }
    this.cut(el("g", { "clip-path": this.within(y0, y1) }, out.join("")));
  }

  /**
   * An acanthus leaf along a spine (a cubic Bezier), its edge cut into lobes
   * and its middle into a rib. Returns the markup, for scrolls and corners.
   */
  leaf(spine: Point[], width: number, lobes: number, high: number, slip = 0) {
    const [p0, p1, p2, p3] = spine;
    const steps = lobes * 6;
    const left: Point[] = [];
    const right: Point[] = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const [x, y] = bezier(p0, p1, p2, p3, t);
      const a = bezier(p0, p1, p2, p3, Math.max(0, t - 0.01));
      const b = bezier(p0, p1, p2, p3, Math.min(1, t + 0.01));
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / len;
      const ny = (b[0] - a[0]) / len;
      // a leaf is widest a third of the way along, and each lobe bites into the edge
      const body = Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - 0.35 * t);
      const lobe = 0.72 + 0.28 * Math.abs(Math.cos(t * lobes * Math.PI));
      const w = (width / 2) * body * lobe;
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
    }
    const outline = el("polygon", { points: pts([...left, ...right.reverse()]), fill: hp(high, slip) });
    const rib = el("path", {
      d: `M${n(p0[0])} ${n(p0[1])} C${n(p1[0])} ${n(p1[1])} ${n(p2[0])} ${n(p2[1])} ${n(p3[0])} ${n(p3[1])}`,
      fill: "none",
      stroke: hp(0, slip),
      "stroke-opacity": 0.32,
      "stroke-width": width * 0.09,
      "stroke-linecap": "round",
    });
    return el("g", { filter: this.soften(width * 0.07) }, outline + rib);
  }

  /** A spiral, coiling inward `turns` times: the curl at the end of a scroll. */
  spiral(cx: number, cy: number, r: number, start: number, turns: number, clockwise: boolean, tighten = 0.78): Point[] {
    const steps = Math.ceil(turns * 28);
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps;
      const a = start + (clockwise ? 1 : -1) * t * turns * 2 * Math.PI;
      const rr = r * (1 - tighten * t);
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    });
  }

  /** A carved stem: a rounded ridge along a path. Returns the markup. */
  stem(d: string, width: number, high: number, slip = 0) {
    return el("path", { d, fill: "none", stroke: hp(high, slip), "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", filter: this.soften(width * 0.28) });
  }

  /**
   * A shell, as rococo carvers loved: ribs fanning from a hinge at (x, y),
   * opening toward `angle` (radians), with a scalloped rim.
   */
  shell(x: number, y: number, radius: number, angle: number, spread: number, ribs: number, high: number, slip = 0) {
    const fan: Point[] = [[x, y]];
    const ribLines: string[] = [];
    const steps = ribs * 4;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const a = angle - spread / 2 + spread * t;
      const scallop = 1 - 0.1 * Math.abs(Math.sin(t * ribs * Math.PI));
      fan.push([x + Math.cos(a) * radius * scallop, y + Math.sin(a) * radius * scallop]);
    }
    for (let r = 0; r <= ribs; r++) {
      const a = angle - spread / 2 + (spread * (r + 0.5)) / (ribs + 1);
      ribLines.push(`M${n(x + Math.cos(a) * radius * 0.18)} ${n(y + Math.sin(a) * radius * 0.18)} L${n(x + Math.cos(a) * radius * 0.86)} ${n(y + Math.sin(a) * radius * 0.86)}`);
    }
    return el(
      "g",
      { filter: this.soften(Math.min(radius * 0.035, 0.8)) },
      el("polygon", { points: pts(fan), fill: hp(high, slip) }) +
        el("path", { d: ribLines.join(""), stroke: hp(0, slip), "stroke-opacity": 0.5, "stroke-width": radius * 0.075, "stroke-linecap": "round" }),
    );
  }

  /** A C-scroll: a thick arc curling in at both ends. Returns the markup. */
  cScroll(cx: number, cy: number, r: number, facing: number, width: number, high: number, slip = 0) {
    // the arc runs round the back of the C, from one curl to the other
    const sweep = Math.PI * 1.2;
    const from = facing + Math.PI - sweep / 2;
    const arc: Point[] = Array.from({ length: 25 }, (_, k) => {
      const a = from + (sweep * k) / 24;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    const curl = (end: Point, a: number, clockwise: boolean) => {
      const cr = r * 0.42;
      const centre: Point = [end[0] - Math.cos(a) * cr, end[1] - Math.sin(a) * cr];
      return this.spiral(centre[0], centre[1], cr, a, 0.9, clockwise, 0.7);
    };
    const start = curl(arc[0], from, false).reverse();
    const finish = curl(arc[arc.length - 1], from + sweep, true);
    return this.stem(through([...start, ...arc, ...finish]), width, high, slip);
  }

  /**
   * The grain: long lines of figure running along the moulding, drawn in the
   * blue channel and laid over the carving, so it shows on every cut as it
   * would in a solid piece of wood. Each line is a sum of whole waves of the
   * repeat, sampled at the same points in every repeat, so it joins up with
   * the next one exactly.
   */
  grain(options: { lines: number; waviness: number; dark: number; seed: number; flecks?: number }) {
    const rand = carvingRandom(options.seed);
    const out: string[] = [];
    const samples = 32;
    for (let j = 0; j < options.lines; j++) {
      const base = (j + rand()) * (this.T / options.lines);
      const waves = [1, 2, 3].map((k) => ({ k, a: (rand() * options.waviness) / k, phase: rand() * Math.PI * 2 }));
      const points: Point[] = Array.from({ length: samples + 3 }, (_, i) => {
        const x = ((i - 1) / samples) * this.P;
        return [x, base + waves.reduce((sum, w) => sum + w.a * Math.sin((x / this.P) * w.k * 2 * Math.PI + w.phase), 0)];
      });
      const broad = rand() < 0.22;
      out.push(
        el("polyline", {
          points: pts(points),
          fill: "none",
          stroke: "rgb(0,0,255)",
          "stroke-opacity": n(options.dark * (broad ? 0.35 : 0.45 + rand() * 0.55)),
          "stroke-width": n(broad ? 2.5 + rand() * 3 : 0.3 + rand() * 0.7),
        }),
      );
    }
    // flecks: the short rays of quarter-sawn oak
    for (let f = 0; f < (options.flecks ?? 0); f++) {
      const x = rand() * this.P;
      const y = rand() * this.T;
      const len = 1.5 + rand() * 4;
      const tilt = rand() * 0.6 - 0.3;
      for (const shift of x + len > this.P ? [0, -this.P] : [0]) {
        out.push(el("path", { d: `M${n(x + shift)} ${n(y)} l${n(len)} ${n(tilt)}`, stroke: "rgb(0,0,255)", "stroke-opacity": n(options.dark * 0.5), "stroke-width": 0.7, "stroke-linecap": "round" }));
      }
    }
    return el("g", { "clip-path": this.once() }, out.join(""));
  }
}
