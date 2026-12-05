import { describe, expect, it } from "vitest";

import {
  FLICK_WITHIN_MS,
  castShadows,
  clickDirection,
  dragProgress,
  dragSpan,
  leafOpacity,
  leafReach,
  modeForWidth,
  releaseVelocity,
  roman,
  settleDuration,
  settles,
  stripAngles,
  stripCount,
  stripRotations,
  stripShade,
  turnTarget,
} from "./flip-math";

describe("stripAngles", () => {
  it("lies flat on the right before the turn and flat on the left after it", () => {
    expect(stripAngles(0, 14).every((angle) => angle === 0)).toBe(true);
    expect(stripAngles(1, 14).every((angle) => Math.abs(angle - 180) < 1e-9)).toBe(true);
  });

  it("curls mid-turn: the free edge leads the hinge", () => {
    const angles = stripAngles(0.5, 14);
    expect(angles[13]).toBeGreaterThan(angles[0] + 30);
    for (let k = 1; k < angles.length; k++) expect(angles[k]).toBeGreaterThanOrEqual(angles[k - 1]);
  });

  it("never bends past flat, whatever progress it is given", () => {
    for (const p of [-1, 0.1, 0.37, 0.9, 2]) {
      for (const angle of stripAngles(p, 11)) {
        expect(angle).toBeGreaterThanOrEqual(0);
        expect(angle).toBeLessThanOrEqual(180 + 1e-9);
      }
    }
  });

  it("turns each strip relative to the one it hangs from", () => {
    const angles = stripAngles(0.4, 6);
    const rotations = stripRotations(angles);
    expect(rotations[0]).toBeCloseTo(-angles[0]);
    expect(rotations.reduce((sum, r) => sum + r, 0)).toBeCloseTo(-angles[5]);
  });
});

describe("shading and shadows", () => {
  it("is clear when flat and darkest edge-on", () => {
    expect(stripShade(0)).toBe(0);
    expect(stripShade(180)).toBeCloseTo(0);
    expect(stripShade(89)).toBeGreaterThan(stripShade(30));
    expect(stripShade(91)).toBeLessThan(stripShade(89));
  });

  it("reaches over the right page, then over the left", () => {
    expect(leafReach(stripAngles(0, 14))).toBeCloseTo(1);
    expect(leafReach(stripAngles(1, 14))).toBeCloseTo(-1);
    expect(leafReach([])).toBe(0);
  });

  it("casts no shadow at rest and the most mid-turn", () => {
    expect(castShadows(0, 1).opacity).toBeCloseTo(0);
    expect(castShadows(1, -1).opacity).toBeCloseTo(0);
    expect(castShadows(0.5, 0).opacity).toBeCloseTo(0.5);
    expect(castShadows(0.5, 0.5)).toMatchObject({ right: 0.64, left: 0 });
  });

  it("fades the page out past upright on a phone only", () => {
    expect(leafOpacity(0.4, "leaf")).toBe(1);
    expect(leafOpacity(0.9, "leaf")).toBe(0);
    expect(leafOpacity(0.9, "spread")).toBe(1);
  });
});

describe("dragging", () => {
  it("follows a leftward drag forward and a rightward drag back", () => {
    expect(dragProgress(-100, 1, 400)).toBeCloseTo(0.25);
    expect(dragProgress(100, -1, 400)).toBeCloseTo(0.75);
  });

  it("ignores a drag the wrong way and stops at the end of the turn", () => {
    expect(dragProgress(100, 1, 400)).toBe(0);
    expect(dragProgress(-100, -1, 400)).toBe(1);
    expect(dragProgress(-900, 1, 400)).toBe(1);
  });

  it("needs a shorter drag on a phone", () => {
    expect(dragSpan(700, "spread")).toBe(1050);
    expect(dragSpan(390, "leaf")).toBeCloseTo(331.5);
    expect(dragSpan(900, "leaf")).toBe(520);
  });

  it("finishes a turn that is a third done, and falls back from less", () => {
    expect(settles(0.4, 0, 1)).toBe(true);
    expect(settles(0.2, 0, 1)).toBe(false);
    expect(settles(0.6, 0, -1)).toBe(true);
    expect(settles(0.8, 0, -1)).toBe(false);
  });

  it("finishes on a flick, falls back on a flick the other way, and on a cancel", () => {
    expect(settles(0.05, -0.8, 1)).toBe(true);
    expect(settles(0.95, 0.8, -1)).toBe(true);
    expect(settles(0.6, 0.5, 1)).toBe(false);
    expect(settles(0.9, -2, 1, true)).toBe(false);
  });

  it("lets go at the speed of the last move, or at none once the pointer has rested", () => {
    expect(releaseVelocity(-0.8, 0)).toBe(-0.8);
    expect(releaseVelocity(-0.8, 16)).toBe(-0.8);
    expect(releaseVelocity(0.8, FLICK_WITHIN_MS)).toBe(0.8);
    expect(releaseVelocity(-0.8, FLICK_WITHIN_MS + 1)).toBe(0);
    expect(releaseVelocity(0.8, 150)).toBe(0);
  });

  it("a nudge brought quickly, held still and let go falls back; let go at once it is a flick", () => {
    // 14 px in 16 ms is a flick's speed: the nudge of e2e/selected-works.spec.ts.
    const fast = -14.4 / 16;
    expect(settles(0.05, releaseVelocity(fast, 8), 1)).toBe(true);
    expect(settles(0.05, releaseVelocity(fast, 150), 1)).toBe(false);
    // Past a third of the way it finishes without one, and a rest forgives a move back.
    expect(settles(0.4, releaseVelocity(fast, 150), 1)).toBe(true);
    expect(settles(0.4, releaseVelocity(0.5, 8), 1)).toBe(false);
    expect(settles(0.4, releaseVelocity(0.5, 150), 1)).toBe(true);
  });

  it("settles quickly but never instantly", () => {
    expect(settleDuration(0.01, "spread")).toBe(180);
    expect(settleDuration(-1, "spread")).toBe(780);
    expect(settleDuration(1, "leaf")).toBe(560);
  });
});

describe("navigation", () => {
  it("turns forward from the right half of the book and back from the left", () => {
    expect(clickDirection(900, 100, 1000)).toBe(1);
    expect(clickDirection(300, 100, 1000)).toBe(-1);
  });

  it("has no page before the first or after the last", () => {
    expect(turnTarget(0, -1, 4)).toBeNull();
    expect(turnTarget(3, 1, 4)).toBeNull();
    expect(turnTarget(1, 1, 4)).toBe(2);
    expect(turnTarget(1, -1, 4)).toBe(0);
  });

  it("shows two pages from 900px and one below", () => {
    expect(modeForWidth(900)).toBe("spread");
    expect(modeForWidth(899)).toBe("leaf");
    expect(stripCount("spread")).toBeGreaterThan(stripCount("leaf"));
  });

  it("numbers plates in roman numerals", () => {
    expect([1, 2, 3, 4, 5, 9, 14].map(roman)).toEqual(["I", "II", "III", "IV", "V", "IX", "XIV"]);
  });
});
