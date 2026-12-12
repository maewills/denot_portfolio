// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const script = vi.hoisted(() => ({ main: vi.fn(), argv: [] as string[] }));
vi.mock("./frames", () => ({
  main: () => {
    script.argv = process.argv.slice(2);
    script.main();
  },
}));

import { runScript } from "./cli";

const argv = process.argv;
afterEach(() => {
  process.argv = argv;
  vi.restoreAllMocks();
  script.main.mockReset();
});

describe("scripts/cli.ts", () => {
  it("runs the script it is named, with only that script's own arguments", async () => {
    runScript(["node", "vite-node", "frames", "--check", "a"]);
    await vi.waitFor(() => expect(script.main).toHaveBeenCalledOnce());
    expect(script.argv).toEqual(["--check", "a"]);
  });

  it("stops, listing the scripts, for a name it does not know", () => {
    vi.spyOn(process, "exit").mockImplementation(((code: number) => {
      throw new Error(`exit ${code}`);
    }) as never);
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => runScript(["node", "vite-node", "nope"])).toThrow("exit 1");
    expect(said.mock.calls[0][0]).toBe('No script called "nope". The scripts: brand, frames, notion-page-body, notion-seed-copy, pictures, readme-images, season-lights, season-tokens.');
  });

  it("imports no script until one is run", async () => {
    const source = (await import("node:fs")).readFileSync(new URL("./cli.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/^import .* from "\.\/(?!run")/m);
  });
});
