/**
 * What each frame's picture in public/frames was rendered from: a hash of its
 * SVG, and its average colour (the `--wood` that site-pages.css lays under
 * it). `npm run frames` writes it (manifest.json); frames.test.ts draws every
 * frame again and fails when the code has moved on from its picture.
 */
import { createHash } from "node:crypto";

/** From the repo's root. */
export const MANIFEST_PATH = "src/lib/frames/manifest.json";

export type Manifest = Record<string, { hash: string; width: number; height: number; bytes: number; wood: string }>;

export function svgHash(svg: string): string {
  return createHash("sha256").update(svg).digest("hex").slice(0, 16);
}

/** The average colour of a picture's solid pixels, as #rrggbb, from its pixels four bytes (RGBA) to each. */
export function averageColour(rgba: Uint8Array): string {
  const sum = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 255) continue;
    for (let c = 0; c < 3; c++) sum[c] += rgba[i + c];
    count++;
  }
  return `#${sum.map((v) => Math.round(v / Math.max(count, 1)).toString(16).padStart(2, "0")).join("")}`;
}
