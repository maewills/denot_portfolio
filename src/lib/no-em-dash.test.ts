// @vitest-environment node
/**
 * No em dashes anywhere on the site: not in the words, the page titles, the
 * code's comments or the docs. This test reads every text file in the repo
 * and names each line that holds one. What comes from Notion is calmed as it
 * is read (src/lib/notion/dashes.ts).
 *
 * Write a comma, a colon or a middle dot (titles: "Field Notes · Denot")
 * instead. A test that needs the character writes it as an escape.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

/** Where the site's text lives. */
const DIRS = ["src", "e2e", "docs", "scripts", "public"];
const SKIP = new Set(["node_modules", ".next", ".git", "test-results", "playwright-report"]);
const TEXT = /\.(?:ts|tsx|js|jsx|mjs|cjs|css|md|mdx|json|html|txt|svg|xml|webmanifest|ya?ml)$/i;

/** The em dash and the horizontal bar. */
const DASH = /[\u2014\u2015]/;

function textFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return textFiles(full);
    return TEXT.test(name) ? [full] : [];
  });
}

const files = [
  ...DIRS.flatMap((dir) => textFiles(path.join(ROOT, dir))),
  ...readdirSync(ROOT)
    .filter((name) => TEXT.test(name) && name !== "package-lock.json")
    .map((name) => path.join(ROOT, name)),
];

describe("no em dashes", () => {
  it("reads the whole site", () => {
    expect(files.some((file) => file.endsWith(path.join("src", "lib", "copy", "site-copy.ts")))).toBe(true);
    expect(files.some((file) => file.endsWith("README.md"))).toBe(true);
    expect(files.length).toBeGreaterThan(100);
  });

  it("finds none in any text file", () => {
    const found = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, i) => (DASH.test(line) ? [`${path.relative(ROOT, file)}:${i + 1}: ${line.trim()}`] : [])),
    );
    expect(found).toEqual([]);
  });
});
