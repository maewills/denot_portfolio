/** Autumn's bat hangs only in autumn, only with Festive on. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SEASONS, type Season } from "@/lib/season/season";
import { BAT_ART } from "@/lib/season/scene/scenery";

const state = vi.hoisted(() => ({ season: "autumn" as Season, festive: true }));
vi.mock("@/lib/season/store", () => ({ useSeason: () => state.season, useFestive: () => state.festive }));

import { FestiveBat } from "./FestiveBat";

const draw = (season: Season, festive: boolean) => {
  state.season = season;
  state.festive = festive;
  return renderToStaticMarkup(<FestiveBat />);
};

describe("FestiveBat", () => {
  it("hangs in autumn with Festive on: the bat's picture at its own size, hidden from screen readers", () => {
    const doc = new DOMParser().parseFromString(draw("autumn", true), "text/html");
    const bat = doc.querySelector(".season-bat")!;
    expect(bat.getAttribute("aria-hidden")).toBe("true");
    const img = bat.querySelector("img")!;
    expect(img.getAttribute("src")).toBe(BAT_ART.src);
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("width")).toBe(String(BAT_ART.width));
    expect(img.getAttribute("height")).toBe(String(BAT_ART.height));
  });

  it("is not there with Festive off, or in any other season", () => {
    expect(draw("autumn", false)).toBe("");
    for (const season of SEASONS.filter((s) => s !== "autumn")) {
      expect(draw(season, true), season).toBe("");
      expect(draw(season, false), season).toBe("");
    }
  });
});
