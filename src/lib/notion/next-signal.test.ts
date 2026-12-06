// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { logFor } from "@/lib/log/log";
import { orElse, rethrowNextSignal } from "./next-signal";

const signal = (digest: string) => Object.assign(new Error("signal"), { digest });

afterEach(() => vi.restoreAllMocks());

describe("rethrowNextSignal", () => {
  it("throws Next's own signals on, and lets any other failure be handled", () => {
    expect(() => rethrowNextSignal(signal("DYNAMIC_SERVER_USAGE"))).toThrow("signal");
    expect(() => rethrowNextSignal(signal("NEXT_NOT_FOUND"))).toThrow("signal");
    expect(() => rethrowNextSignal(signal("SOMETHING_ELSE"))).not.toThrow();
    expect(() => rethrowNextSignal(new Error("down"))).not.toThrow();
    expect(() => rethrowNextSignal(null)).not.toThrow();
  });
});

describe("orElse", () => {
  it("gives the work's answer when it succeeds, and logs nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await orElse(async () => 4, 0, logFor("test"), "sums")).toBe(4);
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives the fallback when it fails, and says once what could not be done", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failing = async (): Promise<number> => {
      throw new Error("down");
    };
    expect(await orElse(failing, 0, logFor("test"), "sums")).toBe(0);
    expect(warn).toHaveBeenCalledExactlyOnceWith("[test] sums: down");
  });

  it("never turns one of Next's signals into the fallback", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bailing = async (): Promise<number> => {
      throw signal("DYNAMIC_SERVER_USAGE");
    };
    await expect(orElse(bailing, 0, logFor("test"), "sums")).rejects.toThrow("signal");
    expect(warn).not.toHaveBeenCalled();
  });
});
