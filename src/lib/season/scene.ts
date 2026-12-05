/**
 * Draws a season's Festive pieces for one landscape, as markup sized to the
 * box the illustration fills. Pure and seeded: the same box always gives the
 * same scene, so a resize re-lays it out without the pieces jumping around.
 *
 *   autumn  a pair of small glowing eyes that open, glance about and close; jack-o'-lanterns
 *           on the ground, lit by a flickering candle
 *   winter  loose Christmas lights, no strings, blinking in a pattern
 *   spring  one tree in heavy blossom, lit from below as for yozakura, the
 *           trees round it glowing pink; paper lanterns in the leaves; dew
 *           glittering, mostly in the grass
 *   summer  fireflies
 */

import { coverMap, seeded } from "./cover";
import { CIRCUITS } from "./lights";
import { BLOSSOM_ART, MASK_COLS, MASK_ROWS, PETAL_ART, PUMPKIN_ART, PUMPKIN_GLOW_ART, type Landscape } from "./scenery";
import type { Season } from "./season";
import { TRUNK_COLS, TRUNK_ROWS } from "./trunks";

type Point = [number, number];

const n = (value: number) => Math.round(value * 10) / 10;

/** An ellipse, as fractions of the picture: [x, y of its middle, radius across, radius down]. */
type Ellipse = [number, number, number, number];

/** How far a point (fractions of the picture) is from the middle of `e`: 0 at the middle, 1 on its edge. */
export function ellipseDistance(e: Ellipse, fx: number, fy: number): number {
  return Math.hypot((fx - e[0]) / e[2], (fy - e[1]) / e[3]);
}

/** The foliage cells on screen (a phone crops the sides, a desktop the top),
 *  and only those whose middle is inside `within` when it is given. */
function foliageCells(land: Landscape, map: ReturnType<typeof coverMap>, boxW: number, boxH: number, within?: Ellipse): number[] {
  const cells: number[] = [];
  for (let i = 0; i < land.mask.length; i++) {
    if (land.mask.charAt(i) !== "1") continue;
    const fx = ((i % MASK_COLS) + 0.5) / MASK_COLS;
    const fy = (Math.floor(i / MASK_COLS) + 0.5) / MASK_ROWS;
    if (within && ellipseDistance(within, fx, fy) > 1) continue;
    const x = map.x(fx);
    const y = map.y(fy);
    if (x > 0 && x < boxW && y > 6 && y < boxH) cells.push(i);
  }
  return cells;
}

/** Points spread over the foliage mask, no two closer than `minDistance`;
 *  only on the cells inside the ellipse `within` when it is given. */
export function spreadOnFoliage(
  land: Landscape,
  boxW: number,
  boxH: number,
  density: number,
  minDistance: number,
  random: () => number,
  within?: Ellipse,
): Point[] {
  const map = coverMap(boxW, boxH, land.width, land.height, land.focusX, land.focusY);
  const cells = foliageCells(land, map, boxW, boxH, within);
  const points: Point[] = [];
  const wanted = Math.round(cells.length * density);
  for (let tries = 0; points.length < wanted && tries < wanted * 30; tries++) {
    const cell = cells[Math.floor(random() * cells.length)];
    const point: Point = [
      map.x(((cell % MASK_COLS) + random()) / MASK_COLS),
      map.y((Math.floor(cell / MASK_COLS) + random()) / MASK_ROWS),
    ];
    if (points.every((other) => Math.hypot(other[0] - point[0], other[1] - point[1]) >= minDistance)) points.push(point);
  }
  return points;
}

function svg(id: string, boxW: number, boxH: number, unit: number, body: string): string {
  // `room`: how far past the drawing the blur may spread, as a share of its size
  const blur = (name: string, size: number, room = 2) =>
    `<filter id="${id}-${name}" x="${-room * 100}%" y="${-room * 100}%" width="${(1 + room * 2) * 100}%" height="${(1 + room * 2) * 100}%">` +
    `<feGaussianBlur stdDeviation="${n(size * unit)}"/></filter>`;
  return (
    `<svg viewBox="0 0 ${n(boxW)} ${n(boxH)}" width="100%" height="100%" aria-hidden="true">` +
    `<defs>${blur("halo", 6)}${blur("haze", 15)}${blur("far", 0.9, 0.05)}${blur("near", 0.5, 0.05)}</defs>${body}</svg>`
  );
}

const LIGHTS = ["#ff5a4d", "#ffc14a", "#fff2c4", "#58c7b5", "#ff8a3c", "#7fb2ff"];
/** The colour of the eyes themselves (their glow is warmer). */
const EYE_COLOUR = "#ffd45e";

/**
 * Loose Christmas lights in the trees, no strings, blinking in a pattern
 * (lights.ts). The bulbs are wired to the circuits in turn from left to
 * right, as if along a string draped across the trees, so every circuit has
 * bulbs all over them. A bulb is its glass, always there, dim when it is
 * out; and its light, which the circuit switches: the bulb lit, a point of
 * white on it and its glow in the leaves round it.
 */
function winter(id: string, land: Landscape, w: number, h: number): string {
  const random = seeded(71);
  const { unit } = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  const points = spreadOnFoliage(land, w, h, 0.3, 20 * unit, random);
  const circuit = new Map(
    points
      .map((point, i) => [point[0], i] as const)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .map(([, i], order) => [i, order % CIRCUITS]),
  );
  const body = points
    .map(([x, y], i) => {
      const colour = LIGHTS[Math.floor(random() * LIGHTS.length)];
      const bulb = `cx="${n(x)}" cy="${n(y)}" r="${n(2.6 * unit)}" fill="${colour}"`;
      const shine = `cx="${n(x - 0.8 * unit)}" cy="${n(y - 0.8 * unit)}" r="${n(0.9 * unit)}" fill="#fff"`;
      return (
        `<g class="season-light">` +
        `<circle ${bulb} fill-opacity=".32"/><circle ${shine} fill-opacity=".3"/>` +
        `<g class="season-light-lit" data-circuit="${circuit.get(i)}">` +
        `<circle cx="${n(x)}" cy="${n(y)}" r="${n(12 * unit)}" fill="${colour}" fill-opacity=".6" filter="url(#${id}-halo)"/>` +
        `<circle ${bulb}/><circle ${shine} fill-opacity=".9"/></g></g>`
      );
    })
    .join("");
  return svg(id, w, h, unit, body);
}

/** Whether a point of the box is on a foliage cell of the picture. */
function onFoliage(land: Landscape, map: ReturnType<typeof coverMap>, x: number, y: number): boolean {
  const fx = (x - map.x(0)) / (map.x(1) - map.x(0));
  const fy = (y - map.y(0)) / (map.y(1) - map.y(0));
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return false;
  return land.mask.charAt(Math.floor(fy * MASK_ROWS) * MASK_COLS + Math.floor(fx * MASK_COLS)) === "1";
}

/** Whether a point of the box is on the wood of the picture: a trunk or a bough. */
function onWood(land: Landscape, map: ReturnType<typeof coverMap>, x: number, y: number): boolean {
  const fx = (x - map.x(0)) / (map.x(1) - map.x(0));
  const fy = (y - map.y(0)) / (map.y(1) - map.y(0));
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return false;
  return land.trunks.charAt(Math.floor(fy * TRUNK_ROWS) * TRUNK_COLS + Math.floor(fx * TRUNK_COLS)) === "1";
}

/** A drop of dew's light: clear in the middle, darker at the rim where it
 *  bends the light, bright low on the far side where it gathers it; and the
 *  soft white of its glint. */
function dewDefs(id: string): string {
  return (
    `<radialGradient id="${id}-drop" fx=".64" fy=".72">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".32" stop-color="#f3fbff" stop-opacity=".42"/>` +
    `<stop offset=".74" stop-color="#d3e6e6" stop-opacity=".22"/><stop offset=".92" stop-color="#7c9d93" stop-opacity=".4"/>` +
    `<stop offset="1" stop-color="#4f7166" stop-opacity=".6"/></radialGradient>` +
    `<radialGradient id="${id}-gleam"><stop offset="0" stop-color="#fff" stop-opacity=".95"/>` +
    `<stop offset=".45" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    // the two sparkles a drop flashes into, drawn once at unit size; a thin
    // line keeps their shape against a pale sky or meadow
    `<path id="${id}-spark8" d="${sparkle(8)}" vector-effect="non-scaling-stroke"/>` +
    `<path id="${id}-spark4" d="${sparkle(4)}" vector-effect="non-scaling-stroke"/>`
  );
}

/**
 * A sparkle, one unit from its middle to its longest point, the long points
 * up, down and to the sides: eight points, the four between them shorter, or
 * four for a small one. Each side curves in towards the middle, so the
 * points are long and fine and the middle solid.
 */
export function sparkle(points: 4 | 8): string {
  const at = (angle: number, radius: number) => `${n(Math.sin(angle) * radius * 100) / 100} ${n(-Math.cos(angle) * radius * 100) / 100}`;
  const step = (Math.PI * 2) / points;
  const tip = (k: number) => (points === 4 || k % 2 === 0 ? 1 : 0.56);
  const waist = points === 4 ? 0.17 : 0.11;
  let d = `M${at(0, 1)}`;
  for (let k = 0; k < points; k++) d += ` Q${at((k + 0.5) * step, waist)} ${at((k + 1) * step, tip(k + 1))}`;
  return `${d}Z`;
}

/** How often a drop glitters: each has its own cycle, between these many
 *  seconds, with two sparks at uneven points in it, so no two drops keep
 *  time and none keeps a steady beat. */
export const GLITTER_CYCLE: [number, number] = [5.5, 13];

/**
 * One drop of dew on a leaf or a blade of grass: a clear bead with its
 * small shadow, a dark rim and a steady point of white where the low sun
 * catches it. At its own random moments the light hits it just so and it
 * glitters: a white sparkle flashes out of it, turning a little, there and
 * gone in a fraction of a second; most drops flash an eight-pointed one, the
 * rest a smaller four-pointed one. No glow round the drop, so it never reads
 * as a firefly.
 */
function dewDrop(id: string, on: "leaf" | "grass", x: number, y: number, r: number, random: () => number): string {
  const hx = n(-r * 0.32);
  const hy = n(-r * 0.36);
  const cycle = GLITTER_CYCLE[0] + random() * (GLITTER_CYCLE[1] - GLITTER_CYCLE[0]);
  // to the hundredth: dozens of drops, and no two on the same cycle
  const hundredths = (value: number) => Math.round(value * 100) / 100;
  const timing = `animation-duration:${hundredths(cycle)}s;animation-delay:${hundredths(-random() * cycle)}s`;
  const eight = random() < 0.65;
  const size = r * (eight ? 3.8 + random() * 1.6 : 2.5 + random());
  const tilt = (random() - 0.5) * 24;
  return (
    `<g class="season-dewdrop" data-on="${on}" transform="translate(${n(x)} ${n(y)})">` +
    `<ellipse cx="${n(r * 0.15)}" cy="${n(r * 0.72)}" rx="${n(r * 0.85)}" ry="${n(r * 0.34)}" fill="#33452c" fill-opacity=".16"/>` +
    // a bead sits a little flattened on its leaf
    `<ellipse rx="${n(r)}" ry="${n(r * 0.88)}" fill="url(#${id}-drop)" stroke="#4d6a5a" stroke-opacity=".42" stroke-width="${n(Math.max(0.35, r * 0.12))}"/>` +
    `<circle cx="${hx}" cy="${hy}" r="${n(Math.max(0.5, r * 0.26))}" fill="#fff" fill-opacity=".85"/>` +
    `<g class="season-glitter${random() < 0.5 ? " season-glitter-alt" : ""}" style="${timing}">` +
    `<circle cx="${hx}" cy="${hy}" r="${n(r * 1.5)}" fill="url(#${id}-gleam)"/>` +
    `<use href="#${id}-spark${eight ? 8 : 4}" transform="translate(${hx} ${hy}) rotate(${n(tilt)}) scale(${n(size)})" fill="#fff" stroke="#5b7a68" stroke-opacity=".5" stroke-width=".6"/>` +
    `</g></g>`
  );
}

/** A little dew on the leaves and the blossom: most of it is in the grass. */
function leafDew(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  const cell = (land.width / MASK_COLS) * map.scale;
  return spreadOnFoliage(land, w, h, 0.045, cell * 2.2, random)
    .map(([x, y]) => dewDrop(id, "leaf", x, y, map.unit * (1.8 + random() * 1.3), random))
    .join("");
}

/** Dew in the grass, in the landscape's `dew` boxes: smaller further off,
 *  higher up the picture, and larger near the foot. */
function grassDew(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  let body = "";
  for (const [x0, x1, y0, y1, count] of land.dew) {
    for (let k = 0; k < count; k++) {
      const fy = y0 + random() * (y1 - y0);
      const x = map.x(x0 + random() * (x1 - x0));
      const y = map.y(fy);
      const near = Math.min(1.25, Math.max(0.6, 0.5 + (fy - 0.35) * 1.3));
      const r = map.unit * (1.5 + random() * 1.2) * near;
      const drop = dewDrop(id, "grass", x, y, r, random);
      if (x > -r && x < w + r && y > -r && y < h + r) body += drop;
    }
  }
  return body;
}

/** The one tree in flower: the owner's blossom gathered in clumps along its
 *  branches, as cherry blossom grows, with leaves and branches showing between
 *  them. Most flowers are small and a few nearer ones larger, the soft,
 *  out-of-focus one at the back, loose petals among them, and fewer and
 *  smaller towards a ragged edge. A pink haze sits behind each clump. */
function blossomTree(land: Landscape, id: string, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number, crown: Ellipse = land.blossomTree): string {
  // A mask cell's width on screen: the blossom is sized to the picture, so
  // the crown is as full on a phone as on a wide screen.
  const cell = (land.width / MASK_COLS) * map.scale;
  const across = map.x(1) - map.x(0);
  const down = map.y(1) - map.y(0);
  const reach = (x: number, y: number) => ellipseDistance(crown, (x - map.x(0)) / across, (y - map.y(0)) / down);
  const soft = BLOSSOM_ART.filter((art) => art.soft);
  const sharp = BLOSSOM_ART.filter((art) => !art.soft);
  type Piece = { art: { src: string; width: number; height: number }; x: number; y: number; size: number; opacity: number; back: boolean };
  const pieces: Piece[] = [];
  let haze = "";
  for (const [cx, cy] of spreadOnFoliage(land, w, h, 1.6, cell * 0.5, random, crown)) {
    // 0 in the middle of the crown, rising towards its edge
    const edge = Math.max(0, reach(cx, cy) - 0.6);
    // a ragged rim, and gaps inside where the leaves show through
    if (random() < edge * 1.2 || random() < 0.1) continue;
    haze += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(cell * (0.45 + random() * 0.4))}"/>`;
    const count = 3 + Math.floor(random() * 8 * (1 - edge));
    for (let f = 0; f < count; f++) {
      const turn = random() * Math.PI * 2;
      const out = Math.sqrt(random()) * cell * 0.55;
      const x = cx + Math.cos(turn) * out;
      const y = cy + Math.sin(turn) * out * 0.8;
      if (!onFoliage(land, map, x, y) || reach(x, y) >= 1.2) continue;
      const roll = random();
      // mostly small, now and then a nearer, larger one
      const near = edge < 0.15 && random() < 0.08 ? 1.5 : 1;
      const size = cell * (0.36 + random() ** 1.7 * 0.7) * near * (1 - edge * 0.6);
      if (roll < 0.14) {
        pieces.push({ art: soft[Math.floor(random() * soft.length)], x, y, size: size * 1.35, opacity: 0.45 + random() * 0.2, back: true });
      } else if (roll < 0.3) {
        pieces.push({ art: PETAL_ART[Math.floor(random() * PETAL_ART.length)], x, y, size: size * 0.5, opacity: 0.65 + random() * 0.25, back: false });
      } else {
        pieces.push({ art: sharp[Math.floor(random() * sharp.length)], x, y, size, opacity: 0.62 + random() * 0.28, back: false });
      }
    }
  }
  // the back first, then the smaller (further) flowers under the larger (nearer)
  pieces.sort((a, b) => Number(b.back) - Number(a.back) || a.size - b.size);
  const draw = ({ art, x, y, size, opacity }: Piece) => {
    const scale = size / Math.max(art.width, art.height);
    const bw = art.width * scale;
    const bh = art.height * scale;
    const flip = random() < 0.5 ? ` scale(-1 1)` : "";
    return (
      `<image href="${art.src}" x="${n(-bw / 2)}" y="${n(-bh / 2)}" width="${n(bw)}" height="${n(bh)}" ` +
      `transform="translate(${n(x)} ${n(y)}) rotate(${n((random() - 0.5) * 140)})${flip}" opacity="${n(opacity)}"/>`
    );
  };
  // Painted soft, as if a little out of focus: the far half of the flowers
  // (the back, and the smaller) more so than the near.
  const far = Math.ceil(pieces.length / 2);
  return (
    `<g class="season-blossom-tree" opacity=".96"><g filter="url(#${id}-haze)" fill="#f7c3d0" fill-opacity=".5">${haze}</g>` +
    `<g filter="url(#${id}-far)">${pieces.slice(0, far).map(draw).join("")}</g>` +
    `<g filter="url(#${id}-near)">${pieces.slice(far).map(draw).join("")}</g></g>`
  );
}

/** How long a paper lantern takes to sway there and back, and its light to
 *  breathe, in seconds: each its own, so a string never moves as one. */
export const LANTERN_SWAY: [number, number] = [4.2, 7.4];

/**
 * Spring's light, drawn once: the paper lantern of a cherry blossom festival
 * (wider at the top than the foot, three faces showing, a rim top and bottom,
 * a blossom crest where the festival's name would be, and a strip of paper
 * hanging from it), one unit tall and hung from 0 0; the light it throws; and
 * the light of the tree lit from below.
 */
function lanternDefs(id: string): string {
  const petals = [0, 72, 144, 216, 288].map((turn) => `<ellipse cy="-.07" rx=".042" ry=".066" transform="rotate(${turn})"/>`).join("");
  return (
    // the paper, lit from inside: white-gold at the heart, pink at the edges
    `<radialGradient id="${id}-paper" cx=".5" cy=".5" r=".66"><stop offset="0" stop-color="#fffbee"/>` +
    `<stop offset=".3" stop-color="#ffe9e2"/><stop offset=".7" stop-color="#fbb5c3"/><stop offset="1" stop-color="#f08aa5"/></radialGradient>` +
    `<radialGradient id="${id}-paper-bloom"><stop offset="0" stop-color="#fff6e2" stop-opacity=".85"/>` +
    `<stop offset=".28" stop-color="#ffd9d6" stop-opacity=".5"/><stop offset=".62" stop-color="#ffb9c9" stop-opacity=".17"/>` +
    `<stop offset="1" stop-color="#ffb9c9" stop-opacity="0"/></radialGradient>` +
    // the crown lit from below: white-gold low in it, pink above and around
    `<radialGradient id="${id}-crown" cx=".5" cy=".62" r=".5"><stop offset="0" stop-color="#fffbea" stop-opacity=".92"/>` +
    `<stop offset=".3" stop-color="#fff0df" stop-opacity=".66"/><stop offset=".64" stop-color="#ffe2d6" stop-opacity=".2"/>` +
    `<stop offset="1" stop-color="#ffe2d6" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${id}-uplight" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3d2" stop-opacity=".7"/>` +
    `<stop offset=".55" stop-color="#ffd9e0" stop-opacity=".3"/><stop offset="1" stop-color="#ffd9e0" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="${id}-pool"><stop offset="0" stop-color="#fff4d6" stop-opacity=".72"/>` +
    `<stop offset=".5" stop-color="#ffd3d2" stop-opacity=".32"/><stop offset="1" stop-color="#ffc9d2" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-lamp"><stop offset="0" stop-color="#fffdf2" stop-opacity=".95"/>` +
    `<stop offset=".5" stop-color="#fff3d9" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d9" stop-opacity="0"/></radialGradient>` +
    `<g id="${id}-lantern">` +
    `<polygon points="-.43,.07 .43,.07 .27,1 -.27,1" fill="url(#${id}-paper)"/>` +
    // the two side faces, turned from the light
    `<polygon points="-.43,.07 -.17,.07 -.105,1 -.27,1" fill="#e8668a" fill-opacity=".26"/>` +
    `<polygon points=".43,.07 .17,.07 .105,1 .27,1" fill="#e8668a" fill-opacity=".26"/>` +
    // the lamp inside, showing through the middle face
    `<ellipse cy=".53" rx=".2" ry=".36" fill="url(#${id}-lamp)"/>` +
    `<g fill="none" stroke="#dc4f78" stroke-width=".024" stroke-linejoin="round">` +
    `<polygon points="-.43,.07 .43,.07 .27,1 -.27,1"/><polyline points="-.17,.07 -.105,1"/><polyline points=".17,.07 .105,1"/></g>` +
    `<rect x="-.37" width=".74" height=".075" rx=".02" fill="#cf4a72"/>` +
    `<rect x="-.25" y=".995" width=".5" height=".06" rx=".02" fill="#cf4a72"/>` +
    `<g transform="translate(0 .53)" fill="#d8527a" fill-opacity=".8">${petals}<circle r=".022" fill="#fff3d6"/></g>` +
    `<rect x="-.034" y="1.055" width=".068" height=".7" fill="#f7a9bd" fill-opacity=".92"/>` +
    `</g>`
  );
}

/** How far apart the lanterns hang, in tree-top cells: few, and scattered. */
export const LANTERN_GAP = 2.2;

/**
 * Paper lanterns in the trees, as hung for yozakura: small, each on its own
 * short cord from a leafy bough, here and there at random, never on a line
 * and never on a trunk. One hangs only where the leaves are (the landscape's
 * `lanternTrees` say which trees), and only where the whole of it, cord to
 * foot, is over foliage. Each is lit pink from inside, sways a little in its
 * own time, and throws its light on the leaves round it.
 */
function paperLanterns(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  const hundredths = (value: number) => Math.round(value * 100) / 100;
  const cell = (land.width / MASK_COLS) * map.scale;
  const across = map.x(1) - map.x(0);
  const down = map.y(1) - map.y(0);
  const tall = down * land.lanternSize;
  let lit = "";
  for (const [x, y] of spreadOnFoliage(land, w, h, 0.7, cell * LANTERN_GAP, random)) {
    const size = tall * (0.8 + random() * 0.4);
    const cord = size * (0.3 + random() * 0.5);
    const sway = LANTERN_SWAY[0] + random() * (LANTERN_SWAY[1] - LANTERN_SWAY[0]);
    const timing = `animation-duration:${hundredths(sway)}s;animation-delay:${hundredths(-random() * sway)}s`;
    const [fx, fy] = [(x - map.x(0)) / across, (y - map.y(0)) / down];
    if (!land.lanternTrees.some(([x0, x1, y0, y1]) => fx >= x0 && fx <= x1 && fy >= y0 && fy <= y1)) continue;
    // among the leaves from where it hangs to its foot, and whole on screen
    if (![0, 0.5, 1].every((part) => onFoliage(land, map, x, y + cord + size * part))) continue;
    // and clear of the wood, the whole width of it
    if ([-0.45, 0, 0.45].some((side) => [0, 0.5, 1].some((part) => onWood(land, map, x + size * side, y + cord + size * part)))) continue;
    if (x < size || x > w - size || y + cord + size * 1.8 > h) continue;
    lit +=
      `<g class="season-paper-lantern" transform="translate(${n(x)} ${n(y)})">` +
      `<circle class="season-paper-bloom" cy="${n(cord + size * 0.5)}" r="${n(size * 2.6)}" fill="url(#${id}-paper-bloom)" style="${timing}"/>` +
      `<g class="season-paper-sway" style="${timing}">` +
      `<line y2="${n(cord)}" stroke="#6b3f4a" stroke-opacity=".7" stroke-width="${n(Math.max(0.5, size * 0.03))}"/>` +
      `<use href="#${id}-lantern" transform="translate(0 ${n(cord)}) scale(${n(size)})"/></g></g>`;
  }
  return lit;
}

/** How far the light of the tree in flower reaches into the tree tops round
 *  it, in the tree's own widths. */
export const GLOW_REACH = 5;

/**
 * The trees glowing, as blossom lit after dark does. Behind the blossom:
 * pink light in the tree tops round the tree in flower, soft, brighter
 * nearer it; the light of its own crown, a fainter one for each other tree
 * in flower, and a soft light where the landscape's `glows` say; and a pool
 * of it on the grass at its foot, with the two small lamps that throw it.
 */
function treeGlow(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  const cell = (land.width / MASK_COLS) * map.scale;
  const across = map.x(1) - map.x(0);
  const down = map.y(1) - map.y(0);
  const [tx, ty, rx, ry] = land.blossomTree;
  const tops = spreadOnFoliage(land, w, h, 0.2, cell * 1.3, random)
    .map(([x, y]) => {
      // how far off the tree in flower, in its own widths: its light falls
      // away, and is gone GLOW_REACH of them off
      const off = Math.hypot((x - map.x(tx)) / across / rx, (y - map.y(ty)) / down / ry);
      const light = 0.44 * (1 - off / GLOW_REACH);
      const r = cell * (0.9 + random() * 0.7);
      return light < 0.08 ? "" : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill-opacity="${Math.round(light * 100) / 100}"/>`;
    })
    .join("");
  const [fx, fy] = land.blossomFoot;
  const [px, py] = [map.x(fx), map.y(fy)];
  const pool = across * rx;
  const lamp = (side: number) => {
    const x = px + side * pool * 0.62;
    const r = Math.max(1.4, map.unit * 2);
    return (
      `<circle cx="${n(x)}" cy="${n(py)}" r="${n(r * 4.5)}" fill="url(#${id}-pool)"/>` +
      `<circle class="season-ground-lamp" cx="${n(x)}" cy="${n(py)}" r="${n(r)}" fill="#fffbe9"/>`
    );
  };
  return (
    `<g class="season-tree-glow"><g class="season-tree-tops" filter="url(#${id}-haze)" fill="#ffd0d9">${tops}</g>` +
    `<ellipse class="season-crown-glow" cx="${n(map.x(tx))}" cy="${n(map.y(ty))}" rx="${n(across * rx * 1.45)}" ry="${n(down * ry * 1.45)}" fill="url(#${id}-crown)"/>` +
    land.blossomMore
      .map(([x, y, mx, my]) => `<ellipse class="season-crown-glow" cx="${n(map.x(x))}" cy="${n(map.y(y))}" rx="${n(across * mx * 1.5)}" ry="${n(down * my * 1.5)}" fill="url(#${id}-crown)" fill-opacity=".7"/>`)
      .join("") +
    land.glows
      .map(([x, y, mx, my, strength]) => {
        // stronger than 1 is the light laid twice or more, each layer a share of it
        const layers = Math.ceil(strength);
        const glow = `<ellipse cx="${n(map.x(x))}" cy="${n(map.y(y))}" rx="${n(across * mx * 1.5)}" ry="${n(down * my * 1.5)}" fill="url(#${id}-crown)" fill-opacity="${n((strength / layers) * 100) / 100}"/>`;
        return `<g class="season-soft-glow">${glow.repeat(layers)}</g>`;
      })
      .join("") +
    `<ellipse class="season-ground-pool" cx="${n(px)}" cy="${n(py)}" rx="${n(pool * 1.7)}" ry="${n(pool * 0.42)}" fill="url(#${id}-pool)"/>` +
    `${lamp(-1)}${lamp(1)}</g>`
  );
}

/** The light the lamps throw up into the tree in flower, laid over its
 *  blossom: brightest low in the crown, gone by its top. */
function uplight(id: string, land: Landscape, map: ReturnType<typeof coverMap>): string {
  const [tx, ty, rx, ry] = land.blossomTree;
  const across = map.x(1) - map.x(0);
  const down = map.y(1) - map.y(0);
  return (
    `<ellipse class="season-uplight" cx="${n(map.x(tx))}" cy="${n(map.y(ty))}" rx="${n(across * rx * 1.05)}" ry="${n(down * ry * 1.05)}" ` +
    `fill="url(#${id}-uplight)" filter="url(#${id}-halo)"/>`
  );
}

function spring(id: string, land: Landscape, w: number, h: number): string {
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  // a seed for each part, so changing one never reshuffles another
  const body =
    `<defs>${dewDefs(id)}${lanternDefs(id)}</defs>` +
    treeGlow(id, land, map, w, h, seeded(101)) +
    blossomTree(land, id, map, w, h, seeded(83)) +
    // the other trees in flower, each from its own seed
    land.blossomMore.map((crown, i) => blossomTree(land, id, map, w, h, seeded(107 + i * 6), crown)).join("") +
    uplight(id, land, map) +
    paperLanterns(id, land, map, w, h, seeded(103)) +
    leafDew(id, land, map, w, h, seeded(89)) +
    grassDew(id, land, map, w, h, seeded(97));
  return svg(id, w, h, map.unit, body);
}

/** Autumn's eyes in the trees: a pair of slanted almonds, glowing, with slit
 *  pupils that glance about as the eyes open, blink and close. */
function autumn(id: string, land: Landscape, w: number, h: number): string {
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  let body = "";
  land.eyes.forEach(([fx, fy, radius], i) => {
    const x = map.x(fx);
    const y = map.y(fy);
    const R = radius * map.unit;
    const gap = R * 1.45;
    const timing = `animation-duration:${n(6 + ((i * 1.7) % 5))}s;animation-delay:${n(-i * 2.3)}s`;
    const paint = `fill="${EYE_COLOUR}" stroke="#5a2a08" stroke-width=".7"`;
    body += `<g class="season-eyes" style="${timing}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(R * 3.6)}" fill="#f6b53c" fill-opacity=".5" filter="url(#${id}-halo)"/>`;
    for (const side of [-1, 1]) {
      const ex = x + side * gap;
      body += `<path d="M${n(-R)} 0Q0 ${n(-R * 0.95)} ${n(R)} 0Q0 ${n(R * 0.65)} ${n(-R)} 0Z" ${paint} transform="translate(${n(ex)} ${n(y)}) rotate(${-side * 20})"/>`;
      body += `<g transform="translate(${n(ex)} ${n(y)})"><g class="season-pupil" style="${timing}"><ellipse rx="${n(R * 0.14)}" ry="${n(R * 0.42)}" fill="#1a0f1f"/></g></g>`;
    }
    body += "</g>";
  });
  return svg(id, w, h, map.unit, body + pumpkins(id, land, map));
}

/** How long each lantern's candle takes to go round its flicker, in seconds:
 *  each its own, so the pumpkins never flicker together. */
export const CANDLE_CYCLE: [number, number] = [2.6, 4.4];

/**
 * The owner's pumpkins, standing on the ground of the picture, each a
 * jack-o'-lantern: a candle inside lights its eyes, nose and smile, warms
 * the air round it and throws a pool of light on the ground, all
 * flickering together as a flame does. A soft shadow sits under it.
 */
function pumpkins(id: string, land: Landscape, map: ReturnType<typeof coverMap>): string {
  const random = seeded(61);
  const hundredths = (value: number) => Math.round(value * 100) / 100;
  let body =
    `<defs><radialGradient id="${id}-lantern-halo"><stop offset="0" stop-color="#ffb347" stop-opacity=".62"/>` +
    `<stop offset=".45" stop-color="#ff8c1a" stop-opacity=".3"/><stop offset="1" stop-color="#ff7a10" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-lantern-pool"><stop offset="0" stop-color="#ffc45c" stop-opacity=".55"/>` +
    `<stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient></defs>`;
  // furthest back first, so a nearer one overlaps it
  [...land.pumpkins].sort((a, b) => a[1] - b[1]).forEach(([fx, fy, size, flip]) => {
    const height = map.y(fy) - map.y(fy - size);
    const width = (height * PUMPKIN_ART.width) / PUMPKIN_ART.height;
    const x = map.x(fx);
    const base = map.y(fy);
    const turn = flip ? ` transform="translate(${n(x * 2)} 0) scale(-1 1)"` : "";
    const box = `x="${n(x - width / 2)}" y="${n(base - height)}" width="${n(width)}" height="${n(height)}"${turn}`;
    const cycle = CANDLE_CYCLE[0] + random() * (CANDLE_CYCLE[1] - CANDLE_CYCLE[0]);
    const candle = `animation-duration:${hundredths(cycle)}s;animation-delay:${hundredths(-random() * cycle)}s`;
    body +=
      `<g class="season-pumpkin">` +
      // the light it throws: warm air round it, a pool on the ground before it
      `<g class="season-lantern-light" style="${candle}">` +
      `<ellipse cx="${n(x)}" cy="${n(base - height * 0.42)}" rx="${n(width * 1.05)}" ry="${n(height * 0.95)}" fill="url(#${id}-lantern-halo)"/>` +
      `<ellipse cx="${n(x)}" cy="${n(base + height * 0.02)}" rx="${n(width * 1.15)}" ry="${n(height * 0.24)}" fill="url(#${id}-lantern-pool)"/></g>` +
      `<ellipse cx="${n(x)}" cy="${n(base - height * 0.03)}" rx="${n(width * 0.5)}" ry="${n(height * 0.09)}" fill="#3a2410" fill-opacity=".28"/>` +
      `<image href="${PUMPKIN_ART.src}" ${box}/>` +
      `<image class="season-lantern" href="${PUMPKIN_GLOW_ART.src}" ${box} style="${candle}"/></g>`;
  });
  return body;
}

function summer(land: Landscape, w: number, h: number): string {
  const random = seeded(97);
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  let body = "";
  for (let i = 0; i < 46; i++) {
    const zone = land.zones[Math.floor(random() * land.zones.length)];
    const x = map.x(zone[0] + random() * (zone[1] - zone[0]));
    const y = map.y(zone[2] + random() * (zone[3] - zone[2]));
    body +=
      `<i class="season-firefly" style="left:${n(x)}px;top:${n(y)}px;--b:${n(2.4 + random() * 3)}s;--d:${n(5 + random() * 6)}s;` +
      `--dx:${n((random() - 0.5) * 70 * map.unit)}px;--dy:${n((random() - 0.5) * 50 * map.unit)}px;` +
      `animation-delay:${n(-random() * 5)}s,${n(-random() * 6)}s"></i>`;
  }
  return body;
}

/** The markup for `season`'s Festive pieces over `land`, in a box of w x h. */
export function drawScene(season: Season, land: Landscape, id: string, w: number, h: number): string {
  if (w <= 0 || h <= 0) return "";
  if (season === "winter") return winter(id, land, w, h);
  if (season === "spring") return spring(id, land, w, h);
  if (season === "summer") return summer(land, w, h);
  return autumn(id, land, w, h);
}
