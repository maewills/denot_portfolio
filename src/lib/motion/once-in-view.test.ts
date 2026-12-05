/**
 * @vitest-environment jsdom
 *
 * The first time a piece is on screen (once-in-view.ts): the book's corner
 * lift, and whatever use-seen.ts sets as it is reached.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { onceInView } from "./once-in-view";

type Entry = Partial<IntersectionObserverEntry>;
let fire: (entries: Entry[]) => void;
let options: IntersectionObserverInit | undefined;
const disconnect = vi.fn();
const observe = vi.fn();

beforeEach(() => {
  disconnect.mockClear();
  observe.mockClear();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: Entry[]) => void, init?: IntersectionObserverInit) {
        fire = callback;
        options = init;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("onceInView", () => {
  it("watches the element for the share asked for, and waits while it is off screen", () => {
    const el = document.createElement("div");
    const reached = vi.fn();
    onceInView(el, 0.6, reached);
    expect(observe).toHaveBeenCalledWith(el);
    expect(options?.threshold).toBe(0.6);
    fire([{ isIntersecting: false }]);
    expect(reached).not.toHaveBeenCalled();
    expect(disconnect).not.toHaveBeenCalled();
  });

  it("runs once when reached, and stops watching", () => {
    const reached = vi.fn();
    onceInView(document.createElement("div"), 0.5, reached);
    fire([{ isIntersecting: true }]);
    expect(reached).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("is not missed when the arrival comes in the same batch as the first, off screen, reading", () => {
    // scrolled to as the page loads: both entries are handed over together,
    // and nothing changes afterwards to be reported again
    const reached = vi.fn();
    onceInView(document.createElement("div"), 0.5, reached);
    fire([{ isIntersecting: false }, { isIntersecting: true }]);
    expect(reached).toHaveBeenCalledTimes(1);
  });

  it("stops waiting when told to", () => {
    const stop = onceInView(document.createElement("div"), 0.5, vi.fn());
    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("never runs, and does not fail, where there is no IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const reached = vi.fn();
    expect(() => onceInView(document.createElement("div"), 0.5, reached)()).not.toThrow();
    expect(reached).not.toHaveBeenCalled();
  });
});
