/**
 * Puts a frame together, the way a framer does: four lengths of the same
 * moulding, mitred at the corners, with a carved ornament glued over each
 * corner when the design has one.
 *
 * The result is a square picture made for CSS `border-image`, cut into nine:
 *
 *     +-----+-------+-----+
 *     |  ⌜  |  top  |  ⌝  |    T: the width of the moulding
 *     +-----+-------+-----+    P: one repeat of its ornament
 *     | left|       |right|    S = T + P + T
 *     +-----+-------+-----+
 *     |  ⌞  | bottom|  ⌟  |    The browser keeps the corners and repeats
 *     +-----+-------+-----+    each edge's middle piece along that side.
 *
 * So that the repeats join without a seam, every length of moulding is
 * carved as one continuous run that starts and ends a whole repeat beyond
 * the frame, and is lit before it is cut to its mitre: the middle piece
 * then holds exactly one repeat, lit just as its neighbours are.
 */
import type { Carver } from "./carving";
import { el, hp, n, pts } from "./svg";
import { woodFilter, type Wood } from "./woods";

export interface Moulding {
  /** The width of the moulding (the slice). */
  T: number;
  /** One repeat of its ornament. */
  P: number;
  /** Carves one repeat of the moulding, lying flat: the outer edge at y = 0, the sight edge at y = T. */
  carve: (c: Carver) => void;
  /** The grain over that repeat (Carver.grain). */
  grain: (c: Carver) => string;
  /** An ornament for the top-left corner, if the design has one; it is turned for the other three. */
  corner?: (c: Carver) => string;
}

/** The four sides, as turns of the top length: top, right, bottom, left. */
function turns(S: number) {
  return ["", `translate(${n(S)} 0) rotate(90)`, `translate(${n(S)} ${n(S)}) rotate(180)`, `translate(0 ${n(S)}) rotate(270)`];
}

/** Each side's mitred length, from the outer edge in to the sight edge. */
function mitres(S: number, T: number): [number, number][][] {
  return [
    [[0, 0], [S, 0], [S - T, T], [T, T]],
    [[S, 0], [S, S], [S - T, S - T], [S - T, T]],
    [[S, S], [0, S], [T, S - T], [S - T, S - T]],
    [[0, S], [0, 0], [T, T], [T, S - T]],
  ];
}

export function buildFrame(moulding: Moulding, wood: Wood, carver: Carver, scale: number): string {
  const { T, P } = moulding;
  const S = 2 * T + P;
  const turned = turns(S);
  const cuts = mitres(S, T);

  moulding.carve(carver);
  const grain = moulding.grain(carver);
  const corner = moulding.corner?.(carver) ?? "";

  // one continuous length: whole repeats from a repeat before the frame to a repeat beyond it
  const repeats = Array.from({ length: Math.ceil(S / P) + 3 }, (_, k) => T + (k - 2) * P);
  const length = (id: string) => repeats.map((x) => el("use", { href: `#${id}`, x })).join("");

  const defs = [
    ...carver.defs.values(),
    woodFilter("wood", wood, { x: -2, y: -2, width: S + 4, height: S + 4 }, scale),
    el("g", { id: "repeat-ground" }, carver.grounds.join("")),
    el("g", { id: "repeat-cut" }, carver.cuts.join("")),
    el("g", { id: "repeat-grain" }, grain),
    // every ground first, then every cut, so no ground paints out an ornament leaning into its repeat
    el("g", { id: "length" }, length("repeat-ground") + length("repeat-cut")),
    el("g", { id: "length-grain" }, length("repeat-grain")),
    ...cuts.map((cut, i) => el("clipPath", { id: `mitre-${i}` }, el("polygon", { points: pts(cut) }))),
    corner ? el("g", { id: "corner" }, corner) : "",
  ].join("");

  const sides = turned.map((t, i) => el("g", { "clip-path": `url(#mitre-${i})` }, el("use", { href: "#length", transform: t || undefined }))).join("");
  const corners = corner ? turned.map((t) => el("use", { href: "#corner", transform: t || undefined })).join("") : "";
  const figure = turned.map((t, i) => el("g", { "clip-path": `url(#mitre-${i})` }, el("use", { href: "#length-grain", transform: t || undefined }))).join("");
  // the four joints, where one length meets the next
  const joints = el("path", {
    d: `M0 0L${n(T)} ${n(T)}M${n(S)} 0L${n(S - T)} ${n(T)}M${n(S)} ${n(S)}L${n(S - T)} ${n(S - T)}M0 ${n(S)}L${n(T)} ${n(S - T)}`,
    stroke: "rgb(0,0,255)",
    "stroke-opacity": 0.8,
    "stroke-width": 0.45,
  });
  // the back of the frame, under the mitres, so a joint is never a gap
  const back = el("path", { d: `M0 0H${n(S)}V${n(S)}H0ZM${n(T)} ${n(T)}V${n(S - T)}H${n(S - T)}V${n(T)}Z`, "fill-rule": "evenodd", fill: hp(0.3) });

  return svgDocument(S, S, scale, defs, el("g", { filter: "url(#wood)" }, back + sides + corners + el("g", { style: "mix-blend-mode:lighten" }, figure + joints)));
}

/** The SVG document, sized in pixels for the picture it renders to. */
export function svgDocument(width: number, height: number, scale: number, defs: string, body: string) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(width * scale)}" height="${n(height * scale)}" viewBox="0 0 ${n(width)} ${n(height)}">` +
    `<defs>${defs}</defs>${body}</svg>`
  );
}
