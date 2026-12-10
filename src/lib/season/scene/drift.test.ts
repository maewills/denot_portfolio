import { describe, expect, it } from "vitest";
import { DRIFT_FADE_MS, DRIFT_LASTS_MS, MAX_FRAME_MS, SEED_DRIFT_MS, WAVES, WAVES_OVER_MS, advance, driftOpacity } from "./drift";

describe("how long a drift lasts", () => {
  it("lets summer's dandelion seeds rise for about nine seconds", () => {
    expect(SEED_DRIFT_MS).toBe(9000);
    expect(DRIFT_LASTS_MS.summer).toBe(SEED_DRIFT_MS);
  });

  it("lets leaves, snow and blossom fall in two waves, snow and blossom over by forty seconds", () => {
    expect(WAVES).toBe(2);
    expect(WAVES_OVER_MS).toBe(40_000);
    expect(DRIFT_LASTS_MS.winter).toBe(WAVES_OVER_MS);
    expect(DRIFT_LASTS_MS.spring).toBe(WAVES_OVER_MS);
    // The leaves end of their own accord: a 5 s stagger, then two 12 to 16 s falls and a 0.5 s fade.
    expect(5_000 + WAVES * 16_000 + 500).toBeLessThan(WAVES_OVER_MS);
  });

  it("ends every season's drift", () => {
    for (const season of ["winter", "spring", "summer"] as const) expect(DRIFT_LASTS_MS[season]).toBeGreaterThan(0);
    expect(DRIFT_LASTS_MS.autumn).toBeUndefined(); // the leaves count their own falls
  });

  it("keeps the seeds fully there until the fade, then fades them to nothing at nine seconds", () => {
    const fadeFrom = SEED_DRIFT_MS - DRIFT_FADE_MS;
    expect(driftOpacity(0, SEED_DRIFT_MS)).toBe(1);
    expect(driftOpacity(fadeFrom, SEED_DRIFT_MS)).toBe(1);
    expect(driftOpacity(fadeFrom + DRIFT_FADE_MS / 2, SEED_DRIFT_MS)).toBeCloseTo(0.5);
    expect(driftOpacity(SEED_DRIFT_MS, SEED_DRIFT_MS)).toBe(0);
    expect(driftOpacity(SEED_DRIFT_MS + 60_000, SEED_DRIFT_MS)).toBe(0);
  });

  it("fades steadily, never coming back", () => {
    let previous = 1;
    for (let ms = 0; ms <= SEED_DRIFT_MS + 500; ms += 50) {
      const now = driftOpacity(ms, SEED_DRIFT_MS);
      expect(now).toBeLessThanOrEqual(previous);
      previous = now;
    }
  });

  it("never ends a drift with no end", () => {
    expect(driftOpacity(0)).toBe(1);
    expect(driftOpacity(10 * 60 * 1000)).toBe(1);
  });

  it("ends at once, with no fade, when there is none", () => {
    expect(driftOpacity(8999, 9000, 0)).toBe(1);
    expect(driftOpacity(9000, 9000, 0)).toBe(0);
  });

  it("counts time frame by frame, so a tab in the background does not use it up", () => {
    expect(advance(0, 1000, 1016)).toBe(16);
    // A minute in a background tab, then one frame: one frame's worth at most.
    expect(advance(500, 1000, 61_000)).toBe(500 + MAX_FRAME_MS);
    // A clock that steps back counts as no time.
    expect(advance(500, 1000, 990)).toBe(500);
  });
});
