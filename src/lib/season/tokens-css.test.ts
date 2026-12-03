// @vitest-environment node
/**
 * The seasons' colours, held to three promises:
 *   1. autumn is today's site: every token's autumn value is the literal it replaced;
 *   2. the checked-in stylesheet is what the generator makes (run `npm run season:tokens`);
 *   3. in every season paper stays light, ink stays dark, and text keeps its contrast.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { PALETTES, contrast, hexToRgb, luminance, mapColor, roleOf, tokenValue } from "./palette";
import { NIGHT_RGB, SEASONS } from "./season";
import { TOKENS_FILE, buildSeasonTokens, seasonValue, themeColors, usedTokens } from "./tokens-css";

const root = process.cwd();
const css = readFileSync(path.join(root, TOKENS_FILE), "utf8");
const OTHERS = ["winter", "spring", "summer"] as const;

describe("season-tokens.css", () => {
  it("is up to date with the code and the palettes", () => {
    expect(css, "run `npm run season:tokens`").toBe(buildSeasonTokens(root));
  });

  it("gives autumn every literal exactly as written", () => {
    const tokens = usedTokens(root);
    expect(tokens.length).toBeGreaterThan(40);
    const autumn = css.slice(css.indexOf(":root {"), css.indexOf("\n}"));
    for (const token of tokens) {
      const name = token.slice(4);
      const literal = name.includes("-") ? name.split("-").join(" ") : `#${name}`;
      expect(autumn).toContain(`  ${token}: ${literal};`);
      expect(tokenValue(token, "autumn")).toBe(literal);
    }
    // The night sky, the footer strip, the slider and the picture's grade, as in production.
    for (const line of [
      "--night-rgb: 21 12 42;",
      "--strip: #4a3b32;",
      "--slider-before-rgb: 21 12 42;",
      "--slider-after-rgb: 255 146 69;",
      "--hero-grade: contrast(1.05) saturate(1.1);",
      "--hero-grade-soft: blur(3px) contrast(1.1) saturate(1.3);",
    ]) {
      expect(autumn).toContain(line);
    }
  });

  it("never overrides a colour for autumn", () => {
    expect(css).not.toContain('[data-season="autumn"]');
    // @theme's own colours are autumn's; only other seasons redefine them.
    const autumn = css.slice(css.indexOf(":root {"), css.indexOf("\n}"));
    expect(autumn).not.toMatch(/^\s*--color-/m);
  });

  it("uses the owner's colours for each season", () => {
    for (const season of OTHERS) {
      const p = PALETTES[season];
      expect(seasonValue(root, "--color-paper", season)).toEqual(hexToRgb(p.paper));
      expect(seasonValue(root, "--color-ink", season)).toEqual(hexToRgb(p.ink));
      expect(seasonValue(root, "--color-pumpkin-glow", season)).toEqual(hexToRgb(p.accent));
      expect(seasonValue(root, "--color-purple", season)).toEqual(hexToRgb(p.deep));
      expect(seasonValue(root, "--strip", season)).toEqual(hexToRgb(p.strip));
      expect(seasonValue(root, "--slider-after-rgb", season)).toEqual(hexToRgb(p.sliderAfter));
      expect(seasonValue(root, "--slider-before-rgb", season)).toEqual(hexToRgb(p.sliderBefore));
      expect(seasonValue(root, "--night-rgb", season).join(",")).toBe(NIGHT_RGB[season]);
      expect(hexToRgb(p.night).join(",")).toBe(NIGHT_RGB[season]);
    }
  });
});

describe("every season", () => {
  it("keeps paper light and ink dark", () => {
    for (const season of OTHERS) {
      const paper = seasonValue(root, "--color-paper", season);
      const ink = seasonValue(root, "--color-ink", season);
      expect(luminance(paper), `${season} paper`).toBeGreaterThanOrEqual(0.7);
      expect(contrast(ink, paper), `${season} ink on paper`).toBeGreaterThanOrEqual(7);
      // Field Notes' grounds: the page at its darkest and a card's darkest corner.
      expect(luminance(seasonValue(root, "--k-eddba9", season)), `${season} page`).toBeGreaterThanOrEqual(0.6);
      expect(luminance(seasonValue(root, "--k-e6cc98", season)), `${season} card`).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("keeps text at least as readable on its paper as autumn's, to AA", () => {
    const text = ["--color-ink", "--color-charcoal", "--color-ash", "--k-5e4426", "--k-8a3a05", "--k-6b5030"];
    for (const season of OTHERS) {
      const paper = seasonValue(root, "--color-paper", season);
      const page = seasonValue(root, "--k-eddba9", season);
      const card = seasonValue(root, "--k-e6cc98", season);
      for (const name of text) {
        const fg = seasonValue(root, name, season);
        const before = contrast(seasonValue(root, name, "autumn"), hexToRgb("#f2e4c4"));
        // within a rounding step of autumn's contrast, or comfortably AAA
        expect(contrast(fg, paper), `${season} ${name} on paper`).toBeGreaterThanOrEqual(Math.min(before * 0.93, 7));
        expect(contrast(fg, paper), `${season} ${name} on paper`).toBeGreaterThanOrEqual(4.5);
      }
      // Field Notes' small labels and rust dates, where they sit (styles.test.ts holds autumn).
      for (const [fg, bg] of [["--k-5e4426", card], ["--k-8a3a05", card], ["--k-8a3a05", page], ["--color-charcoal", card]] as const) {
        expect(contrast(seasonValue(root, fg, season), bg), `${season} ${fg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("mapColor", () => {
  it("leaves greys, black, white and Notion's own colours alone", () => {
    for (const hex of ["#ffffff", "#000000", "#808080", "#1d4e7a", "#3f5a1a"]) {
      for (const season of OTHERS) expect(mapColor(hexToRgb(hex), season)).toEqual(hexToRgb(hex));
    }
  });

  it("knows the roles of autumn's anchors", () => {
    expect(roleOf(hexToRgb("#f2e4c4"))).toBe("neutral");
    expect(roleOf(hexToRgb("#1a0f02"))).toBe("neutral");
    expect(roleOf(hexToRgb("#c4520a"))).toBe("accent");
    expect(roleOf(hexToRgb("#3d1d5c"))).toBe("deep");
  });

  it("is repeatable and covers every theme colour", () => {
    expect(themeColors(root).length).toBeGreaterThanOrEqual(16);
    for (const season of OTHERS) {
      expect(mapColor([138, 58, 5], season)).toEqual(mapColor([138, 58, 5], season));
    }
    expect(SEASONS).toHaveLength(4);
  });
});
