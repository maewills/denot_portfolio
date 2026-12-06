// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { errorText, logFor } from "./log";

afterEach(() => vi.restoreAllMocks());

describe("logFor", () => {
  it("writes each level's lines to the console's own, saying where they come from", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const log = logFor("media");
    const cause = new Error("gone");
    log.info("a");
    log.warn("b");
    log.error("c", cause);
    expect(info).toHaveBeenCalledWith("[media] a");
    expect(warn).toHaveBeenCalledWith("[media] b");
    expect(error).toHaveBeenCalledWith("[media] c", cause);
  });
});

describe("errorText", () => {
  it("is an Error's message, or anything else as text", () => {
    expect(errorText(new Error("no"))).toBe("no");
    expect(errorText("plain")).toBe("plain");
    expect(errorText(404)).toBe("404");
  });
});
