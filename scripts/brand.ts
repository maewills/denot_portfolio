/**
 * Draws the bookplate stamp into the logo files (public/brand) and the
 * site's icons (src/app/icon.svg, favicon.ico, apple-icon.png), from the
 * stamp on the site, and the repo's card (public/brand/denot-social-preview.jpg)
 * from the home page's first screen, and notes what each picture was drawn
 * from in src/lib/brand/manifest.json, so a test can tell when one is stale.
 *
 *   npm run brand              # write every file
 *   npm run brand -- --check   # change nothing; fail if a file is missing or stale
 *
 * Pictures are drawn by Chromium, the browser the site's stamp is drawn in
 * (the one the end-to-end tests use: `npx playwright install chromium`), so
 * the logo's ink is the site's ink. The stamp's words are outlines from
 * scripts/brand-lettering.py; run that first when they change. docs/brand.md
 * has the whole story.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

import { BRAND_FILES, type BrandFile } from "@/lib/brand/files";
import { icoFrom } from "@/lib/brand/ico";
import { MANIFEST_PATH, drawnFrom, type Manifest } from "@/lib/brand/manifest";

import { fail, readJsonIfPresent } from "./run";

const ROOT = path.resolve(__dirname, "..");

/** Small pictures are drawn four times over and shrunk, for edges that hold at 16 pixels. */
const OVERSAMPLE_BELOW = 256;
const OVERSAMPLE = 4;

/** A file's drawing as a PNG, `size` pixels across (and `height` high: square unless said), on a transparent ground. */
async function picture(page: Page, file: BrandFile, size: number, height = size): Promise<Buffer> {
  const over = size < OVERSAMPLE_BELOW ? OVERSAMPLE : 1;
  await page.setViewportSize({ width: size * over, height: height * over });
  // setContent waits for the page's load, so the card's landscape is in before the shot.
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${file.svg(size * over)}`);
  const shot = sharp(await page.screenshot({ omitBackground: true, type: "png" }));
  return (over === 1 ? shot : shot.resize(size, height, { kernel: "lanczos3" })).png({ compressionLevel: 9 }).toBuffer();
}

async function contents(page: Page, file: BrandFile): Promise<Buffer> {
  switch (file.kind) {
    case "svg":
      return Buffer.from(file.svg() + "\n");
    case "png":
      return picture(page, file, file.size);
    case "ico": {
      const images = [];
      for (const size of file.sizes) images.push({ size, png: await picture(page, file, size) });
      return icoFrom(images);
    }
    case "jpg":
      // mozjpeg, with colour at full detail (no 4:2:0 subsampling) so the type keeps its edges.
      return sharp(await picture(page, file, file.width, file.height))
        .flatten()
        .jpeg({ quality: file.quality, chromaSubsampling: "4:4:4", mozjpeg: true })
        .toBuffer();
  }
}

export async function main() {
  const check = process.argv.includes("--check");
  const manifestFile = path.join(ROOT, MANIFEST_PATH);
  const manifest: Manifest = readJsonIfPresent<Manifest>(manifestFile, {});
  const stale: string[] = [];
  const browser = check ? undefined : await chromium.launch();
  const page = await browser?.newPage();
  for (const file of BRAND_FILES) {
    const out = path.join(ROOT, file.path);
    const from = drawnFrom(file);
    if (check) {
      const current = file.kind === "svg" ? existsSync(out) && readFileSync(out, "utf8") === file.svg() + "\n" : existsSync(out) && manifest[file.path] === from;
      if (!current) stale.push(file.path);
      continue;
    }
    const started = Date.now();
    const data = await contents(page!, file);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, data);
    if (file.kind !== "svg") manifest[file.path] = from;
    console.log(`${file.path.padEnd(42)} ${(data.length / 1024).toFixed(1).padStart(7)} KB  in ${Date.now() - started} ms`);
  }
  await browser?.close();
  if (check) {
    if (stale.length) {
      fail(`Stale or missing:\n  ${stale.join("\n  ")}\nRun npm run brand.`);
    }
    console.log("Every brand file is up to date.");
    return;
  }
  const kept = Object.fromEntries(BRAND_FILES.filter((f) => f.kind !== "svg").map((f) => [f.path, manifest[f.path]]));
  writeFileSync(manifestFile, JSON.stringify(kept, null, 2) + "\n");
}
