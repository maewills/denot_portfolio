// @vitest-environment node
/**
 * Winter's Christmas lights blink in a pattern (lights.ts), held to what it
 * promises: the checked-in CSS is the program's; the program is a
 * controller's flash, chase, fill and glow; the trees never go dark; a bulb
 * warms and cools as a filament does; and nothing flashes fast enough to
 * harm (WCAG 2.3.1).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { css as parse, keyframes, media, rule } from "@/test/css";
import {
  CIRCUITS,
  FILAMENT,
  LIGHTS_FILE,
  LIGHT_CYCLE,
  LIGHT_PROGRAM,
  buildLightsCss,
  circuitCurve,
  levelAt,
  lightAnimation,
} from "./lights";

const css = readFileSync(path.join(process.cwd(), LIGHTS_FILE), "utf8");
const circuits = [...Array(CIRCUITS).keys()];
const levels = (seconds: number) => circuits.map((circuit) => levelAt(circuit, seconds));
const lit = (seconds: number) => levels(seconds).filter((level) => level > 0.5).length;

/** When each step starts, and its middle. */
const starts = LIGHT_PROGRAM.map((_, i) => LIGHT_PROGRAM.slice(0, i).reduce((sum, step) => sum + step.seconds, 0));
const middle = (i: number) => starts[i] + LIGHT_PROGRAM[i].seconds / 2;
/** The step at which each part of the program begins. */
const CHASE = 8;
const FILL = 16;
const GLOW = 20;

/** Every hundredth of a second of one round. */
const moments = Array.from({ length: Math.round(LIGHT_CYCLE * 100) }, (_, i) => i / 100);

describe("season-lights.css", () => {
  it("is up to date with the program (run `npm run season:lights`)", () => {
    expect(css).toBe(buildLightsCss());
  });

  it("runs every circuit on one clock, round and round, and holds still with reduced motion", () => {
    const sheet = parse(css);
    for (const circuit of circuits) {
      expect(rule(sheet, `.season-light-lit[data-circuit="${circuit}"]`)).toEqual({ animation: `${lightAnimation(circuit)} ${LIGHT_CYCLE}s linear infinite` });
      expect(keyframes(sheet, lightAnimation(circuit))[0].at).toBe("0%");
    }
    expect(rule(media(sheet, "(prefers-reduced-motion: reduce)"), ".season-light-lit[data-circuit]")).toEqual({ animation: "none" });
  });

  it("has no em dashes", () => {
    expect(css).not.toContain("\u2014");
  });
});

describe("the program", () => {
  it("goes round in a quarter of a minute or so, and every step is long enough to see", () => {
    expect(LIGHT_CYCLE).toBeCloseTo(LIGHT_PROGRAM.reduce((sum, step) => sum + step.seconds, 0), 6);
    expect(LIGHT_CYCLE).toBeGreaterThan(10);
    expect(LIGHT_CYCLE).toBeLessThan(20);
    for (const step of LIGHT_PROGRAM) {
      expect(step.levels).toHaveLength(CIRCUITS);
      expect(step.seconds).toBeGreaterThan(FILAMENT * 4);
    }
  });

  it("flash: two halves of the lights take turns, four times round", () => {
    for (let i = 0; i < CHASE; i++) {
      expect(levels(middle(i)), `step ${i}`).toEqual(i % 2 ? [0, 1, 0, 1] : [1, 0, 1, 0]);
    }
  });

  it("chase: one circuit out at a time, each in turn, twice round", () => {
    const out = [];
    for (let i = CHASE; i < FILL; i++) {
      const now = levels(middle(i));
      expect(now.filter((level) => level === 0), `step ${i}`).toHaveLength(1);
      expect(now.filter((level) => level === 1), `step ${i}`).toHaveLength(CIRCUITS - 1);
      out.push(now.indexOf(0));
    }
    expect(out).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
  });

  it("fill: one circuit lights, then two, three, all, and they hold", () => {
    expect([FILL, FILL + 1, FILL + 2, FILL + 3].map((i) => lit(middle(i)))).toEqual([1, 2, 3, 4]);
    expect(LIGHT_PROGRAM[FILL + 3].seconds).toBeGreaterThan(LIGHT_PROGRAM[FILL].seconds * 2);
  });

  it("glow: all of them fade almost out together, then back up, smoothly", () => {
    const down = starts[GLOW];
    const bottom = starts[GLOW + 1];
    for (let t = down; t <= LIGHT_CYCLE; t += 0.1) {
      const now = levels(t);
      // together: every circuit at the same brightness
      expect(new Set(now.map((level) => level.toFixed(6))).size, `${t}s`).toBe(1);
    }
    expect(levelAt(0, bottom)).toBeCloseTo(0.12, 6);
    // smoothly: never more than a little change in a tenth of a second
    for (let t = down; t < LIGHT_CYCLE - 0.1; t += 0.1) {
      expect(Math.abs(levelAt(0, t + 0.1) - levelAt(0, t)), `${t}s`).toBeLessThan(0.1);
    }
    // and it ends as the flash begins, so the round has no seam
    expect(levels(LIGHT_CYCLE - 0.001).every((level) => level > 0.99)).toBe(true);
  });

  it("never lets the trees go dark", () => {
    for (const t of moments) {
      const now = levels(t);
      // a quarter of the bulbs lit, or all of them glowing low together
      expect(now.reduce((sum, level) => sum + level, 0), `${t}s`).toBeGreaterThanOrEqual(0.45);
      if (t < starts[GLOW] - FILAMENT) expect(lit(t), `${t}s`).toBeGreaterThanOrEqual(1);
    }
  });

  it("switches a bulb as a filament warms and cools, never in a hard cut", () => {
    for (const circuit of circuits) {
      const curve = circuitCurve(circuit);
      // no two points at one moment: a jump would be a cut
      for (let i = 1; i < curve.length; i++) {
        expect(curve[i][0], `circuit ${circuit} point ${i}`).toBeGreaterThan(curve[i - 1][0]);
        const rate = Math.abs(curve[i][1] - curve[i - 1][1]) / (curve[i][0] - curve[i - 1][0]);
        expect(rate, `circuit ${circuit} point ${i}`).toBeLessThanOrEqual(1 / FILAMENT + 1e-6);
      }
      // round: it ends where it began
      expect(curve[0]).toEqual([0, curve[curve.length - 1][1]]);
      expect(curve[curve.length - 1][0]).toBe(LIGHT_CYCLE);
    }
    // halfway through coming on, a bulb is half lit
    expect(levelAt(1, starts[1] + FILAMENT / 2)).toBeCloseTo(0.5, 6);
    expect(levelAt(0, starts[1] + FILAMENT / 2)).toBeCloseTo(0.5, 6);
  });

  it("blinks no bulb more than once a second (WCAG 2.3.1 allows three flashes)", () => {
    for (const circuit of circuits) {
      // the moments it crosses half-lit, over two rounds so the seam is counted
      const crossings: number[] = [];
      for (let t = 0.005; t < LIGHT_CYCLE * 2; t += 0.005) {
        if (levelAt(circuit, t - 0.005) > 0.5 !== levelAt(circuit, t) > 0.5) crossings.push(t);
      }
      expect(crossings.length, `circuit ${circuit}`).toBeGreaterThan(8);
      for (let i = 2; i < crossings.length; i++) {
        // a flash is a pair of changes: no three changes inside one second
        expect(crossings[i] - crossings[i - 2], `circuit ${circuit} at ${crossings[i]}s`).toBeGreaterThan(1);
      }
    }
  });

  it("gives every circuit a part in every step of the pattern but the last hold", () => {
    for (const circuit of circuits) {
      const changes = LIGHT_PROGRAM.filter((step, i) => step.levels[circuit] !== LIGHT_PROGRAM[(i + LIGHT_PROGRAM.length - 1) % LIGHT_PROGRAM.length].levels[circuit]);
      expect(changes.length, `circuit ${circuit}`).toBeGreaterThan(10);
    }
  });
});
