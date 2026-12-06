/**
 * What the season picker remembers (storage.ts), where storage is blocked:
 * a choice still holds for the page view (src/lib/safe-storage.ts).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetHeldForTests } from "@/lib/safe-storage";
import { markAsked, readFestive, readStoredSeason, wasAsked, writeFestive, writeStoredSeason } from "./storage";

afterEach(() => {
  forgetHeldForTests();
  window.localStorage.clear();
});

const blockStorage = () => {
  for (const method of ["getItem", "setItem", "removeItem", "key"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  }
};

describe("season choices with storage blocked", () => {
  it("start as a first visit's", () => {
    blockStorage();
    expect(readStoredSeason()).toBeNull();
    expect(readFestive()).toBe(false);
    expect(wasAsked()).toBe(false);
  });

  it("hold for the page view once made", () => {
    blockStorage();
    writeStoredSeason("winter");
    writeFestive(true);
    markAsked();
    expect(readStoredSeason()).toBe("winter");
    expect(readFestive()).toBe(true);
    expect(wasAsked()).toBe(true);
    writeFestive(false);
    expect(readFestive()).toBe(false);
  });

  it("are gone on the next page view", () => {
    blockStorage();
    writeStoredSeason("winter");
    forgetHeldForTests();
    expect(readStoredSeason()).toBeNull();
  });
});
