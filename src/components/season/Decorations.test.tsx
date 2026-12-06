/**
 * The Festive pieces of a landscape: drawn only with Festive on, laid out
 * for the box they fill, and laid out again when that box changes size.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Landscape } from "@/lib/season/scene/scenery";
import type { Season } from "@/lib/season/season";

const state = vi.hoisted(() => ({ season: "autumn" as Season, festive: true }));
vi.mock("@/lib/season/store", () => ({ useSeason: () => state.season, useFestive: () => state.festive }));
// the scene names what it was asked for, so the test can read it back
vi.mock("@/lib/season/scene/scene", () => ({
  drawScene: (season: string, _land: unknown, id: string, w: number, h: number) => `<i data-drawn="${season} ${id} ${w}x${h}"></i>`,
}));

import { Decorations } from "./Decorations";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LAND = {} as Landscape;
/** The box's size, as the layout would give it. */
const size = { w: 800, h: 450 };
/** The observers made, so a test can fire one. */
let observers: { fire: () => void; disconnected: boolean; watching: Element[] }[] = [];

let root: Root;
let host: HTMLDivElement;
const drawn = () => host.querySelector("[data-drawn]")?.getAttribute("data-drawn");

beforeEach(() => {
  state.season = "autumn";
  state.festive = true;
  size.w = 800;
  size.h = 450;
  observers = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      entry: (typeof observers)[number];
      constructor(fire: () => void) {
        this.entry = { fire, disconnected: false, watching: [] };
        observers.push(this.entry);
      }
      observe(el: Element) {
        this.entry.watching.push(el);
      }
      disconnect() {
        this.entry.disconnected = true;
      }
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => size.w);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => size.h);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("Decorations", () => {
  it("draws nothing with Festive off, and watches nothing", () => {
    state.festive = false;
    act(() => root.render(<Decorations land={LAND} id="hero" />));
    expect(host.innerHTML).toBe("");
    expect(observers).toHaveLength(0);
  });

  it("lays the season's pieces out for the box it fills, hidden from screen readers", () => {
    state.season = "spring";
    act(() => root.render(<Decorations land={LAND} id="hero" />));
    const scene = host.firstElementChild as HTMLElement;
    expect(scene.className).toBe("season-scene");
    expect(scene.dataset.scene).toBe("spring");
    expect(scene.getAttribute("aria-hidden")).toBe("true");
    expect(scene.querySelector(".season-scene-box")).not.toBeNull();
    expect(drawn()).toBe("spring hero 800x450");
    expect(observers[0].watching).toEqual([host.querySelector(".season-scene-box")]);
  });

  it("marks a landscape fixed to the screen", () => {
    act(() => root.render(<Decorations land={LAND} id="about" fixed />));
    expect(host.firstElementChild!.className).toBe("season-scene season-scene-fixed");
  });

  it("lays itself out again when its box or the window changes size", () => {
    act(() => root.render(<Decorations land={LAND} id="hero" />));
    size.w = 400;
    act(() => observers[0].fire());
    expect(drawn()).toBe("autumn hero 400x450");
    size.h = 300;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(drawn()).toBe("autumn hero 400x300");
  });

  it("stops watching when Festive goes off or it goes", () => {
    act(() => root.render(<Decorations land={LAND} id="hero" />));
    state.festive = false;
    act(() => root.render(<Decorations land={LAND} id="hero"/>));
    expect(observers[0].disconnected).toBe(true);
    expect(host.innerHTML).toBe("");
    size.w = 10;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(host.innerHTML).toBe("");
  });
});
