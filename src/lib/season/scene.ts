/**
 * Draws a season's Festive pieces for one landscape, as markup sized to the
 * box the illustration fills. Pure and seeded: the same box always gives the
 * same scene, so a resize re-lays it out without the pieces jumping around.
 *
 *   autumn  small glowing eyes that open, glance about and close; pumpkins on the ground
 *   winter  loose Christmas lights, no strings
 *   spring  one tree in heavy blossom; sunbeams, and glints where the light catches
 *   summer  fireflies
 */

import { coverMap, seeded } from "./cover";
import { BLOSSOM_ART, MASK_COLS, MASK_ROWS, PUMPKIN_ART, type Landscape } from "./scenery";
import type { Season } from "./season";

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
  const blur = (name: string, size: number) =>
    `<filter id="${id}-${name}" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${n(size * unit)}"/></filter>`;
  return `<svg viewBox="0 0 ${n(boxW)} ${n(boxH)}" width="100%" height="100%" aria-hidden="true"><defs>${blur("halo", 6)}${blur("haze", 15)}</defs>${body}</svg>`;
}

const LIGHTS = ["#ff5a4d", "#ffc14a", "#fff2c4", "#58c7b5", "#ff8a3c", "#7fb2ff"];
const EYES = ["#ffd45e", "#ffb347", "#ffe27a", "#ff9d3c", "#ffc94f"];

function winter(id: string, land: Landscape, w: number, h: number): string {
  const random = seeded(71);
  const { unit } = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  const body = spreadOnFoliage(land, w, h, 0.3, 20 * unit, random)
    .map(([x, y]) => {
      const colour = LIGHTS[Math.floor(random() * LIGHTS.length)];
      return (
        `<g class="season-twinkle" style="animation-delay:${n(-random() * 3.2)}s">` +
        `<circle cx="${n(x)}" cy="${n(y)}" r="${n(11 * unit)}" fill="${colour}" fill-opacity=".5" filter="url(#${id}-halo)"/>` +
        `<circle cx="${n(x)}" cy="${n(y)}" r="${n(2.6 * unit)}" fill="${colour}"/>` +
        `<circle cx="${n(x - 0.8 * unit)}" cy="${n(y - 0.8 * unit)}" r="${n(0.9 * unit)}" fill="#fff" fill-opacity=".9"/></g>`
      );
    })
    .join("");
  return svg(id, w, h, unit, body);
}

/** A four-point star of light, `r` from its middle to each point. */
function star(r: number): string {
  const k = n(r * 0.14);
  const R = n(r);
  return `M0 ${-R}Q${k} ${-k} ${R} 0Q${k} ${k} 0 ${R}Q${-k} ${k} ${-R} 0Q${-k} ${-k} 0 ${-R}Z`;
}

/** One glint: a gold star with a white heart that flares and turns, in a
 *  warm glow (white alone is lost on the pale picture). */
function glint(id: string, x: number, y: number, r: number, random: () => number): string {
  const timing = `animation-duration:${n(2.8 + random() * 2.8)}s;animation-delay:${n(-random() * 5.6)}s`;
  return (
    `<g transform="translate(${n(x)} ${n(y)})"><g class="season-glint" style="${timing}">` +
    `<circle r="${n(r * 1.9)}" fill="url(#${id}-glow)"/><path d="${star(r)}" fill="#f2bf45"/>` +
    `<path d="${star(r * 0.62)}" fill="#fffdf4"/><circle r="${n(Math.max(0.8, r * 0.16))}" fill="#fff"/></g></g>`
  );
}

/** Where along the span each beam lands, its width (a share of the span) and how strong it is. */
const BEAMS: [number, number, number][] = [[0.04, 0.11, 0.7], [0.3, 0.07, 0.95], [0.58, 0.14, 0.8], [0.88, 0.06, 0.6]];

/** Sunbeams fanning down from the sky, each three wedges deep so its edges are soft. */
function sunbeams(id: string, land: Landscape, map: ReturnType<typeof coverMap>): string {
  const ox = map.x(land.sun.from[0]);
  const oy = map.y(land.sun.from[1]);
  const [x0, x1, to] = land.sun.to;
  const ey = map.y(to);
  const span = map.x(x1) - map.x(x0);
  let defs = "";
  let body = "";
  BEAMS.forEach(([at, width, strength], i) => {
    const cx = map.x(x0) + at * span;
    defs +=
      `<linearGradient id="${id}-beam-${i}" gradientUnits="userSpaceOnUse" x1="${n(ox)}" y1="${n(oy)}" x2="${n(cx)}" y2="${n(ey)}">` +
      `<stop offset="0" stop-color="#ffefb8" stop-opacity="${n(strength)}"/>` +
      `<stop offset=".55" stop-color="#ffe7a0" stop-opacity="${n(strength * 0.45)}"/>` +
      `<stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></linearGradient>`;
    let wedges = "";
    for (const share of [1, 0.66, 0.33]) {
      const half = (width * span * share) / 2;
      const top = Math.max(1, half * 0.06);
      wedges += `<path d="M${n(ox - top)} ${n(oy)}L${n(ox + top)} ${n(oy)}L${n(cx + half)} ${n(ey)}L${n(cx - half)} ${n(ey)}Z"/>`;
    }
    body += `<g class="season-beam" fill="url(#${id}-beam-${i})" fill-opacity=".3" style="animation-delay:${n(-i * 2.7)}s">${wedges}</g>`;
  });
  return `<defs>${defs}</defs><g class="season-sunbeams">${body}</g>`;
}

/** The one tree in flower: a pink haze over its crown, the owner's blossom
 *  thick on it (the soft, out-of-focus one at the back), thinning and
 *  smaller towards the edge so the crown is round and soft, and a few glints
 *  where the sun catches the petals. */
function blossomTree(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  // A mask cell's width on screen: the blossom is sized to the picture, so
  // the crown is as full on a phone as on a wide screen.
  const cell = (land.width / MASK_COLS) * map.scale;
  let haze = "";
  for (const i of foliageCells(land, map, w, h, land.blossomTree)) {
    const x = map.x(((i % MASK_COLS) + 0.5) / MASK_COLS);
    const y = map.y((Math.floor(i / MASK_COLS) + 0.5) / MASK_ROWS);
    haze += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(cell * 0.9)}"/>`;
  }
  const points = spreadOnFoliage(land, w, h, 1.9, cell * 0.5, random, land.blossomTree);
  const soft = BLOSSOM_ART.filter((art) => art.soft);
  const sharp = BLOSSOM_ART.filter((art) => !art.soft);
  let back = "";
  let front = "";
  const sparkle: Point[] = [];
  const across = map.x(1) - map.x(0);
  const down = map.y(1) - map.y(0);
  points.forEach(([x, y], k) => {
    // the outer part of the crown: fewer flowers, and smaller
    const edge = Math.max(0, ellipseDistance(land.blossomTree, (x - map.x(0)) / across, (y - map.y(0)) / down) - 0.7);
    const thin = random() < edge * 2.2;
    const behind = k % 4 === 0;
    const art = behind ? soft[Math.floor(random() * soft.length)] : sharp[Math.floor(random() * sharp.length)];
    const size = cell * (behind ? 1.4 + random() * 0.5 : 0.95 + random() * 0.65) * (1 - edge * 0.9);
    const scale = size / Math.max(art.width, art.height);
    const bw = art.width * scale;
    const bh = art.height * scale;
    const turn = n((random() - 0.5) * 110);
    const flip = random() < 0.5 ? ` scale(-1 1)` : "";
    const piece =
      `<image href="${art.src}" x="${n(-bw / 2)}" y="${n(-bh / 2)}" width="${n(bw)}" height="${n(bh)}" ` +
      `transform="translate(${n(x)} ${n(y)}) rotate(${turn})${flip}" opacity="${n(behind ? 0.72 : 0.9 + random() * 0.1)}"/>`;
    if (thin) return;
    if (behind) back += piece;
    else {
      front += piece;
      if (k % 9 === 1) sparkle.push([x, y]);
    }
  });
  const glints = sparkle.map(([x, y]) => glint(id, x + cell * 0.2, y - cell * 0.2, cell * (0.4 + random() * 0.2), random)).join("");
  return (
    `<g class="season-blossom-tree"><g filter="url(#${id}-haze)" fill="#f7c3d0" fill-opacity=".6">${haze}</g>` +
    `${back}${front}${glints}</g>`
  );
}

/** Glints where the light catches: water, a sunlit path. */
function groundGlints(id: string, land: Landscape, map: ReturnType<typeof coverMap>, w: number, h: number, random: () => number): string {
  const cell = (land.width / MASK_COLS) * map.scale;
  let body = "";
  for (const [x0, x1, y0, y1, count] of land.glints) {
    for (let k = 0; k < count; k++) {
      const x = map.x(x0 + random() * (x1 - x0));
      const y = map.y(y0 + random() * (y1 - y0));
      const r = cell * (0.32 + random() * 0.24);
      if (x > -r && x < w + r && y > -r && y < h + r) body += glint(id, x, y, r, random);
    }
  }
  return body;
}

function spring(id: string, land: Landscape, w: number, h: number): string {
  const random = seeded(83);
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  const glow =
    `<defs><radialGradient id="${id}-glow"><stop offset="0" stop-color="#fff3c2" stop-opacity=".95"/>` +
    `<stop offset=".4" stop-color="#ffd977" stop-opacity=".45"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient></defs>`;
  return svg(
    id,
    w,
    h,
    map.unit,
    glow + sunbeams(id, land, map) + blossomTree(id, land, map, w, h, random) + groundGlints(id, land, map, w, h, random),
  );
}

/** Five glaring shapes: 0 slanted almonds with slit pupils, 1 thin angry slits,
 *  2 round stares with pinprick pupils, 3 heavy-lidded half moons, 4 sharp triangles. */
function autumn(id: string, land: Landscape, w: number, h: number): string {
  const map = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  let body = "";
  land.eyes.forEach(([fx, fy, radius, shape], i) => {
    const x = map.x(fx);
    const y = map.y(fy);
    const R = radius * map.unit;
    const gap = R * (shape === 2 ? 1.3 : 1.45);
    const timing = `animation-duration:${n(6 + ((i * 1.7) % 5))}s;animation-delay:${n(-i * 2.3)}s`;
    const colour = EYES[shape];
    const paint = `fill="${colour}" stroke="#5a2a08" stroke-width=".7"`;
    body += `<g class="season-eyes" style="${timing}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(R * 3.6)}" fill="#f6b53c" fill-opacity=".5" filter="url(#${id}-halo)"/>`;
    for (const side of [-1, 1]) {
      const ex = x + side * gap;
      const place = `transform="translate(${n(ex)} ${n(y)}) rotate(${-side * (shape === 1 ? 26 : 20)})"`;
      let pupil = "";
      if (shape === 0) {
        body += `<path d="M${n(-R)} 0Q0 ${n(-R * 0.95)} ${n(R)} 0Q0 ${n(R * 0.65)} ${n(-R)} 0Z" ${paint} ${place}/>`;
        pupil = `<ellipse rx="${n(R * 0.14)}" ry="${n(R * 0.42)}"`;
      } else if (shape === 1) {
        body += `<path d="M${n(-R * 1.15)} 0Q0 ${n(-R * 0.5)} ${n(R * 1.15)} ${n(-R * 0.1)}Q0 ${n(R * 0.28)} ${n(-R * 1.15)} 0Z" ${paint} ${place}/>`;
      } else if (shape === 2) {
        body += `<circle r="${n(R)}" cx="${n(ex)}" cy="${n(y)}" ${paint}/>`;
        pupil = `<circle r="${n(R * 0.2)}"`;
      } else if (shape === 3) {
        body += `<path d="M${n(-R)} ${n(-R * 0.15)}H${n(R)}A${n(R)} ${n(R * 0.85)} 0 0 1 ${n(-R)} ${n(-R * 0.15)}Z" ${paint} ${place}/>`;
        pupil = `<circle r="${n(R * 0.3)}" transform="translate(0 ${n(R * 0.22)})"`;
      } else {
        body += `<path d="M${n(-R * 1.1)} ${n(-R * 0.45)}L${n(R * 1.05)} ${n(R * 0.1)}L${n(-R * 0.5)} ${n(R * 0.6)}Z" ${paint} transform="translate(${n(ex)} ${n(y)}) scale(${-side} 1)"/>`;
        pupil = `<ellipse rx="${n(R * 0.13)}" ry="${n(R * 0.3)}"`;
      }
      if (pupil) body += `<g transform="translate(${n(ex)} ${n(y)})"><g class="season-pupil" style="${timing}">${pupil} fill="#1a0f1f"/></g></g>`;
    }
    body += "</g>";
  });
  return svg(id, w, h, map.unit, body + pumpkins(land, map));
}

/** The owner's pumpkin, standing on the ground of the picture with a soft shadow under it. */
function pumpkins(land: Landscape, map: ReturnType<typeof coverMap>): string {
  let body = "";
  // furthest back first, so a nearer one overlaps it
  [...land.pumpkins].sort((a, b) => a[1] - b[1]).forEach(([fx, fy, size, flip]) => {
    const height = map.y(fy) - map.y(fy - size);
    const width = (height * PUMPKIN_ART.width) / PUMPKIN_ART.height;
    const x = map.x(fx);
    const base = map.y(fy);
    const turn = flip ? ` transform="translate(${n(x * 2)} 0) scale(-1 1)"` : "";
    body += `<g class="season-pumpkin"><ellipse cx="${n(x)}" cy="${n(base - height * 0.03)}" rx="${n(width * 0.5)}" ry="${n(height * 0.09)}" fill="#3a2410" fill-opacity=".28"/>`;
    body += `<image href="${PUMPKIN_ART.src}" x="${n(x - width / 2)}" y="${n(base - height)}" width="${n(width)}" height="${n(height)}"${turn}/></g>`;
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
