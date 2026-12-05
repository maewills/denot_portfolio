/**
 * The falling pieces of winter and spring, painted once onto small canvases
 * and stamped each frame (src/components/season/SeasonalParticles.tsx).
 * Browser only.
 */

import { sceneRandom } from "./cover";

/** A small snowball: a slightly lumpy round, nearly flat white, a faint outline, no shadow. */
export function makeSnowball(seed: number, blur: number): HTMLCanvasElement {
  const r = sceneRandom(seed);
  const R = 30;
  const pad = 14;
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d")!;
  const count = 11;
  const pts: [number, number][] = [];
  canvas.width = canvas.height = (R + pad) * 2;
  g.translate(R + pad, R + pad);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 6.2832;
    const rr = R * (0.86 + r() * 0.16);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  const path = () => {
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % count];
      if (!i) g.moveTo((pts[count - 1][0] + p[0]) / 2, (pts[count - 1][1] + p[1]) / 2);
      g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    g.closePath();
  };
  if (blur) g.filter = `blur(${blur}px)`;
  const fill = g.createRadialGradient(-R * 0.35, -R * 0.42, R * 0.08, 0, 0, R * 1.05);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(0.5, "#f6f6f3");
  fill.addColorStop(0.85, "#eef2f0");
  fill.addColorStop(1, "#dde4e2");
  g.fillStyle = fill;
  path();
  g.fill();
  g.save();
  path();
  g.clip();
  for (let i = 0; i < 46; i++) {
    const sx = (r() - 0.5) * 2 * R;
    const sy = (r() - 0.5) * 2 * R;
    g.fillStyle = sx + sy < 0 ? "rgba(255,255,255,.9)" : "rgba(120,140,142,.12)";
    g.beginPath();
    g.arc(sx, sy, 0.6 + r() * 2.2, 0, 6.3);
    g.fill();
  }
  g.strokeStyle = "rgba(150,168,168,.25)";
  g.lineWidth = 1.2;
  g.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc((r() - 0.2) * R * 0.8, (r() - 0.2) * R * 0.8, 5 + r() * 7, 0.3 + r(), 2.2 + r());
    g.stroke();
  }
  g.restore();
  g.strokeStyle = "rgba(66,55,50,.22)";
  g.lineWidth = 1.4;
  path();
  g.stroke();
  return canvas;
}

/** One watercolour petal: near-white at the heart, washed to pink at the tip. */
function petal(g: CanvasRenderingContext2D, r: () => number, length: number, width: number, deep: string) {
  const wash = g.createLinearGradient(0, 0, 0, -length);
  wash.addColorStop(0, "rgba(255,244,246,.9)");
  wash.addColorStop(0.45, "rgba(252,214,224,.82)");
  wash.addColorStop(1, deep);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(width * (1 + r() * 0.2), -length * 0.28, width * 0.95, -length * 0.98, r() * 4 - 2, -length);
  g.bezierCurveTo(-width * 0.95, -length * 0.98, -width * (1 + r() * 0.2), -length * 0.28, 0, 0);
  g.closePath();
  g.fillStyle = wash;
  g.fill();
  const bloom = g.createRadialGradient(width * 0.2, -length * 0.6, 1, width * 0.2, -length * 0.6, length * 0.5);
  bloom.addColorStop(0, "rgba(255,255,255,.5)");
  bloom.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = bloom;
  g.fill();
  g.strokeStyle = "rgba(226,120,150,.38)";
  g.lineWidth = 1.2;
  g.stroke();
  g.strokeStyle = "rgba(236,150,172,.3)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(0, -length * 0.15);
  g.quadraticCurveTo(r() * 4 - 2, -length * 0.5, 0, -length * 0.85);
  g.stroke();
}

/** A whole cherry blossom (five petals, stamens, calyx and stem), or one loose petal. */
export function makeBlossom(seed: number, single: boolean): HTMLCanvasElement {
  const r = sceneRandom(seed);
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d")!;
  canvas.width = canvas.height = 128;
  g.translate(64, 64);
  if (single) {
    g.rotate(r() * 6.28);
    g.translate(0, 22);
    petal(g, r, 44, 20, "rgba(242,140,168,.85)");
    return canvas;
  }
  g.rotate(r() * 6.28);
  g.scale(1, 0.72 + r() * 0.28);
  g.strokeStyle = "rgba(150,96,104,.75)";
  g.lineWidth = 1.6;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(10, 22, 6 + r() * 10, 44);
  g.stroke();
  g.fillStyle = "rgba(170,96,110,.7)";
  g.beginPath();
  g.ellipse(3, 9, 5, 9, 0.3, 0, 6.3);
  g.fill();
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate(i * 1.2566 + (r() - 0.5) * 0.3);
    g.globalAlpha = 0.86;
    petal(g, r, 38 + r() * 12, 15 + r() * 5, r() > 0.5 ? "rgba(244,142,170,.85)" : "rgba(248,170,190,.8)");
    g.restore();
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28;
    const len = 8 + r() * 9;
    g.strokeStyle = "rgba(214,90,120,.55)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    g.stroke();
    g.fillStyle = r() > 0.4 ? "#e9b840" : "#e0607f";
    g.beginPath();
    g.arc(Math.cos(a) * len, Math.sin(a) * len, 1.5, 0, 6.3);
    g.fill();
  }
  g.fillStyle = "rgba(226,70,110,.8)";
  g.beginPath();
  g.arc(0, 0, 2.6, 0, 6.3);
  g.fill();
  return canvas;
}

/**
 * The owner's artwork for what falls, replacing the drawn stand-in for that
 * season: `large` for the main pieces (a blossom, a snowball), `small` for
 * the others (a petal, a snowflake). Cut from the sheets in
 * art/seasons/<season>/ by scripts/falling-sprites.py; see docs/seasons.md.
 */
export const FALLING_ART: Partial<Record<"winter" | "spring" | "summer", { large: string[]; small: string[] }>> = {
  spring: {
    large: [1, 2, 3].map((n) => `/seasons/spring/blossom-${n}.webp`),
    small: [1, 2, 3, 4, 5, 6, 7].map((n) => `/seasons/spring/petal-${n}.webp`),
  },
  winter: {
    large: [1, 2, 3, 4].map((n) => `/seasons/winter/snowball-${n}.webp`),
    small: [1, 2, 3, 4].map((n) => `/seasons/winter/snowflake-${n}.webp`),
  },
  // one picture: every seed that rises is the same seed
  summer: {
    large: ["/seasons/summer/seed-1.webp"],
    small: ["/seasons/summer/seed-1.webp"],
  },
};
