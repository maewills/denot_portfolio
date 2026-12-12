// @vitest-environment node
/**
 * The README's pictures of the site (pictures.ts): every one it shows is in
 * the list, on disk, a WebP the width the list gives (twice what GitHub
 * shows, so it is sharp on a retina screen), light enough for a page people
 * skim, and described for a reader who cannot see it. Nothing in
 * docs/images is left over from a picture the README no longer shows.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { MAX_BYTES, README_PICTURES, SCALE, WINDOW } from "./pictures";

const ROOT = path.resolve(__dirname, "../../..");
const README = readFileSync(path.join(ROOT, "README.md"), "utf8");
const IMAGES = path.join(ROOT, "docs/images");

/** Every picture the README shows, with its alt text: in Markdown, `![alt](src)`; in HTML, `<img … src alt>`. */
function shown(markdown: string): { src: string; alt: string }[] {
  const inMarkdown = [...markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map(([, alt, src]) => ({ src, alt }));
  const inHtml = [...markdown.matchAll(/<img\b[^>]*>/g)].map(([tag]) => ({
    src: /\bsrc="([^"]*)"/.exec(tag)?.[1] ?? "",
    alt: /\balt="([^"]*)"/.exec(tag)?.[1] ?? "",
  }));
  return [...inMarkdown, ...inHtml];
}

describe("the README's pictures", () => {
  const pictures = shown(README);

  it("finds the pictures, in Markdown and in HTML", () => {
    expect(shown('![a hill](x.webp) <img width="1" src="y.webp" alt="a tree">')).toEqual([
      { src: "x.webp", alt: "a hill" },
      { src: "y.webp", alt: "a tree" },
    ]);
  });

  it("shows every picture in the list, once, and none that is not", () => {
    expect(pictures.map((picture) => picture.src).sort()).toEqual(README_PICTURES.map((picture) => picture.path).sort());
  });

  it("describes every picture it shows", () => {
    for (const { src, alt } of pictures) expect(alt.trim().split(/\s+/).length, src).toBeGreaterThanOrEqual(8);
  });

  it("opens on the home page, linked to the live site", () => {
    const first = README.split("\n## ")[0];
    expect(first).toMatch(/\[!\[[^\]]+\]\(docs\/images\/home\.webp\)\]\(https:\/\/denot\.app\)/);
  });

  it("takes each picture of a whole window at twice its pixels, no wider than that", () => {
    for (const picture of README_PICTURES) expect(picture.width, picture.path).toBeLessThanOrEqual(WINDOW.width * SCALE);
  });

  for (const picture of README_PICTURES) {
    it(`${picture.path} is a WebP ${picture.width} pixels wide and under ${MAX_BYTES / 1024} KB`, async () => {
      const file = path.join(ROOT, picture.path);
      expect(existsSync(file)).toBe(true);
      const { format, width } = await sharp(file).metadata();
      expect(format).toBe("webp");
      expect(width).toBe(picture.width);
      expect(statSync(file).size).toBeLessThanOrEqual(MAX_BYTES);
    });
  }

  it("keeps nothing in docs/images that the README does not show", () => {
    const kept = readdirSync(IMAGES).map((name) => `docs/images/${name}`);
    expect(kept.sort()).toEqual(README_PICTURES.map((picture) => picture.path).sort());
  });
});
