// @vitest-environment node
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { readJsonIfPresent } from "./run";

const dir = mkdtempSync(path.join(tmpdir(), "run-"));

afterEach(() => vi.restoreAllMocks());

describe("readJsonIfPresent", () => {
  it("reads a JSON file, and gives the fallback for a file that is not there", () => {
    const file = path.join(dir, "ok.json");
    writeFileSync(file, '{"a":1}');
    expect(readJsonIfPresent(file, {})).toEqual({ a: 1 });
    expect(readJsonIfPresent(path.join(dir, "none.json"), { b: 2 })).toEqual({ b: 2 });
  });

  it("stops the script, naming a file that is not JSON", () => {
    const file = path.join(dir, "bad.json");
    writeFileSync(file, "{ not json");
    const exit = vi.spyOn(process, "exit").mockImplementation(((code: number) => {
      throw new Error(`exit ${code}`);
    }) as never);
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => readJsonIfPresent(file, {})).toThrow("exit 1");
    expect(exit).toHaveBeenCalledWith(1);
    expect(said.mock.calls[0][0]).toContain(`Could not read ${file} as JSON`);
  });
});
