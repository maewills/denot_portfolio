import { describe, expect, it } from "vitest";

import { FLIGHT_SPAN, FLIGHT_STEPS, flightAt, flightFrames, flightProgress, flightState, type LineOfType } from "./title-flight";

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

describe("the flight laid out for the scroll to play", () => {
  // the heading as it sits with the page at the top, and half a screen of scrolling
  const span = 844 * FLIGHT_SPAN;
  const frames = flightFrames(heading, logo, span);
  const turn = (heading.centerY - logo.centerY) / span;

  it("runs from the very top of the scroll to its end, in order, never twice at one place", () => {
    const offsets = frames.map((frame) => frame.offset);
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(1);
    for (let i = 1; i < offsets.length; i++) expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
    expect(frames.length).toBeGreaterThanOrEqual(FLIGHT_STEPS + 1);
  });

  it("starts on the heading and lands on the logo", () => {
    expect(frames[0]).toEqual({ offset: 0, ...flightAt(0, heading, logo) });
    expect(frames.at(-1)).toEqual({ offset: 1, ...flightAt(1, heading, logo) });
  });

  it("puts every frame where the script puts the copy at that scroll: leaving from the heading as the page carries it up", () => {
    for (const { offset, ...frame } of frames) {
      const carried = { ...heading, centerY: Math.max(heading.centerY - offset * span, logo.centerY) };
      expect(frame).toEqual(flightAt(offset, carried, logo));
    }
  });

  it("has a frame at the very moment the heading reaches the nav's line, where the path turns", () => {
    expect(turn).toBeGreaterThan(0);
    expect(turn).toBeLessThan(1);
    expect(frames.some((frame) => frame.offset === turn)).toBe(true);
    // no turn to mark when the heading starts at or above the nav's line
    expect(flightFrames({ ...heading, centerY: logo.centerY }, logo, span)).toHaveLength(FLIGHT_STEPS + 1);
  });

  it("only ever rises and shrinks, frame to frame: its middle never drops, and it never grows", () => {
    const middle = (frame: { y: number; scale: number }) => frame.y + (heading.fontSize * frame.scale) / 2;
    for (let i = 1; i < frames.length; i++) {
      expect(middle(frames[i])).toBeLessThanOrEqual(middle(frames[i - 1]) + 1e-9);
      expect(frames[i].scale).toBeLessThan(frames[i - 1].scale);
    }
    // and once on the nav's line it stays there, shrinking into the logo
    for (const frame of frames.filter((f) => f.offset >= turn)) expect(middle(frame)).toBeCloseTo(logo.centerY, 9);
  });

  it("is a whole flight even with no scroll to spread it over, or a heading with no size yet", () => {
    const nothing: LineOfType = { left: 0, centerY: 0, fontSize: 0, letterSpacing: 0, weight: 400 };
    for (const frame of [...flightFrames(heading, logo, 0), ...flightFrames(nothing, logo, span)])
      for (const value of Object.values(frame)) expect(Number.isFinite(value)).toBe(true);
  });
});
