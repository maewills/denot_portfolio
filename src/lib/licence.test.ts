// @vitest-environment node
/**
 * The site is all rights reserved, and says so in three places that must
 * agree: LICENSE, which GitHub reads to show the terms beside the
 * repository; the README's Copyright section, where a reader meets them;
 * and package.json's `license`, which tools read ("UNLICENSED" is npm's
 * word for no licence given). Without LICENSE, GitHub shows "No license",
 * which reads as an oversight rather than a choice.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

/** The README's Copyright section, without its heading, to the next heading. */
const copyright = /^## Copyright\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(read("README.md"))?.[1].trim() ?? "";

describe("the site's terms", () => {
  it("are all rights reserved, in the README", () => {
    expect(copyright).toMatch(/^© \d{4} Megan Aileen Williams\. All rights reserved\./);
  });

  it("are the README's words, word for word, in LICENSE", () => {
    expect(read("LICENSE").trim()).toBe(copyright);
  });

  it("give no licence in package.json or its lockfile", () => {
    expect(JSON.parse(read("package.json")).license).toBe("UNLICENSED");
    expect(JSON.parse(read("package-lock.json")).packages[""].license).toBe("UNLICENSED");
  });
});
