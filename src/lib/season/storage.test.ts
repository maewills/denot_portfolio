/**
 * What the season picker remembers (storage.ts), where storage is blocked:
 * a choice still holds for the page view (src/lib/safe-storage.ts).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetHeldForTests } from "@/lib/safe-storage";
import { CHOSEN_IN_KEY, SEASON_KEY, markAsked, readFestive, readStoredSeason, wasAsked, writeFestive, writeStoredSeason } from "./storage";

afterEach(() => {
  forgetHeldForTests();
  window.localStorage.clear();
});

/** The visitor's browser in a time zone. */
const inZone = (timeZone: string) =>
  vi.spyOn(Intl, "DateTimeFormat").mockReturnValue({ resolvedOptions: () => ({ timeZone }) } as Intl.DateTimeFormat);

describe("a choice of season", () => {
  it("is stored with the month it was made in, on the visitor's own clock", () => {
    writeStoredSeason("winter", new Date(2026, 11, 10));
    expect(window.localStorage.getItem(SEASON_KEY)).toBe("winter");
    expect(window.localStorage.getItem(CHOSEN_IN_KEY)).toBe("2026-12");
  });

  it("holds for the rest of that season, whatever it is", () => {
    writeStoredSeason("summer", new Date(2026, 11, 10));
    expect(readStoredSeason(new Date(2027, 0, 20))).toBe("summer");
    expect(readStoredSeason(new Date(2027, 1, 28))).toBe("summer");
  });

  it("gives way to the season outside once that season is over", () => {
    inZone("Europe/London");
    writeStoredSeason("winter", new Date(2026, 11, 10));
    expect(readStoredSeason(new Date(2027, 2, 1))).toBe("spring");
    expect(readStoredSeason(new Date(2027, 6, 1))).toBe("summer");
    // what is stored is still what they chose, and when
    expect(window.localStorage.getItem(SEASON_KEY)).toBe("winter");
    expect(window.localStorage.getItem(CHOSEN_IN_KEY)).toBe("2026-12");
  });

  it("gives way to the visitor's own season in the south", () => {
    inZone("Australia/Sydney");
    writeStoredSeason("summer", new Date(2026, 11, 10));
    expect(readStoredSeason(new Date(2027, 2, 1))).toBe("autumn");
  });

  it("chosen again, holds again", () => {
    inZone("Europe/London");
    writeStoredSeason("winter", new Date(2026, 11, 10));
    writeStoredSeason("summer", new Date(2027, 3, 2));
    expect(readStoredSeason(new Date(2027, 4, 31))).toBe("summer");
    expect(readStoredSeason(new Date(2027, 5, 1))).toBe("summer"); // June: summer outside too
    expect(readStoredSeason(new Date(2027, 8, 1))).toBe("autumn");
  });

  it("made before months were stored, counts as made in December 2026", () => {
    inZone("Europe/London");
    window.localStorage.setItem(SEASON_KEY, "spring");
    expect(readStoredSeason(new Date(2027, 1, 10))).toBe("spring");
    expect(readStoredSeason(new Date(2027, 2, 10))).toBe("spring"); // spring outside
    window.localStorage.setItem(SEASON_KEY, "autumn");
    expect(readStoredSeason(new Date(2027, 2, 10))).toBe("spring");
  });

  it("is nothing for a visitor who never chose: they see autumn", () => {
    expect(readStoredSeason(new Date(2027, 2, 10))).toBeNull();
    window.localStorage.setItem(CHOSEN_IN_KEY, "2027-03");
    expect(readStoredSeason(new Date(2027, 2, 10))).toBeNull();
  });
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
