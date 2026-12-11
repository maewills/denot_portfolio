/**
 * The bookplate stamp's drawing and the ink it is pressed through, as data:
 * the one source for the stamp on the site (Bookplate and OrnamentDefs,
 * src/components/ornaments/Ornaments.tsx, draw these shapes) and for the
 * logo files and icons drawn from it (./stamp.ts, as markup). The stamp's
 * words are not here: the site sets them in live text, round two arcs.
 *
 * A shape's attributes are named as React names them (`strokeWidth`);
 * `shapeMarkup` writes them as SVG does (`stroke-width`).
 */

/** One SVG element, with what is inside it. */
export type Shape = { tag: string; attrs: Readonly<Record<string, string | number>>; children?: readonly Shape[] };

const shape = (tag: string, attrs: Shape["attrs"], children?: readonly Shape[]): Shape => (children ? { tag, attrs, children } : { tag, attrs });

/** The stamp's own square. */
export const BOOKPLATE_VIEW = 200;

/** The arcs its two lines of words run along: over the top, and under the bottom. */
export const BOOKPLATE_ARCS = { top: "M30 104A70 70 0 0 1 170 104", bottom: "M22 104A78 78 0 0 0 178 104" } as const;

/** Its two rings, outer and inner. */
export const BOOKPLATE_RINGS: readonly Shape[] = [
  shape("circle", { cx: "100", cy: "100", r: "94", fill: "none", stroke: "currentColor", strokeWidth: "2.4" }),
  shape("circle", { cx: "100", cy: "100", r: "88", fill: "none", stroke: "currentColor", strokeWidth: "0.9" }),
];

const PETALS = [0, 72, 144, 216, 288];

/** A five-petalled flower at (x, y). */
const bloom = (x: number, y: number, scale: number): Shape =>
  shape("g", { transform: `translate(${x} ${y}) scale(${scale})` }, [
    shape(
      "g",
      { fill: "currentColor", fillOpacity: "0.2", stroke: "currentColor", strokeWidth: "0.9" },
      PETALS.map((turn) => shape("ellipse", { cy: "-5.2", rx: "2.9", ry: "4.6", transform: `rotate(${turn})` })),
    ),
    shape("circle", { r: "2", fill: "currentColor" }),
  ]);

/** A leaf, placed by `transform`. */
const leaf = (transform: string): Shape =>
  shape("g", { transform }, [
    shape("path", { d: "M0 0C5 -6 15 -6 20 0C15 6 5 6 0 0Z", fill: "currentColor", fillOpacity: "0.16", stroke: "currentColor", strokeWidth: "1" }),
    shape("path", { d: "M1 0H15", fill: "none", stroke: "currentColor", strokeWidth: "0.8" }),
  ]);

/** Inside the rings: the open book, the flowers growing from it, and the specks and stars round them. */
export const BOOKPLATE_ART: readonly Shape[] = [
  shape("g", { fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", strokeLinecap: "round" }, [
    shape("path", { d: "M100 122C86 112 68 111 54 117V134C68 128 86 129 100 139C114 129 132 128 146 134V117C132 111 114 112 100 122Z", fill: "currentColor", fillOpacity: "0.14" }),
    shape("path", { d: "M100 122V139M60 126c12 -3 24 -2 34 4M140 126c-12 -3 -24 -2 -34 4" }),
    shape("path", { d: "M100 121C100 100 99 84 100 70M100 112C92 100 86 92 80 84M100 108C108 98 114 90 121 82" }),
  ]),
  bloom(100, 62, 1.7),
  bloom(77, 79, 1.2),
  bloom(124, 77, 1.2),
  leaf("translate(99 96) rotate(-150) scale(0.75)"),
  leaf("translate(101 90) rotate(-30) scale(0.75)"),
  shape("g", { fill: "currentColor" }, [
    shape("circle", { cx: "62", cy: "92", r: "1.4" }),
    shape("circle", { cx: "140", cy: "96", r: "1.4" }),
    shape("circle", { cx: "70", cy: "66", r: "1.1" }),
    shape("circle", { cx: "132", cy: "60", r: "1.1" }),
    shape("path", { d: "M146 76l1.2 3.4l3.4 1.2l-3.4 1.2l-1.2 3.4l-1.2 -3.4l-3.4 -1.2l3.4 -1.2zM55 76l0.9 2.6l2.6 0.9l-2.6 0.9l-0.9 2.6l-0.9 -2.6l-2.6 -0.9l2.6 -0.9z" }),
  ]),
];

/** Rubber-stamp ink (`orn-ink`): it wanders at the edges and runs dry in patches. */
export const INK_FILTER: Shape = shape("filter", { id: "orn-ink", x: "-8%", y: "-15%", width: "116%", height: "130%" }, [
  shape("feTurbulence", { type: "fractalNoise", baseFrequency: "0.04", numOctaves: "2", seed: "4", result: "warp" }),
  shape("feDisplacementMap", { in: "SourceGraphic", in2: "warp", scale: "2.4", xChannelSelector: "R", yChannelSelector: "G", result: "pressed" }),
  shape("feTurbulence", { type: "fractalNoise", baseFrequency: "0.95", numOctaves: "2", seed: "9", result: "grain" }),
  shape("feColorMatrix", { in: "grain", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.2 3.05", result: "holes" }),
  shape("feComposite", { in: "pressed", in2: "holes", operator: "in", result: "dry" }),
  shape("feTurbulence", { type: "fractalNoise", baseFrequency: "0.018", numOctaves: "1", seed: "2", result: "blot" }),
  shape("feColorMatrix", { in: "blot", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.75", result: "pressure" }),
  shape("feComposite", { in: "dry", in2: "pressure", operator: "in" }),
]);

/** The presentation attributes React names in camel case and SVG with dashes. */
const DASHED: Readonly<Record<string, string>> = {
  strokeWidth: "stroke-width",
  strokeLinejoin: "stroke-linejoin",
  strokeLinecap: "stroke-linecap",
  fillOpacity: "fill-opacity",
  textAnchor: "text-anchor",
};

const escapeAttr = (value: string | number) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

/** Shapes as SVG markup, each element closed with its own end tag. */
export function shapeMarkup(shapes: readonly Shape[]): string {
  return shapes
    .map(({ tag, attrs, children = [] }) => {
      const written = Object.entries(attrs).map(([name, value]) => ` ${DASHED[name] ?? name}="${escapeAttr(value)}"`).join("");
      return `<${tag}${written}>${shapeMarkup(children)}</${tag}>`;
    })
    .join("");
}
