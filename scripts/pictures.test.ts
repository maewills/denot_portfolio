// @vitest-environment node
/**
 * The paintings served as they are (scripts/pictures.ts): each is in public/
 * as WebP, its original's shape, and its original still (so a replaced
 * original with a stale picture fails here); none goes back to PNG in the
 * folders the browser takes as they are.
 */
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { distance, encodedSize, PICTURES, problem } from "./pictures";

const ROOT = path.resolve(__dirname, "..");

describe("the paintings served as they are", () => {
  it("are each their original, encoded to WebP at its shape", async () => {
    const problems = await Promise.all(PICTURES.map((p) => problem(p)));
    expect(problems.filter(Boolean)).toEqual([]);
  }, 30_000);

  it("keep their original's shape, so nothing on the page moves", async () => {
    for (const picture of PICTURES) {
      const [original, served] = await Promise.all([sharp(path.join(ROOT, picture.from)).metadata(), sharp(path.join(ROOT, picture.to)).metadata()]);
      const ratio = (original.width! / original.height!) / (served.width! / served.height!);
      expect(Math.abs(ratio - 1), picture.to).toBeLessThan(0.002);
    }
  });

  it("keep every outline to the pixel: the piles' mounds, the leaves' points, the sign's edge", async () => {
    // Alpha is encoded losslessly, so a piece at full size has exactly its
    // original's outline, and a piece drawn small its original's outline
    // shrunk; no encoding may flatten a pile or round a leaf.
    const alpha = async (file: string, size?: { width: number; height: number }) => {
      const image = sharp(path.join(ROOT, file)).ensureAlpha();
      if (size) image.resize(size.width, size.height, { fit: "fill", kernel: "lanczos3" });
      return image.extractChannel(3).raw().toBuffer();
    };
    for (const picture of PICTURES) {
      const served = await sharp(path.join(ROOT, picture.to)).metadata();
      const [original, encoded] = await Promise.all([
        alpha(picture.from, picture.scale ? { width: served.width!, height: served.height! } : undefined),
        alpha(picture.to),
      ]);
      expect(encoded.length, picture.to).toBe(original.length);
      let differing = 0;
      for (let i = 0; i < original.length; i++) if (original[i] !== encoded[i]) differing++;
      expect(differing, `${picture.to}: ${differing} pixels of its outline differ from ${picture.from}`).toBe(0);
    }
  }, 30_000);

  it("weigh under a seventh of their originals, the hero under 640 KB", () => {
    const sum = (key: "from" | "to") => PICTURES.reduce((total, p) => total + statSync(path.join(ROOT, p[key])).size, 0);
    expect(sum("to") / sum("from")).toBeLessThan(0.15);
    expect(statSync(path.join(ROOT, "public/scenes/hero-landscape.webp")).size).toBeLessThan(640 * 1024);
  });

  it("leave no PNG or JPEG in the folders the page takes as they are", () => {
    for (const dir of ["public/scenes", "public/seasons", "public/slider"]) {
      const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
      expect(walk(path.join(ROOT, dir)).filter((f) => /\.(png|jpe?g)$/i.test(f)).map((f) => path.relative(ROOT, f)), dir).toEqual([]);
    }
  });

  it("size a picture drawn small to its scale, rounded", () => {
    expect(encodedSize({ width: 1024, height: 1403 }, { from: "", to: "", scale: 1 / 4 })).toEqual({ width: 256, height: 351 });
    expect(encodedSize({ width: 1248, height: 832 }, { from: "", to: "", scale: 1 / 2 })).toEqual({ width: 624, height: 416 });
    expect(encodedSize({ width: 300, height: 200 }, { from: "", to: "" })).toEqual({ width: 300, height: 200 });
  });

  it("tell a stale picture, the wrong shape or a missing one from a fresh one", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "pictures-"));
    mkdirSync(path.join(root, "art"));
    mkdirSync(path.join(root, "public"));
    const hero = PICTURES.find((p) => p.to.endsWith("hero-landscape.webp"))!;
    const river = PICTURES.find((p) => p.to.endsWith("autumn-river-flipped.webp"))!;
    const picture = { from: "art/a.png", to: "public/a.webp" };
    copyFileSync(path.join(ROOT, hero.from), path.join(root, picture.from));

    expect(await problem(picture, root)).toMatch(/public\/a\.webp is missing: run npm run pictures/);
    copyFileSync(path.join(ROOT, hero.to), path.join(root, picture.to));
    expect(await problem(picture, root)).toBeUndefined();
    expect(await distance(picture, root)).toBeLessThan(0.005);

    // the original replaced, the picture not encoded again
    copyFileSync(path.join(ROOT, river.from), path.join(root, picture.from));
    expect(await distance(picture, root)).toBeGreaterThan(0.03);
    expect(await problem(picture, root)).toMatch(/public\/a\.webp is no longer art\/a\.png/);

    expect(await problem({ ...picture, scale: 1 / 2 }, root)).toMatch(/is 1536 x 1024, not 768 x 512/);
    copyFileSync(path.join(ROOT, river.from), path.join(root, "public/b.webp"));
    expect(await problem({ from: picture.from, to: "public/b.webp" }, root)).toMatch(/is png, not WebP/);
    expect(await problem({ from: "art/none.png", to: picture.to }, root)).toMatch(/art\/none\.png is missing/);
  }, 30_000);
});
