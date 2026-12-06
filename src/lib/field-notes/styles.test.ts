// @vitest-environment node
/**
 * Field Notes' colours, read from globals.css itself, held to WCAG AA (4.5:1)
 * against the darkest paper each sits on: the page, the cards' parchment and
 * the code block.
 */
import postcss from "postcss";
import { describe, expect, it } from "vitest";

import { allRules, rule, section, stylesheet } from "@/test/css";
import { SEASONS } from "../season/season";
import { seasonValue } from "../season/tokens/tokens-css";
import { CODE_GROUND, FIELD_NOTES_CODE, SEASONED_CODE } from "./highlight";
import { NOTION_COLOR_CLASSES } from "./notion-colors";

const css = stylesheet("src/app/globals.css");
const HEADING = "─── Field Notes";
const fieldNotes = section(css, HEADING);

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** The grounds text sits on: the page's paper at its darkest (the bottom of
 *  its gradient), the card's darkest corner, and the code block. */
const PAGE = "#eddba9";
const CARD = "#e6cc98";

/** A class's colour, and its background's, in the Field Notes section. */
const colorOf = (cls: string) => rule(fieldNotes, `.${cls}`).color;
const backgroundOf = (cls: string) => rule(fieldNotes, `.${cls}`)["background-color"];

describe("Field Notes' styles", () => {
  it("are all new: nothing above the Field Notes section uses their names", () => {
    const heading = css.nodes.findIndex((node) => node.type === "comment" && node.text.startsWith(HEADING));
    const before = allRules(postcss.root({ nodes: css.nodes.slice(0, heading).map((node) => node.clone()) }));
    expect(before.filter(({ selector }) => /\.(fn|n)-[a-z]/.test(selector))).toEqual([]);
  });

  it("define every Notion colour class the renderer can make", () => {
    for (const cls of NOTION_COLOR_CLASSES) expect(() => rule(fieldNotes, `.${cls}`), cls).not.toThrow();
  });

  it("keep Notion's text colours readable on the page and on their own highlight", () => {
    for (const c of ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]) {
      const fg = colorOf(`n-c-${c}`)!;
      const bg = backgroundOf(`n-bg-${c}`)!;
      expect(contrast(fg, PAGE), `n-c-${c} on the page`).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#1a0f02", bg), `ink on n-bg-${c}`).toBeGreaterThanOrEqual(7);
    }
  });

  it("keep tags readable on the darkest corner of a card", () => {
    for (const c of ["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]) {
      expect(contrast(colorOf(`n-tag-${c}`)!, CARD), `n-tag-${c}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keep the small labels readable where they sit", () => {
    // meta lines, back links, captions: the darker ash, and the date's rust
    for (const [fg, bg] of [
      ["#5e4426", CARD],
      ["#8a3a05", CARD],
      ["#5e4426", CODE_GROUND],
      ["#2c1d0a", CARD],
      ["#8a3a05", PAGE],
    ]) {
      expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keep every colour in the code theme readable on the code block, in every season", () => {
    const colours = (FIELD_NOTES_CODE.settings ?? []).map((s) => s.settings?.foreground).filter((c): c is string => Boolean(c));
    expect(colours.length).toBeGreaterThan(5);
    for (const fg of colours) expect(contrast(fg, CODE_GROUND), fg).toBeGreaterThanOrEqual(5);
    // the block's paper is the ground's season token; its autumn value is CODE_GROUND
    expect(SEASONED_CODE[CODE_GROUND]).toBe("var(--k-efe0bb)");
    expect(allRules(fieldNotes).some(({ declarations }) => declarations.background === SEASONED_CODE[CODE_GROUND])).toBe(true);
    // in each season: the seasoned paper, ink and comments, and the syntax colours as they are
    const hex = ([r, g, b]: number[]) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
    for (const season of SEASONS) {
      const inSeason = (c: string) => {
        const token = SEASONED_CODE[c.toLowerCase()];
        return token ? hex(seasonValue(process.cwd(), token.slice(4, -1), season)) : c;
      };
      const ground = inSeason(CODE_GROUND);
      for (const fg of colours) expect(contrast(inSeason(fg), ground), `${season} ${fg}`).toBeGreaterThanOrEqual(5);
    }
  });
});
