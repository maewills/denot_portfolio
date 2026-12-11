// @vitest-environment node
/**
 * The seasons' colours, held to four promises:
 *   1. autumn is today's site: every token's autumn value is the literal it replaced;
 *   2. the checked-in stylesheet is what the generator makes (run `npm run season:tokens`);
 *   3. in every season paper stays light, ink stays dark, and text keeps its contrast;
 *   4. a season's colours are its own: winter is one cold family, and the
 *      owner's accent and slider colour show as themselves, never as a
 *      lighter, pinker cousin.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  GHOST_UNDER_WORDS,
  LABEL_ALPHA,
  PALETTES,
  contrast,
  hexToRgb,
  luminance,
  mapColor,
  panelContrast,
  rgbToHex,
  rgbToLch,
  roleOf,
  sliderPanel,
  sliderVeil,
  tokenValue,
  underWords,
  type Rgb,
} from "./palette";
import { NIGHT_RGB, SEASONS, THEME_COLOR } from "../season";
import { allRules, rule, stylesheet } from "@/test/css";
import { TOKENS_FILE, buildSeasonTokens, seasonValue, themeColors, usedTokens } from "./tokens-css";

const root = process.cwd();
const css = readFileSync(path.join(root, TOKENS_FILE), "utf8");
/** Autumn's tokens: the sheet's :root, which every season starts from. */
const autumn = rule(stylesheet(TOKENS_FILE), ":root");
const OTHERS = ["winter", "spring", "summer"] as const;

describe("season-tokens.css", () => {
  it("is up to date with the code and the palettes", () => {
    expect(css, "run `npm run season:tokens`").toBe(buildSeasonTokens(root));
  });

  it("gives autumn every literal exactly as written", () => {
    const tokens = usedTokens(root);
    expect(tokens.length).toBeGreaterThan(40);
    for (const token of tokens) {
      const name = token.slice(4);
      const literal = name.includes("-") ? name.split("-").join(" ") : `#${name}`;
      expect(autumn[token], token).toBe(literal);
      expect(tokenValue(token, "autumn")).toBe(literal);
    }
    // The night sky, the footer strip, the slider and the picture's grade, as in production.
    expect(autumn).toMatchObject({
      "--night-rgb": "21 12 42",
      "--strip": "#4a3b32",
      "--slider-before-rgb": "21 12 42",
      "--slider-after-rgb": "255 146 69",
      "--hero-grade": "contrast(1.05) saturate(1.1)",
      "--hero-grade-soft": "blur(3px) contrast(1.1) saturate(1.3)",
      // the slider's words and the wash behind them: exactly as they were written
      "--slider-ink": "black",
      "--slider-title": "var(--k-2c1810)",
      "--slider-mark-rgb": "var(--k-26-15-2)",
      "--slider-label-rgb": "var(--slider-before-rgb)",
      "--slider-veil-rgb": "var(--k-246-150-84)",
      "--k-246-150-84": "246 150 84",
    });
  });

  it("never overrides a colour for autumn", () => {
    expect(allRules(stylesheet(TOKENS_FILE)).filter(({ selector }) => selector.includes('[data-season="autumn"]'))).toEqual([]);
    // @theme's own colours are autumn's; only other seasons redefine them.
    expect(Object.keys(autumn).filter((name) => name.startsWith("--color-"))).toEqual([]);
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

/** How far apart two colours look: OKLab distance, x100 (1 is about the least the eye sees). */
function oklabDistance(a: Rgb, b: Rgb): number {
  const lab = (rgb: Rgb) => {
    const { l, c, h } = rgbToLch(rgb);
    return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  };
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100;
}

/** The slider panel's colours in a season, as the stylesheet sets them. */
function slider(season: (typeof SEASONS)[number]) {
  if (season === "autumn") {
    // autumn's are the :root defaults, each a token or the slider's other colour
    return {
      panel: seasonValue(root, "--slider-after-rgb", season),
      veil: seasonValue(root, "--k-246-150-84", season),
      paper: seasonValue(root, "--color-paper", season),
      words: [0, 0, 0] as Rgb,
      title: seasonValue(root, "--k-2c1810", season),
      label: seasonValue(root, "--slider-before-rgb", season),
    };
  }
  return {
    panel: seasonValue(root, "--slider-after-rgb", season),
    veil: seasonValue(root, "--slider-veil-rgb", season),
    // the ghost of the world's letters on the panel is drawn in the paper's colour
    paper: seasonValue(root, "--color-paper", season),
    words: seasonValue(root, "--slider-ink", season),
    title: seasonValue(root, "--slider-title", season),
    label: seasonValue(root, "--slider-label-rgb", season),
  };
}

describe("a season's own colours", () => {
  it("make winter one cold family, with nothing aged or warm on the page", () => {
    const p = PALETTES.winter;
    const cold = (rgb: Rgb) => {
      const { c, h } = rgbToLch(rgb);
      return c < 0.012 || (h >= 180 && h <= 270);
    };
    // the paper, the ink, the nav bar and the night share one blue-grey hue
    const hues = [p.paper, p.ink, p.nav, p.night].map((hex) => rgbToLch(hexToRgb(hex)).h);
    for (const h of hues) expect(h, "a cold hue").toBeGreaterThanOrEqual(200);
    expect(Math.max(...hues) - Math.min(...hues), "one family").toBeLessThanOrEqual(30);
    // every paper, brown and gold of autumn's becomes cold in winter
    const neutrals = [
      ...usedTokens(root).filter((token) => {
        const name = token.slice(4);
        return roleOf(name.includes("-") ? (name.split("-").map(Number) as Rgb) : hexToRgb(name)) === "neutral";
      }),
      ...themeColors(root).filter(([, hex]) => roleOf(hexToRgb(hex)) === "neutral").map(([name]) => name),
    ];
    expect(neutrals.length).toBeGreaterThan(40);
    for (const name of neutrals) expect(cold(seasonValue(root, name, "winter")), `${name} in winter`).toBe(true);
    // and the illustrations are graded cold, not sepia-warm
    expect(p.grade).toMatch(/hue-rotate\(1[5-9]\d|2[0-1]\d/);
  });

  it("make autumn's accent the season's own accent, exactly", () => {
    for (const season of OTHERS) {
      const want = hexToRgb(PALETTES[season].accent);
      const got = seasonValue(root, "--k-240-120-32", season);
      got.forEach((v, i) => expect(Math.abs(v - want[i]), `${season} accent`).toBeLessThanOrEqual(1));
    }
  });

  it("paint the browser's bars, the canvas and the nav bar one colour", () => {
    for (const season of OTHERS) {
      expect(THEME_COLOR[season], season).toBe(PALETTES[season].nav.toUpperCase());
      expect(seasonValue(root, "--nav-bg", season)).toEqual(hexToRgb(PALETTES[season].nav));
    }
    expect(rule(stylesheet("src/app/globals.css"), "html")["background-color"]).toBe("var(--nav-bg)");
  });

  it("treat a warm white as paper, and leave greys and the wax seal alone", () => {
    expect(roleOf(hexToRgb("#f1ece6"))).toBe("neutral");
    expect(roleOf(hexToRgb("#fffdf6"))).toBe("neutral");
    expect(roleOf(hexToRgb("#f5eded"))).toBe("other"); // a pale pink, not paper
    expect(roleOf(hexToRgb("#f1f1f1"))).toBe("other");
    expect(tokenValue("--k-f1ece6", "autumn")).toBe("#f1ece6");
  });
});

describe("the slider's panel", () => {
  it("shows the owner's colour under the words, never a lighter, pinker wash", () => {
    for (const season of ["spring", "summer"] as const) {
      const { panel, veil, paper } = slider(season);
      expect(panel).toEqual(hexToRgb(PALETTES[season].sliderAfter));
      // the panel is solid, so the wash under the words is the colour itself
      expect(veil, `${season} wash`).toEqual(panel);
      // and a ghost letter across it only just shows: the colour still
      const [, ghosted] = underWords(veil, paper);
      expect(oklabDistance(ghosted, panel), `${season} under a ghost letter`).toBeLessThan(5);
    }
    // winter's snow words need its red deepened: the same red, only deeper
    const { panel, veil } = slider("winter");
    expect(panel).toEqual(hexToRgb(PALETTES.winter.sliderAfter));
    expect(veil).toEqual(sliderVeil(PALETTES.winter));
    expect(Math.abs(rgbToLch(veil).h - rgbToLch(panel).h)).toBeLessThanOrEqual(3);
    expect(luminance(veil)).toBeLessThan(luminance(panel));
  });

  it("matches what sliderPanel works out for every season but autumn", () => {
    for (const season of OTHERS) {
      const want = sliderPanel(season);
      const got = slider(season);
      expect(got.veil, season).toEqual(want.veil);
      expect(got.words, season).toEqual(want.ink);
      expect(got.title, season).toEqual(want.title);
      expect(got.label, season).toEqual(want.label);
      expect(seasonValue(root, "--slider-mark-rgb", season), season).toEqual(want.mark);
    }
  });

  it("reads to AA in every season, every word of it, ghost letters and all", () => {
    for (const season of SEASONS) {
      const { veil, paper, words, title, label } = slider(season);
      expect(panelContrast(words, 1, veil, paper), `${season} words`).toBeGreaterThanOrEqual(4.5);
      expect(panelContrast(title, 1, veil, paper), `${season} title`).toBeGreaterThanOrEqual(4.5);
      expect(panelContrast(label, LABEL_ALPHA, veil, paper), `${season} label`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("weighs the ghost letters under the words at the strength the stylesheet draws them", () => {
    const after = rule(stylesheet("src/components/home/BeforeAfterSlider.module.css"), ".after");
    expect(Number(after["--ghost-under"])).toBe(GHOST_UNDER_WORDS);
    // the lighter of the two is what a light word has to read on
    const { veil, paper } = slider("winter");
    const [plain, ghosted] = underWords(veil, paper);
    expect(plain).toEqual(veil);
    expect(luminance(ghosted)).toBeGreaterThan(luminance(plain));
  });

  it("keeps each word in its season's colour, darkened only as far as it needs", () => {
    for (const season of ["spring", "summer"] as const) {
      const { veil, paper, title, label } = slider(season);
      const cases = [
        { name: "title", got: title, from: mapColor([44, 24, 16], season), alpha: 1 },
        { name: "label", got: label, from: hexToRgb(PALETTES[season].sliderBefore), alpha: LABEL_ALPHA },
      ];
      for (const { name, got, from, alpha } of cases) {
        const what = `${season} ${name}`;
        expect(Math.abs(rgbToLch(got).h - rgbToLch(from).h), what).toBeLessThanOrEqual(6);
        expect(luminance(got), what).toBeLessThanOrEqual(luminance(from));
        // untouched when it read already; otherwise only just past AA
        if (panelContrast(from, alpha, veil, paper) >= 4.55) expect(got, what).toEqual(from);
        else expect(panelContrast(got, alpha, veil, paper), what).toBeLessThan(4.8);
      }
    }
    // spring's label is its ink, darkened: #374636 alone would read 3.1:1
    expect(rgbToHex(slider("spring").label)).not.toBe(PALETTES.spring.sliderBefore.toLowerCase());
  });

  it("draws winter's words and ornaments all in its snow", () => {
    const snow = hexToRgb(PALETTES.winter.sliderInk!);
    const { words, title, label } = slider("winter");
    for (const rgb of [words, title, label, seasonValue(root, "--slider-mark-rgb", "winter")]) expect(rgb).toEqual(snow);
  });
});
