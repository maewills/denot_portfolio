// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CIRCUITS, LIGHTS_FILE, LIGHT_CYCLE, LIGHT_PROGRAM, buildLightsCss } from "../src/lib/season/scene/lights";

const fs = vi.hoisted(() => ({ writeFileSync: vi.fn() }));
vi.mock("node:fs", async (original) => ({ ...(await original<object>()), writeFileSync: fs.writeFileSync }));

/** `run` hands back the script's main to call. */
const runner = vi.hoisted(() => ({ main: undefined as undefined | (() => void) }));
vi.mock("./run", () => ({
  run: (main: () => void) => {
    runner.main = main;
  },
}));

/** Load the script, then run its main. */
async function start() {
  await import("./season-lights");
  runner.main!();
}

beforeEach(() => {
  vi.resetModules();
  runner.main = undefined;
  fs.writeFileSync.mockReset();
  vi.spyOn(process, "cwd").mockReturnValue("/repo");
});

describe("npm run season:lights", () => {
  it("writes the lights' keyframes, as the program builds them, to the lights file under the repo", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    await start();
    expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    const [file, css] = fs.writeFileSync.mock.calls[0];
    expect(file).toBe(`/repo/${LIGHTS_FILE}`);
    expect(css).toBe(buildLightsCss());
    expect(css).toContain("@keyframes");
  });

  it("says how many circuits and steps it wrote, and how long a round is", async () => {
    const said = vi.spyOn(console, "log").mockImplementation(() => {});
    await start();
    expect(said).toHaveBeenCalledWith(`${LIGHTS_FILE}: ${CIRCUITS} circuits, ${LIGHT_PROGRAM.length} steps, ${LIGHT_CYCLE}s round`);
  });
});
