// @vitest-environment node
/**
 * Every link between the README and the docs goes somewhere: a file or
 * folder that is in the repo, and a `#heading` that is in it. Sections move
 * between the README and docs/ (the README is the front page; the detail is
 * in the docs), and a link to where a section used to be fails no other
 * test. Headings become anchors the way GitHub makes them.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const DOCS = path.join(ROOT, "docs");

const FILES = [path.join(ROOT, "README.md"), path.join(ROOT, "SECURITY.md"), ...readdirSync(DOCS).filter((name) => name.endsWith(".md")).map((name) => path.join(DOCS, name))];

/** A heading's anchor, as GitHub makes it: its words, lower case, punctuation gone, spaces to hyphens. */
export function slug(heading: string): string {
  return heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*~]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

/** Markdown without its code blocks, where a line starting `#` is a comment, not a heading. */
const withoutBlocks = (markdown: string) => markdown.replace(/```[\s\S]*?```/g, "");

/** Markdown with its code taken out: a link written as an example in code is not a link. */
const withoutCode = (markdown: string) => withoutBlocks(markdown).replace(/`[^`\n]*`/g, "");

/** Every anchor a file's headings make; a repeated heading's anchor takes -1, -2… as on GitHub. */
function anchors(file: string): Set<string> {
  const seen = new Map<string, number>();
  const made = new Set<string>();
  for (const [, heading] of withoutBlocks(readFileSync(file, "utf8")).matchAll(/^#{1,6} (.+)$/gm)) {
    const base = slug(heading);
    const times = seen.get(base) ?? 0;
    seen.set(base, times + 1);
    made.add(times ? `${base}-${times}` : base);
  }
  return made;
}

/** Every link in a file to somewhere in the repo: `[words](target)`, without a scheme. */
function links(file: string): string[] {
  return [...withoutCode(readFileSync(file, "utf8")).matchAll(/\]\(([^)\s]+)\)/g)].map(([, target]) => target).filter((target) => !/^[a-z][a-z0-9+.-]*:/i.test(target));
}

describe("links between the README and the docs", () => {
  it("makes anchors as GitHub does", () => {
    expect(slug("Selected Work (the book on the homepage)")).toBe("selected-work-the-book-on-the-homepage");
    expect(slug("Why did a page reload?")).toBe("why-did-a-page-reload");
    expect(slug("`src/lib`: layers, lowest first")).toBe("srclib-layers-lowest-first");
    expect(slug("Custom events (same name in both tools)")).toBe("custom-events-same-name-in-both-tools");
    expect(slug("A piece of work's own row")).toBe("a-piece-of-works-own-row");
    expect(slug("Art (`art`)")).toBe("art-art");
  });

  it("reads the README and every doc", () => {
    expect(FILES.map((file) => path.relative(ROOT, file))).toEqual(expect.arrayContaining(["README.md", "docs/analytics.md", "docs/seasons.md"]));
  });

  it("leaves no doc that the README cannot lead to", () => {
    const reached = new Set([path.join(ROOT, "README.md")]);
    for (const file of reached) {
      if (!file.endsWith(".md") || !existsSync(file) || statSync(file).isDirectory()) continue;
      for (const target of links(file)) {
        const where = target.split("#")[0];
        if (where) reached.add(path.resolve(path.dirname(file), decodeURI(where)));
      }
    }
    expect(FILES.filter((file) => !reached.has(file)).map((file) => path.relative(ROOT, file))).toEqual([]);
  });

  for (const file of FILES) {
    it(`${path.relative(ROOT, file)} links only to what is there`, () => {
      const broken = links(file).filter((target) => {
        const [where, anchor] = target.split("#");
        const to = where ? path.resolve(path.dirname(file), decodeURI(where)) : file;
        if (!existsSync(to)) return true;
        if (!anchor || !to.endsWith(".md") || statSync(to).isDirectory()) return false;
        return !anchors(to).has(anchor);
      });
      expect(broken).toEqual([]);
    });
  }
});
