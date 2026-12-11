/**
 * The ground along the foot of the page: autumn's leaf piles straddling the
 * footer's edge (more and smaller on a desktop, with scattered leaves), and
 * each illustrated season's ground in the same places.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GROUND_ART, GROUND_ART_SEASONS, GROUND_LAYER, PILE_STRIP, groundArtSrc } from "@/lib/season/scene/ground";

const screen = vi.hoisted(() => ({ mobile: false }));
vi.mock("@/lib/browser/use-is-mobile", () => ({ useIsMobile: () => screen.mobile }));
vi.mock("@/components/season/GroundGlow", () => ({
  GroundGlow: ({ bottom, height }: { bottom: number; height: string }) => <i data-glow={`${bottom} ${height}`} />,
}));

import { headOf, preloadedImages } from "@/test/head";
import { Footer } from "./Footer";

const draw = (mobile: boolean) => {
  screen.mobile = mobile;
  return new DOMParser().parseFromString(renderToStaticMarkup(<Footer />), "text/html").querySelector("footer")!;
};
const imgs = (el: Element, selector = "img") => [...el.querySelectorAll<HTMLImageElement>(selector)];
const autumn = (footer: Element) => footer.querySelector(".season-autumn-ground")!;
const season = (footer: Element, name: string) => footer.querySelector<HTMLElement>(`.season-ground-art[data-ground="${name}"]`)!;

beforeEach(() => {
  screen.mobile = false;
});

describe("Footer", () => {
  it("is the ground the leaf pile stands on, not the page's footer landmark (the strip under it is: UnderLeafSection.tsx)", () => {
    expect(draw(false).getAttribute("role")).toBe("presentation");
  });

  it("is a zero-height anchor on the ground's layer, the strip reaching up over the section above", () => {
    for (const mobile of [false, true]) {
      const footer = draw(mobile);
      expect(footer.style.height).toBe("0px");
      expect(footer.style.zIndex).toBe(String(GROUND_LAYER));
      const strip = PILE_STRIP[mobile ? "mobile" : "desktop"];
      const container = footer.firstElementChild as HTMLElement;
      expect(container.getAttribute("aria-hidden")).toBe("true");
      expect(container.style.height).toBe(`${strip.height}px`);
      expect(container.style.top).toBe(`${strip.overFooter - strip.height}px`);
    }
  });

  it("piles autumn's leaves: nine with six scattered leaves on a desktop, five and none on a phone", () => {
    const desktop = imgs(autumn(draw(false)));
    expect(desktop.filter((i) => i.getAttribute("src")!.startsWith("/seasons/autumn/pile-"))).toHaveLength(9);
    expect(desktop.filter((i) => /^\/seasons\/autumn\/leaf-\d+\.webp$/.test(i.getAttribute("src")!))).toHaveLength(6);
    const phone = imgs(autumn(draw(true)));
    expect(phone).toHaveLength(5);
    expect(phone.every((i) => i.getAttribute("src")!.startsWith("/seasons/autumn/pile-"))).toBe(true);
    for (const img of [...desktop, ...phone]) expect(img.getAttribute("alt")).toBe("");
  });

  it("fetches autumn's piles up front but low, so none is preloaded in the head ahead of the page's styles and scripts", () => {
    for (const mobile of [false, true]) {
      const piles = imgs(autumn(draw(mobile))).filter((i) => i.getAttribute("src")!.startsWith("/seasons/autumn/pile-"));
      expect(piles.length).toBeGreaterThan(0);
      for (const pile of piles) {
        expect(pile.getAttribute("fetchpriority")).toBe("low");
        expect(pile.getAttribute("loading")).toBeNull();
      }
      screen.mobile = mobile;
      expect(preloadedImages(headOf(<Footer />)).filter((src) => src.includes("pile-"))).toEqual([]);
    }
  });

  it("mirrors the piles marked to be, and lets a little of the page through them", () => {
    const piles = imgs(autumn(draw(false))).slice(0, 9);
    expect(piles.map((p) => p.style.transform === "scaleX(-1)")).toEqual([false, false, true, false, true, false, true, false, true]);
    expect(Number(piles[0].style.opacity)).toBeCloseTo(0.85);
  });

  it("draws each illustrated season's ground, in the seasons' order", () => {
    const footer = draw(false);
    expect([...footer.querySelectorAll<HTMLElement>(".season-ground-art")].map((g) => g.dataset.ground)).toEqual(GROUND_ART_SEASONS.map(([s]) => s));
  });

  it("puts a season's own piles where autumn's are, solid where its art says so", () => {
    for (const mobile of [false, true]) {
      const footer = draw(mobile);
      for (const [name, art] of GROUND_ART_SEASONS) {
        const piles = imgs(season(footer, name), ".season-ground-piles img");
        if (!art.main) {
          expect(piles, name).toHaveLength(0);
          continue;
        }
        const autumnPiles = imgs(autumn(footer)).filter((i) => i.getAttribute("src")!.startsWith("/seasons/autumn/pile-"));
        expect(piles.map((p) => p.getAttribute("src"))).toEqual(autumnPiles.map((p, i) => groundArtSrc(name, p.getAttribute("src")!, i)));
        expect(piles.map((p) => p.style.left)).toEqual(autumnPiles.map((p) => p.style.left));
        if (art.solid) for (const p of piles) expect(p.style.opacity).toBe("1");
      }
    }
  });

  it("stands summer's clocks and tufts in the grass, with its glow, for the screen it is on", () => {
    const summer = GROUND_ART.summer!;
    for (const mobile of [false, true]) {
      const width = mobile ? "mobile" : "desktop";
      const ground = season(draw(mobile), "summer");
      const standing = imgs(ground, ".season-ground-standing");
      expect(standing.map((i) => i.getAttribute("src"))).toEqual(summer.standing![width].map((s) => s.src));
      expect(imgs(ground, ".season-ground-behind")).toHaveLength(summer.behind![width].length);
      expect(imgs(ground, ".season-ground-front")).toHaveLength(summer.front![width].length);
      expect(ground.style.getPropertyValue("--glow-halo")).toBe(summer.glow![width].halo);
      expect(ground.querySelector("[data-glow]")!.getAttribute("data-glow")).toBe(`${PILE_STRIP[width].overFooter} ${summer.glow![width].height}`);
      // a clock leans about its foot, then is mirrored
      const first = summer.standing![width][0];
      const expected = [first.tilt && `rotate(${first.tilt}deg)`, first.flip && "scaleX(-1)"].filter(Boolean).join(" ");
      expect(standing[0].style.transform).toBe(expected);
      expect(standing[0].style.transformOrigin).toBe("50% 100%");
    }
  });

  it("gives a season with no glow no halo", () => {
    const spring = season(draw(false), "spring");
    expect(spring.style.getPropertyValue("--glow-halo")).toBe("");
    expect(spring.querySelector("[data-glow]")).toBeNull();
  });
});
