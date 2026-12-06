// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const fs = vi.hoisted(() => ({ writeFileSync: vi.fn() }));
vi.mock("node:fs", async (original) => ({ ...(await original<object>()), writeFileSync: fs.writeFileSync }));

const tokens = vi.hoisted(() => ({
  TOKENS_FILE: "src/app/season-tokens.css",
  buildSeasonTokens: vi.fn((root: string) => `/* tokens from ${root} */`),
  usedTokens: vi.fn(() => ["--k-ink", "--k-paper", "--k-leaf"]),
}));
vi.mock("../src/lib/season/tokens/tokens-css", () => tokens);

beforeEach(() => {
  vi.resetModules();
  fs.writeFileSync.mockReset();
  vi.spyOn(process, "cwd").mockReturnValue("/repo");
});

describe("npm run season:tokens", () => {
  it("writes the stylesheet built from the repo it runs in, to the tokens file", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    await import("./season-tokens");
    expect(tokens.buildSeasonTokens).toHaveBeenCalledWith("/repo");
    expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    expect(fs.writeFileSync).toHaveBeenCalledWith("/repo/src/app/season-tokens.css", "/* tokens from /repo */");
  });

  it("says how many tokens it wrote, for four seasons", async () => {
    const said = vi.spyOn(console, "log").mockImplementation(() => {});
    await import("./season-tokens");
    expect(tokens.usedTokens).toHaveBeenCalledWith("/repo");
    expect(said).toHaveBeenCalledWith("src/app/season-tokens.css: 3 tokens x 4 seasons");
  });
});
