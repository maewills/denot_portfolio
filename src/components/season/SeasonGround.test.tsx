/**
 * The drawn ground of the seasons with no illustrations of their own:
 * one per such season, in the seasons' order, drawn in that season's ink.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PALETTES } from "@/lib/season/tokens/palette";

const ground = vi.hoisted(() => ({ art: {} as Record<string, unknown> }));
vi.mock("@/lib/season/scene/ground", () => ({
  get GROUND_ART() {
    return ground.art;
  },
  drawGround: (season: string, ink: string) => `<svg data-drawn="${season}" data-ink="${ink}"></svg>`,
}));

import { SeasonGround } from "./SeasonGround";

const grounds = () => {
  const doc = new DOMParser().parseFromString(`<body>${renderToStaticMarkup(<SeasonGround />)}</body>`, "text/html");
  return [...doc.querySelectorAll<HTMLElement>(".season-ground")];
};

beforeEach(() => {
  ground.art = {};
});

describe("SeasonGround", () => {
  it("draws winter's, spring's and summer's ground, in their own ink, hidden from screen readers", () => {
    const drawn = grounds();
    expect(drawn.map((g) => g.dataset.ground)).toEqual(["winter", "spring", "summer"]);
    for (const g of drawn) {
      const season = g.dataset.ground as keyof typeof PALETTES;
      expect(g.getAttribute("aria-hidden")).toBe("true");
      expect(g.tagName).toBe("DIV");
      const svg = g.querySelector("svg")!;
      expect(svg.getAttribute("data-drawn")).toBe(season);
      expect(svg.getAttribute("data-ink")).toBe(PALETTES[season].ink);
    }
  });

  it("leaves out a season the owner has illustrated (the Footer draws that)", () => {
    ground.art = { spring: { main: "/x.webp" } };
    expect(grounds().map((g) => g.dataset.ground)).toEqual(["winter", "summer"]);
    ground.art = { winter: {}, spring: {}, summer: {} };
    expect(grounds()).toEqual([]);
  });
});
