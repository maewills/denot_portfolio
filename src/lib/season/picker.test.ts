/**
 * The picker's order and timing (picker.ts): the next season round the
 * year, the phone's glyph riffling through the seasons in the invite and
 * home again, and the invite held to INVITE_TIMES short steps.
 */
import { describe, expect, it } from "vitest";

import { PROMPT_AFTER_MS } from "./bookmark-stay";
import { INVITE_AFTER_MS, INVITE_MS, INVITE_STEP_MS, INVITE_STEPS, INVITE_TIMES, TURN_HOLD_MS, nextSeason, riffleAt } from "./picker";
import { SEASONS } from "./season";

describe("nextSeason", () => {
  it("goes round the year in the picker's order, back to autumn after summer", () => {
    expect(SEASONS.map((season) => nextSeason(season))).toEqual(["winter", "spring", "summer", "autumn"]);
  });

  it("goes any number of places on, or back", () => {
    expect(nextSeason("autumn", 2)).toBe("spring");
    expect(nextSeason("summer", 3)).toBe("spring");
    expect(nextSeason("winter", 4)).toBe("winter");
    expect(nextSeason("autumn", -1)).toBe("summer");
    expect(nextSeason("spring", 0)).toBe("spring");
  });
});

describe("the invite", () => {
  it("on a phone, turns the glyph through the three seasons a tap would bring, and home again", () => {
    for (const season of SEASONS) {
      const seen = Array.from({ length: INVITE_STEPS }, (_, step) => riffleAt(season, step));
      expect(seen.slice(0, 3)).toEqual([nextSeason(season), nextSeason(season, 2), nextSeason(season, 3)]);
      expect(seen[3]).toBe(season);
      expect(new Set(seen)).toEqual(new Set(SEASONS));
    }
  });

  it("is one step a season, over in about a second", () => {
    expect(INVITE_STEPS).toBe(SEASONS.length);
    expect(INVITE_MS).toBe(INVITE_STEPS * INVITE_STEP_MS);
    expect(INVITE_MS).toBeGreaterThanOrEqual(800);
    expect(INVITE_MS).toBeLessThanOrEqual(1400);
  });

  it("comes once the opening is over, as the bookmark's leaf would, and plays on a few loads only", () => {
    expect(INVITE_AFTER_MS).toBe(PROMPT_AFTER_MS);
    expect(INVITE_TIMES).toBeGreaterThan(0);
    expect(INVITE_TIMES).toBeLessThanOrEqual(3);
  });
});

describe("the phone's turn", () => {
  it("chooses its season as soon as the glyph has turned, and not before a quick second tap could come", () => {
    // a double tap's second tap comes within some 300 ms of the first
    expect(TURN_HOLD_MS).toBeGreaterThanOrEqual(350);
    // past the glyph's turn (season-turn-in, 0.38 s) a wait would be felt
    expect(TURN_HOLD_MS).toBeLessThanOrEqual(700);
  });
});
