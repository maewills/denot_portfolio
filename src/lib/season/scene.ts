/**
 * Draws a season's Festive pieces for one landscape, as markup sized to the
 * box the illustration fills. Pure and seeded: the same box always gives the
 * same scene, so a resize re-lays it out without the pieces jumping around.
 *
 *   autumn  small glowing eyes that open, glance about and close; pumpkins on the ground
 *   winter  loose Christmas lights, no strings
 *   spring  blossom
 *   summer  fireflies
 */

import { coverMap, seeded } from "./cover";
import { MASK_COLS, MASK_ROWS, PUMPKIN_ART, type Landscape } from "./scenery";
import type { Season } from "./season";

type Point = [number, number];

const n = (value: number) => Math.round(value * 10) / 10;

/** Points spread over the foliage mask, no two closer than `minDistance`. */
export function spreadOnFoliage(
  land: Landscape,
  boxW: number,
  boxH: number,
  density: number,
  minDistance: number,
  random: () => number,
): Point[] {
  const map = coverMap(boxW, boxH, land.width, land.height, land.focusX, land.focusY);
  // Only cells that are on screen: a phone crops the sides, a desktop the top.
  const cells: number[] = [];
  for (let i = 0; i < land.mask.length; i++) {
    if (land.mask.charAt(i) !== "1") continue;
    const x = map.x(((i % MASK_COLS) + 0.5) / MASK_COLS);
    const y = map.y((Math.floor(i / MASK_COLS) + 0.5) / MASK_ROWS);
    if (x > 0 && x < boxW && y > 6 && y < boxH) cells.push(i);
  }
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
const PETALS = ["#f7c6c0", "#fff3ea", "#ee9f95", "#fbe0dc"];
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

function spring(id: string, land: Landscape, w: number, h: number): string {
  const random = seeded(83);
  const { unit } = coverMap(w, h, land.width, land.height, land.focusX, land.focusY);
  let body = "";
  for (const [cx, cy] of spreadOnFoliage(land, w, h, 0.13, 46 * unit, random)) {
    body += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(30 * unit)}" fill="#fff8ee" fill-opacity=".5" filter="url(#${id}-haze)"/>`;
    const flowers = 3 + Math.floor(random() * 4);
    for (let k = 0; k < flowers; k++) {
      const fx = cx + (random() - 0.5) * 64 * unit;
      const fy = cy + (random() - 0.5) * 50 * unit;
      const size = (2.2 + random() * 2.4) * unit;
      const colour = PETALS[Math.floor(random() * PETALS.length)];
      for (let q = 0; q < 5; q++) {
        const angle = q * 1.2566 + random();
        body += `<circle cx="${n(fx + Math.cos(angle) * size)}" cy="${n(fy + Math.sin(angle) * size)}" r="${n(size * 0.8)}" fill="${colour}" stroke="#a8645c" stroke-opacity=".35" stroke-width=".5"/>`;
      }
      body += `<circle cx="${n(fx)}" cy="${n(fy)}" r="${n(size * 0.45)}" fill="#e2a93b"/>`;
    }
  }
  return svg(id, w, h, unit, body);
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
