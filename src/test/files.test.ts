// @vitest-environment node
import { describe, expect, it } from "vitest";

import { readSource, sourceFiles } from "./files";

describe("sourceFiles", () => {
  it("walks a folder for the names asked, leaving tests out", () => {
    const found = sourceFiles("src/test", /\.ts$/);
    expect(found).toEqual(expect.arrayContaining(["src/test/css.ts", "src/test/files.ts"]));
    expect(found.some((file) => file.endsWith(".test.ts"))).toBe(false);
  });

  it("reads a file by its path from the root", () => {
    expect(readSource("src/test/files.ts")).toContain("export function sourceFiles");
  });
});
