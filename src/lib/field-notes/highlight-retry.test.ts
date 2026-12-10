// @vitest-environment node
/**
 * A highlighter that fails to start is not kept: the next note's code asks
 * for it afresh, so one bad start does not leave every note plain.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("shiki/core", async (actual) => {
  const real = await actual<typeof import("shiki/core")>();
  let calls = 0;
  return {
    ...real,
    createHighlighterCore: vi.fn((...args: Parameters<typeof real.createHighlighterCore>) =>
      ++calls === 1 ? Promise.reject(new Error("could not start")) : real.createHighlighterCore(...args),
    ),
  };
});

afterEach(() => vi.restoreAllMocks());

describe("highlight after a failed start", () => {
  it("shows the code plain once, then highlights it when asked again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { highlight } = await import("./highlight");
    expect(await highlight("const a = 1;", "javascript")).toBeNull();
    expect(String(await highlight("const a = 1;", "javascript"))).toContain("<pre");
  });
});
