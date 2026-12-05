import { describe, expect, it } from "vitest";

import { FLIGHT_SPAN, flightAt, flightProgress, flightState, type LineOfType } from "./title-flight";

const heading: LineOfType = { left: 64, centerY: 420, fontSize: 176, letterSpacing: -0.03, weight: 400 };
const logo: LineOfType = { left: 24, centerY: 32, fontSize: 20, letterSpacing: 0.04, weight: 500 };

describe("the title's flight into the nav", () => {
  it("starts lying exactly on the heading", () => {
    expect(flightAt(0, heading, logo)).toEqual({ x: 64, y: 420 - 88, scale: 1, letterSpacing: -0.03, weight: 400, opticalSize: 144 });
  });

  it("lands exactly on the logo: its place, size, spacing, weight and cut", () => {
    const end = flightAt(1, heading, logo);
    expect(end.x).toBe(24);
    expect(end.scale).toBeCloseTo(20 / 176, 10);
    expect(end.y + (176 * end.scale) / 2).toBeCloseTo(32, 10);
    expect(end.letterSpacing).toBeCloseTo(0.04, 10);
    expect(end.weight).toBe(500);
    expect(end.opticalSize).toBe(20);
  });

  it("is between the two on the way, and only ever gets smaller and higher", () => {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((p) => flightAt(p, heading, logo));
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].scale).toBeLessThan(steps[i - 1].scale);
      expect(steps[i].y).toBeLessThan(steps[i - 1].y);
      expect(steps[i].x).toBeLessThan(steps[i - 1].x);
    }
  });

  it("stops at either end however far the page is scrolled", () => {
    expect(flightAt(-3, heading, logo)).toEqual(flightAt(0, heading, logo));
    expect(flightAt(7, heading, logo)).toEqual(flightAt(1, heading, logo));
    expect(flightAt(Number.NaN, heading, logo)).toEqual(flightAt(0, heading, logo));
  });

  it("never divides by a heading that has no size yet", () => {
    const nothing: LineOfType = { left: 0, centerY: 0, fontSize: 0, letterSpacing: 0, weight: 400 };
    for (const value of Object.values(flightAt(0.5, nothing, logo))) expect(Number.isFinite(value)).toBe(true);
  });

  it("is spread over a little more than half a screen of scrolling", () => {
    expect(flightProgress(0, 800)).toBe(0);
    expect(flightProgress(800 * FLIGHT_SPAN * 0.5, 800)).toBeCloseTo(0.5, 10);
    expect(flightProgress(800, 800)).toBe(1);
    expect(flightProgress(-40, 800)).toBe(0);
    expect(flightProgress(10, 0)).toBe(1);
    expect(flightProgress(0, 0)).toBe(0);
  });

  it("names the three moments the page styles from", () => {
    expect(flightState(0)).toBe("resting");
    expect(flightState(0.01)).toBe("flying");
    expect(flightState(0.99)).toBe("flying");
    expect(flightState(1)).toBe("landed");
  });
});
