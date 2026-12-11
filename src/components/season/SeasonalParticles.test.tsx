/**
 * What drifts across the home page: autumn's leaves, else the season's
 * pieces on one canvas, as many as the screen is wide for, drawn until the
 * drift is over, then no more frames asked for. Reduced motion draws nothing.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DRIFT_FADE_MS, SEED_DRIFT_MS } from "@/lib/season/scene/drift";
import type { Season } from "@/lib/season/season";

const state = vi.hoisted(() => ({ season: "winter" as Season, reduced: false }));
vi.mock("@/lib/season/store", () => ({ useSeason: () => state.season }));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => state.reduced }));
vi.mock("@/components/season/FallingLeaves", () => ({
  FallingLeaves: (props: Record<string, unknown>) => <i data-leaves={JSON.stringify(props)} />,
}));

import { PARTICLE_PROFILE, SeasonalParticles } from "./SeasonalParticles";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** A 2D context that counts the pieces drawn: one save() per piece on screen. */
const ctx = {
  saves: 0,
  save() {
    this.saves += 1;
  },
  restore() {},
  translate() {},
  rotate() {},
  scale() {},
  clearRect() {},
  setTransform() {},
  drawImage() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  stroke() {},
  ellipse() {},
  fill() {},
};

/** Frames asked for, run by hand. */
let frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;
let now = 0;
/** Draws the next frame `ms` after the last; false when none was asked for. */
const tick = (ms = 16) => {
  const [[id, draw] = []] = frames;
  if (!draw) return false;
  frames.delete(id!);
  now += ms;
  ctx.saves = 0;
  draw(now);
  return true;
};

let root: Root;
let host: HTMLDivElement;
const canvas = () => host.querySelector("canvas");

beforeEach(() => {
  state.season = "winter";
  state.reduced = false;
  frames = new Map();
  nextFrame = 1;
  now = 0;
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
    frames.set(nextFrame, draw);
    return nextFrame++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  window.innerWidth = 1024;
  window.innerHeight = 768;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const show = (isMobile = false) => act(() => root.render(<SeasonalParticles isMobile={isMobile} />));

describe("SeasonalParticles", () => {
  it("in autumn lets the leaves fall instead, half as many on a phone", () => {
    state.season = "autumn";
    show();
    const leaves = () => JSON.parse(host.querySelector("[data-leaves]")!.getAttribute("data-leaves")!);
    expect(leaves()).toEqual({ isFixed: true, count: 40, minSize: 24, maxSize: 82, zIndex: 12 });
    show(true);
    expect(leaves().count).toBe(20);
    expect(canvas()).toBeNull();
  });

  it("draws other seasons on one fixed canvas that takes no clicks and is hidden from screen readers", () => {
    for (const season of ["winter", "spring", "summer"] as const) {
      state.season = season;
      show();
      const c = canvas()!;
      expect(c.dataset.seasonParticles).toBe(season);
      expect(c.getAttribute("aria-hidden")).toBe("true");
      expect(c.style.position).toBe("fixed");
      expect(c.style.pointerEvents).toBe("none");
      expect(c.style.zIndex).toBe("12");
    }
  });

  it("drifts the season's number of pieces across a desktop, and half on a narrow screen", () => {
    for (const season of ["winter", "spring", "summer"] as const) {
      state.season = season;
      show();
      tick();
      expect(ctx.saves, season).toBe(PARTICLE_PROFILE[season].count);
      act(() => root.unmount());
      root = createRoot(host);
    }
    window.innerWidth = 600;
    state.season = "winter";
    show();
    tick();
    expect(ctx.saves).toBe(PARTICLE_PROFILE.winter.count / 2);
  });

  it("lets summer's seeds rise for their while, then stops drawing and says the drift is over", () => {
    state.season = "summer";
    show();
    let elapsed = 0;
    while (elapsed < SEED_DRIFT_MS - 100 && tick(100)) elapsed += 100;
    // fading by now, but still drawing
    expect(elapsed).toBeGreaterThan(SEED_DRIFT_MS - DRIFT_FADE_MS);
    expect(canvas()!.dataset.drift).toBeUndefined();
    expect(frames.size).toBe(1);
    tick(100);
    expect(frames.size).toBe(0);
    expect(canvas()!.dataset.drift).toBe("over");
  });

  it("does not count time with no frames drawn (a tab in the background)", () => {
    state.season = "summer";
    show();
    tick(60_000);
    expect(canvas()!.dataset.drift).toBeUndefined();
    expect(ctx.saves).toBe(PARTICLE_PROFILE.summer.count);
  });

  it("draws nothing for a visitor who asks for less motion", () => {
    state.reduced = true;
    show();
    expect(canvas()).not.toBeNull();
    expect(frames.size).toBe(0);
    expect(HTMLCanvasElement.prototype.getContext).not.toHaveBeenCalled();
  });

  it("stops asking for frames when it goes", () => {
    show();
    tick();
    expect(frames.size).toBe(1);
    act(() => root.unmount());
    expect(frames.size).toBe(0);
    root = createRoot(host);
  });
});
