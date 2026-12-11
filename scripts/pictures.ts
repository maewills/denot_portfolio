/**
 * Encodes the paintings a browser takes as they are (CSS backgrounds and
 * plain <img>s, which next/image does not resize) from their originals in
 * art/ to WebP in public/. The originals stay the masters: the mask scripts
 * read them (foliage-mask.py, trunk-mask.py, links-scene.py), and a picture
 * is changed by replacing its original and running this again.
 *
 *   npm run pictures              # encode every picture
 *   npm run pictures -- moon      # encode only those whose path holds a word
 *   npm run pictures -- --check   # change nothing; fail if a picture is missing or no longer its original
 *
 * Quality 90 with sharp YUV keeps the coloured pencil's oranges as drawn (no
 * muddying at the edges of saturated colour) and the alpha exact. Each
 * picture keeps its original's shape, so nothing on the page moves; a
 * picture drawn small is shrunk (`scale`) to what a 3x screen needs.
 * docs/performance.md has the whole story.
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

import { fail } from "./run";

const ROOT = path.resolve(__dirname, "..");

export type Picture = {
  /** The original, from the repo's root (art/…). */
  from: string;
  /** What the site serves, from the repo's root (public/…). */
  to: string;
  /** Lossless, for a picture shown at its own size, where every pixel shows. */
  lossless?: boolean;
  /** Shrink to this part of the original, for a picture drawn small. */
  scale?: number;
};

const LEAVES = Array.from({ length: 14 }, (_, i) => `leaf-${i + 1}`);

export const PICTURES: readonly Picture[] = [
  // the hero's landscape and "How we work"'s river: drawn the width of the screen
  { from: "art/scenes/hero-landscape.png", to: "public/scenes/hero-landscape.webp" },
  { from: "art/scenes/autumn-river-flipped.png", to: "public/scenes/autumn-river-flipped.webp" },
  // the night's moon: 160px across, on its canvas (MoonMinimal.tsx, seasons.css)
  { from: "art/scenes/moon.png", to: "public/scenes/moon.webp", scale: 1 / 2 },
  // autumn's piles: up to nine tenths of a phone's width (Footer.tsx)
  { from: "art/seasons/autumn/pile-main.png", to: "public/seasons/autumn/pile-main.webp" },
  { from: "art/seasons/autumn/pile-alt.png", to: "public/seasons/autumn/pile-alt.webp" },
  // the falling and fallen leaves: 82px at most, on their canvas (FallingLeaves.tsx)
  ...LEAVES.map((leaf) => ({ from: `art/seasons/autumn/${leaf}.png`, to: `public/seasons/autumn/${leaf}.webp`, scale: 1 / 4 })),
  // the slider's sign: shown at its own size on a 2x screen (BeforeAfterSlider.tsx)
  { from: "art/slider/sign.png", to: "public/slider/sign.webp", lossless: true },
];

/** The size a picture is encoded at: its original's, times its scale, rounded. */
export function encodedSize(original: { width: number; height: number }, picture: Picture): { width: number; height: number } {
  const scale = picture.scale ?? 1;
  return { width: Math.round(original.width * scale), height: Math.round(original.height * scale) };
}

/** The WebP of a picture's original, as `npm run pictures` writes it. */
export async function encode(picture: Picture, root = ROOT): Promise<Buffer> {
  const original = sharp(path.join(root, picture.from));
  const { width = 0, height = 0 } = await original.metadata();
  const size = encodedSize({ width, height }, picture);
  const resized = size.width === width && size.height === height ? original : original.resize({ ...size, fit: "fill", kernel: "lanczos3" });
  return resized
    .webp(picture.lossless ? { lossless: true, effort: 6 } : { quality: 90, alphaQuality: 100, smartSubsample: true, effort: 6 })
    .toBuffer();
}

/** A picture shrunk to a few pixels, premultiplied, as 0 to 1: enough to tell one painting from another, or a stale one. */
async function thumbnail(file: string): Promise<number[]> {
  const { data } = await sharp(file).ensureAlpha().resize(24, 24, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  const out: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    out.push((data[i] / 255) * a, (data[i + 1] / 255) * a, (data[i + 2] / 255) * a, a);
  }
  return out;
}

/** How far a served picture is from its original, on average, 0 (the same) to 1. */
export async function distance(picture: Picture, root = ROOT): Promise<number> {
  const [a, b] = await Promise.all([thumbnail(path.join(root, picture.from)), thumbnail(path.join(root, picture.to))]);
  return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
}

/** What is wrong with a served picture, or undefined when it is its original, encoded. */
export async function problem(picture: Picture, root = ROOT): Promise<string | undefined> {
  if (!existsSync(path.join(root, picture.from))) return `${picture.from} is missing: put the original back, or take the picture out of PICTURES`;
  if (!existsSync(path.join(root, picture.to))) return `${picture.to} is missing: run npm run pictures`;
  const [original, served] = await Promise.all([sharp(path.join(root, picture.from)).metadata(), sharp(path.join(root, picture.to)).metadata()]);
  const want = encodedSize({ width: original.width ?? 0, height: original.height ?? 0 }, picture);
  if (served.format !== "webp") return `${picture.to} is ${served.format}, not WebP: run npm run pictures`;
  if (served.width !== want.width || served.height !== want.height) {
    return `${picture.to} is ${served.width} x ${served.height}, not ${want.width} x ${want.height}: run npm run pictures`;
  }
  // a fresh encode differs from its original by well under 1%
  if ((await distance(picture, root)) > 0.01) return `${picture.to} is no longer ${picture.from}: run npm run pictures`;
  return undefined;
}

export async function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const words = args.filter((arg) => !arg.startsWith("--"));
  const chosen = words.length ? PICTURES.filter((p) => words.some((word) => p.to.includes(word))) : PICTURES;
  if (!chosen.length) fail(`No picture's path holds ${words.join(" or ")}. The pictures: ${PICTURES.map((p) => p.to).join(", ")}.`);

  if (check) {
    const problems = (await Promise.all(chosen.map((p) => problem(p)))).filter(Boolean);
    if (problems.length) fail(problems.join("\n"));
    console.log(`${chosen.length} pictures are their originals, encoded.`);
    return;
  }
  for (const picture of chosen) {
    const webp = await encode(picture);
    mkdirSync(path.dirname(path.join(ROOT, picture.to)), { recursive: true });
    writeFileSync(path.join(ROOT, picture.to), webp);
    const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
    console.log(`${picture.to}: ${kb(webp.length)} (the original, ${kb(statSync(path.join(ROOT, picture.from)).size)})`);
  }
}
