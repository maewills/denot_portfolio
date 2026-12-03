/**
 * The mouldings: each frame on the Art page is one of these, carved in one of
 * the woods (woods.ts). They follow the carved wooden frames of the 1600s to
 * the 1800s: acanthus scrolls, rope twist, egg and dart, Dutch ripples,
 * rococo C-scrolls and shells, bobbins and gadroons.
 *
 * Every measurement is in the moulding's own units: it is 60 wide (`T`), and
 * `y` runs from its outer edge (0) to the sight edge beside the picture (60).
 */
import { type Carver, cove, flat, ogee, ramp, through, torus } from "./carving";
import type { Moulding } from "./build";
import { el, n } from "./svg";

const T = 60;

/** The rounded outer lip every frame has. */
function lip(c: Carver, to = 0.55) {
  c.run(0, 3.5, ogee(0.12, to));
}

/** The sight edge: a slope down to the picture, then the rebate. */
function sight(c: Carver, from: number, y = 53, slip = 0) {
  c.run(y, T - 1.2, ramp(from, 0.2), slip);
  c.run(T - 1.2, T, ramp(0.16, 0.02), slip);
  c.line(y, 0.6, 0.5, slip);
}

/* ── Oak: an acanthus scroll, after the carved frames of the early 1700s ── */

function acanthusScroll(c: Carver, y0: number, y1: number) {
  const { P } = c;
  const mid = (y0 + y1) / 2;
  const amp = (y1 - y0) * 0.2;
  const r = (y1 - y0) * 0.24;
  const stemAt = (x: number) => mid + amp * Math.sin((x / P) * 2 * Math.PI);
  c.run(y0, y1, cove(0.14, 0.4));
  const out = [c.stem(through(Array.from({ length: 41 }, (_, k) => [-2 + (k / 40) * (P + 4), stemAt(-2 + (k / 40) * (P + 4))])), 2.6, 0.7)];
  // a tendril springs from the stem at each crest and coils into the hollow beside it
  for (const [x, up] of [
    [P * 0.25, true],
    [P * 0.75, false],
  ] as const) {
    const s = up ? -1 : 1;
    const cx = x + P * 0.1;
    const cy = mid + s * (y1 - y0) * 0.2;
    const fromX = x - P * 0.13;
    const coil = c.spiral(cx, cy, r, Math.PI, 1.35, up);
    out.push(c.stem(`M${n(fromX)} ${n(stemAt(fromX))} Q${n(cx - r * 1.2)} ${n(cy + s * r * 0.4)} ${through(coil).slice(1)}`, 1.9, 0.78));
    // the leaf that wraps the outside of the coil, and one turning back along the stem
    out.push(
      c.leaf(
        [
          [fromX + 1, stemAt(fromX + 1) + s * 0.5],
          [cx - r * 1.25, cy + s * r * 1.05],
          [cx + r * 0.2, cy + s * r * 1.55],
          [cx + r * 1.35, cy + s * r * 0.35],
        ],
        r * 0.95,
        4,
        0.9,
      ),
      c.leaf(
        [
          [x + P * 0.02, stemAt(x + P * 0.02)],
          [x + P * 0.12, stemAt(x) - s * r * 0.9],
          [x + P * 0.22, stemAt(x) - s * r * 0.7],
          [x + P * 0.3, stemAt(x + P * 0.3) - s * r * 0.1],
        ],
        r * 0.6,
        3,
        0.82,
      ),
      // a berry in the heart of the coil
      el("circle", { cx, cy, r: r * 0.26, fill: c.dome(0.55, 0.95) }),
    );
  }
  c.cut(el("g", { "clip-path": c.within(y0, y1) }, out.join("")));
}

export const oak: Moulding = {
  T,
  P: 84,
  carve(c) {
    lip(c);
    c.run(3.5, 10.5, torus(0.38, 0.6));
    c.beadAndReel(3.9, 10.1, 6, 0.4, 0.86);
    c.run(10.5, 12.5, flat(0.5));
    c.line(10.5, 0.7, 0.6);
    acanthusScroll(c, 12.5, 40);
    c.line(40, 0.7, 0.6);
    c.run(40, 42.5, flat(0.52));
    c.run(42.5, 50.5, cove(0.26, 0.46));
    c.pearls(42.8, 50.2, 12, 0.36, 0.86);
    c.run(50.5, 53, flat(0.46));
    sight(c, 0.44);
  },
  grain: (c) => c.grain({ lines: 26, waviness: 1.3, dark: 1, seed: 11, flecks: 22 }),
  // a spray of acanthus over each corner, from a rosette
  corner: (c) =>
    [
      c.leaf([[5, 5], [16, 9], [30, 22], [43, 43]], 15, 5, 0.95),
      c.leaf([[6, 4], [18, 2], [32, 4], [46, 13]], 10, 4, 0.9),
      c.leaf([[4, 6], [2, 18], [4, 32], [13, 46]], 10, 4, 0.9),
      el("circle", { cx: 12, cy: 12, r: 6, fill: c.dome(0.6, 1) }),
    ].join(""),
};

/* ── Walnut: rope twist, a plain frieze for the figure, and a carved slip of pale fruitwood ── */

export const walnut: Moulding = {
  T,
  P: 60,
  carve(c) {
    lip(c, 0.5);
    c.rope(3.5, 20, 6, 0.92);
    c.run(20, 22, flat(0.46));
    c.line(20, 0.6, 0.6);
    c.run(22, 41, cove(0.3, 0.44));
    c.line(41, 0.8, 0.7);
    c.run(41, 43, flat(0.32));
    c.leafTips(43, 54, 8, 0.3, 0.74, 1);
    sight(c, 0.48, 54, 1);
  },
  grain: (c) => c.grain({ lines: 30, waviness: 1.7, dark: 1, seed: 23 }),
};

/* ── Mahogany: bead and reel, egg and dart, a polished ogee ── */

export const mahogany: Moulding = {
  T,
  P: 60,
  carve(c) {
    lip(c);
    c.run(3.5, 10, torus(0.38, 0.58));
    c.beadAndReel(3.8, 9.7, 5, 0.4, 0.84);
    c.run(10, 12, flat(0.5));
    c.line(10, 0.6, 0.6);
    c.eggAndDart(12, 31, 5);
    c.line(31, 0.7, 0.6);
    c.run(31, 33, flat(0.52));
    c.run(33, 45, ogee(0.56, 0.3));
    c.run(45, 51, torus(0.3, 0.46));
    c.reeds(45.5, 50.5, 3, 0.22);
    c.run(51, 53, flat(0.4));
    sight(c, 0.38);
  },
  grain: (c) => c.grain({ lines: 28, waviness: 2.2, dark: 1, seed: 31 }),
};

/* ── Ebonised: the waved ripple mouldings of 1600s Holland ── */

export const ebony: Moulding = {
  T,
  P: 48,
  carve(c) {
    lip(c, 0.5);
    c.run(3.5, 20, torus(0.3, 0.82));
    c.ripples(3.5, 20, 12, 1.5, 0.36);
    c.run(20, 23, flat(0.42));
    c.line(20, 0.6, 0.6);
    c.run(23, 41, cove(0.3, 0.46));
    c.waves(23, 41, 5, 3, 0.36);
    c.line(41, 0.6, 0.6);
    c.run(41, 43, flat(0.42));
    c.run(43, 52, torus(0.3, 0.66));
    c.ripples(43, 52, 16, 1, 0.4);
    c.run(52, 53.5, flat(0.36));
    sight(c, 0.34, 53.5);
  },
  grain: (c) => c.grain({ lines: 22, waviness: 1.2, dark: 1, seed: 41 }),
};

/* ── Chestnut: rococo C-scrolls round a shell, after the frames of the 1750s ── */

function rocaille(c: Carver, y0: number, y1: number) {
  const { P } = c;
  const h = y1 - y0;
  const mid = y0 + h * 0.48;
  c.run(y0, y1, cove(0.1, 0.34));
  const r = h * 0.27;
  const out = [
    // a pair of C-scrolls, each open toward the shell between them
    c.cScroll(P * 0.27, mid, r, 0, 3.2, 0.86),
    c.cScroll(P * 0.73, mid, r, Math.PI, 3.2, 0.86),
    // the shell, hinged at the sight side and fanning out toward the edge
    c.shell(P / 2, y1 - h * 0.08, h * 0.62, -Math.PI / 2, 1.5, 7, 0.92),
    // an upright acanthus leaf where one repeat meets the next, its tip curling over
    c.leaf([[0, y1 - 1], [-6, y1 - h * 0.45], [6, y0 + h * 0.4], [-2, y0 + 2]], h * 0.4, 5, 0.86),
    c.stem(through(c.spiral(-3.2, y0 + h * 0.2, h * 0.09, 0, 1.1, false)), 1.6, 0.9),
    c.stem(through(c.spiral(3.2, y0 + h * 0.2, h * 0.09, Math.PI, 1.1, true)), 1.6, 0.9),
  ];
  c.cut(el("g", { "clip-path": c.within(y0, y1) }, out.join("")));
}

export const chestnut: Moulding = {
  T,
  P: 96,
  carve(c) {
    lip(c);
    c.run(3.5, 7, torus(0.4, 0.62));
    c.line(7, 0.6, 0.6);
    rocaille(c, 7, 45);
    c.line(45, 0.6, 0.6);
    c.run(45, 47, flat(0.48));
    c.run(47, 53, torus(0.32, 0.5));
    c.beadAndReel(47.3, 52.7, 9, 0.34, 0.78);
    sight(c, 0.42);
  },
  grain: (c) => c.grain({ lines: 26, waviness: 1.8, dark: 1, seed: 53 }),
  // a shell cartouche over each corner, held between two C-scrolls
  corner: (c) =>
    [
      c.shell(41, 41, 27, (-3 * Math.PI) / 4, 1.45, 7, 0.94),
      c.cScroll(47, 21, 6, Math.PI * 0.75, 2.6, 0.9),
      c.cScroll(21, 47, 6, Math.PI * 0.75, 2.6, 0.9),
    ].join(""),
};

/* ── Fruitwood: a bobbin frame, a row of turned balls ── */

export const fruitwood: Moulding = {
  T,
  P: 60,
  carve(c) {
    lip(c, 0.48);
    c.run(3.5, 8, torus(0.36, 0.52));
    c.line(8, 0.7, 0.6);
    c.balls(8, 40, 2);
    c.line(40, 0.7, 0.6);
    c.run(40, 43, flat(0.42));
    c.run(43, 53, cove(0.28, 0.44));
    sight(c, 0.42);
  },
  grain: (c) => c.grain({ lines: 24, waviness: 1.5, dark: 1, seed: 67 }),
};

/* ── Pine: gadroons, reeds and a run of leaf tips, in stripped antique pine ── */

export const pine: Moulding = {
  T,
  P: 60,
  carve(c) {
    lip(c);
    c.gadroons(3.5, 22, 6, 0.24, 0.9);
    c.line(22, 0.7, 0.6);
    c.run(22, 25, flat(0.48));
    c.run(25, 42, flat(0.42));
    c.reeds(25.5, 41.5, 6, 0.3);
    c.line(42, 0.7, 0.6);
    c.run(42, 44.5, flat(0.44));
    c.leafTips(44.5, 53, 10, 0.3, 0.66);
    sight(c, 0.42);
  },
  grain: (c) => c.grain({ lines: 22, waviness: 2.4, dark: 1, seed: 79 }),
};
