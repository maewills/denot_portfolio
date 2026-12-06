/**
 * A change of season that the night takes on always lands: at full dark, or,
 * if the night goes first, there and then. A newer change made in the dusk
 * of an older one is the one that lands.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/gsap", () => ({ ScrollTrigger: { refresh: vi.fn() } }));

import { SEASON_NIGHT_EVENT, type NightDetail } from "@/lib/season/store";
import { SeasonNight } from "./SeasonNight";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Every animation the night ran, to be finished by hand. */
let animations: { finish: () => void; cancelled: boolean }[] = [];
let root: Root;

beforeEach(() => {
  animations = [];
  HTMLElement.prototype.animate = function () {
    const a = { onfinish: null as null | (() => void), cancelled: false, cancel: () => void (a.cancelled = true), finish: () => a.onfinish?.() };
    animations.push(a);
    return a as unknown as Animation;
  };
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<SeasonNight />));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
  delete (HTMLElement.prototype as { animate?: unknown }).animate;
});

/** A change of season asking for the night; whether the night took it on. */
function night(season: NightDetail["season"], restart = false) {
  const swap = vi.fn();
  const event = new CustomEvent<NightDetail>(SEASON_NIGHT_EVENT, { detail: { swap, season, restart }, cancelable: true });
  act(() => void window.dispatchEvent(event));
  return { swap, taken: event.defaultPrevented };
}

describe("SeasonNight", () => {
  it("takes the change on and makes it at full dark, once", () => {
    const { swap, taken } = night("winter");
    expect(taken).toBe(true);
    expect(swap).not.toHaveBeenCalled();
    act(() => animations[0].finish());
    expect(swap).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
    expect(swap).toHaveBeenCalledTimes(1);
    root = createRoot(document.body.appendChild(document.createElement("div")));
  });

  it("gone in the dusk, makes the change there and then", () => {
    const { swap } = night("winter");
    act(() => root.unmount());
    expect(animations[0].cancelled).toBe(true);
    expect(swap).toHaveBeenCalledTimes(1);
    root = createRoot(document.body.appendChild(document.createElement("div")));
  });

  it("a newer change in an older one's dusk is the one made", () => {
    const older = night("winter");
    const newer = night("spring");
    expect(animations[0].cancelled).toBe(true);
    act(() => animations[1].finish());
    expect(newer.swap).toHaveBeenCalledTimes(1);
    expect(older.swap).not.toHaveBeenCalled();
  });

  it("starting the page again, falls to the restart night and puts the page's pieces away with the day; in place, leaves them be", () => {
    const sky = () => document.querySelector(".season-night")!;
    night("winter", true);
    expect(document.documentElement.dataset.night).toBe("restart");
    expect(sky().hasAttribute("data-restart")).toBe(true);
    night("spring");
    expect(document.documentElement.dataset.night).toBeUndefined();
    expect(sky().hasAttribute("data-restart")).toBe(false);
  });
});
