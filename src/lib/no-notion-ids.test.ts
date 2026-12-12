// @vitest-environment node
/**
 * No ID from the site's own Notion workspace is written into the repo: not
 * the database's, a row's, a view's or a template's. An ID opens nothing on
 * its own (Notion asks for the integration's token, which lives in Vercel's
 * settings and nowhere here), but the repository is public, and an ID there
 * names a private page to anybody who reads it. Tests use made-up IDs, such
 * as 12345678-90ab-4cde-8f01-23456789abcd.
 *
 * Every ID Notion gives this workspace carries the same eight characters
 * after its first four, so that is what is looked for, with or without the
 * hyphen. The pattern is written in pieces so this file does not match it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

/** An ID from the site's workspace: four characters, then its mark. */
const WORKSPACE_ID = new RegExp("[0-9a-f]{4}" + "f6cc" + "-?" + "b2c1", "i");

/** Every file git keeps or would keep: tracked, and new ones not ignored. */
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

/** A file's text, or nothing for a picture, a font or anything else that is not text. */
function text(file: string): string {
  try {
    const bytes = readFileSync(path.join(ROOT, file));
    return bytes.includes(0) ? "" : bytes.toString("utf8");
  } catch {
    return "";
  }
}

describe("no Notion IDs from the site's own workspace", () => {
  it("reads the whole repo", () => {
    expect(files).toEqual(expect.arrayContaining(["README.md", "src/lib/notion/config.test.ts", "docs/field-notes.md"]));
  });

  it("knows one when it sees one, with or without hyphens, and not a made-up one", () => {
    const real = ["9" + "abc" + "f6cc" + "b2c1" + "8000800000000000abcd", "9abc" + "f6cc-" + "b2c1-8000-8000-00000000abcd"];
    for (const id of real) expect(id).toMatch(WORKSPACE_ID);
    expect("12345678-90ab-4cde-8f01-23456789abcd").not.toMatch(WORKSPACE_ID);
  });

  it("finds none in any file", () => {
    const found = files.flatMap((file) =>
      text(file)
        .split("\n")
        .flatMap((line, i) => (WORKSPACE_ID.test(line) ? [`${file}:${i + 1}`] : [])),
    );
    expect(found).toEqual([]);
  });
});
