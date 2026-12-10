// @vitest-environment node
/**
 * Every file a comment names is there. A comment that points at
 * src/lib/notion/dashes.ts, or from here at ./notion/dashes.ts, sends the
 * reader to that file; when a file is renamed or moved to another folder,
 * this test names each comment still pointing where it was.
 *
 * A path in a line that names another repository (github.com/...), or in
 * the line just before, is that repository's and is left alone.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const SRC = path.join(ROOT, "src");
const CODE = /\.(?:ts|tsx|css)$/;

/** A comment's line: one that starts as a comment does (an import's path is code). */
const COMMENT = /^\s*(?:\*|\/\*|\/\/)/;
/** A path from the top of the repository, as most comments write it. */
const FROM_ROOT = /(?<![\w/.-])((?:src|e2e|scripts|docs)\/[\w./[\]()@-]+\.(?:tsx?|mts|css|md))/g;
/** A path from the file's own folder: from here, ./notion/blocks.ts or ../app/fonts.ts. */
const FROM_HERE = /(?<![\w/.@-])(\.\.?\/[\w./[\]-]+\.(?:tsx?|mts|css|md))/g;

function codeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return codeFiles(full);
    return CODE.test(name) ? [full] : [];
  });
}

const files = codeFiles(SRC);

describe("paths in comments", () => {
  it("reads the whole of src", () => {
    expect(files.some((file) => file.endsWith(path.join("src", "lib", "doc-paths.test.ts")))).toBe(true);
    expect(files.length).toBeGreaterThan(100);
  });

  it("name files that are there", () => {
    const missing = files.flatMap((file) => {
      const lines = readFileSync(file, "utf8").split("\n");
      return lines.flatMap((line, i) => {
        if (!COMMENT.test(line)) return [];
        if (/github\.com\//.test(line) || /github\.com\//.test(lines[i - 1] ?? "")) return [];
        const named = [
          ...[...line.matchAll(FROM_ROOT)].map((m) => path.join(ROOT, m[1])),
          ...[...line.matchAll(FROM_HERE)].map((m) => path.resolve(path.dirname(file), m[1])),
        ];
        return named.filter((target) => !existsSync(target)).map((target) => `${path.relative(ROOT, file)}:${i + 1} names ${path.relative(ROOT, target)}`);
      });
    });
    expect(missing).toEqual([]);
  });
});
