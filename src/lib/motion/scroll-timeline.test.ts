import { afterEach, describe, expect, it, vi } from "vitest";

import { pageScrollTimeline } from "./scroll-timeline";

/** A browser with scroll-driven animations, whose animations report their range end as `rangeEnd` does. */
function browserWith(rangeEnd: unknown, { throws = false } = {}) {
  const made: unknown[] = [];
  class ScrollTimeline {
    constructor(options: unknown) {
      if (throws) throw new TypeError("no scroll timelines here");
      made.push(options);
    }
  }
  vi.stubGlobal("ScrollTimeline", ScrollTimeline);
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ rangeEnd, cancel }));
  Object.defineProperty(Element.prototype, "animate", { value: animate, configurable: true, writable: true });
  return { made, animate, cancel };
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
});

describe("the page's scroll as an animation's clock", () => {
  it("is not there where the browser has no scroll timelines (and in jsdom): script moves things instead", () => {
    expect(pageScrollTimeline()).toBeNull();
  });

  it("follows the page's own scroll, down the page, where the browser understands a range over part of it", () => {
    const { made, animate, cancel } = browserWith({ rangeName: "normal", offset: { value: 100, unit: "px", toString: () => "100px" } });
    const timeline = pageScrollTimeline();
    expect(timeline).not.toBeNull();
    expect(made).toEqual([{ source: document.documentElement, axis: "block" }]);
    // the probe asked for the first 100 px of scrolling, and was put away
    expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ timeline, rangeStart: "0px", rangeEnd: "100px" }));
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("takes a range end given back as plain text too", () => {
    browserWith("100px");
    expect(pageScrollTimeline()).not.toBeNull();
  });

  it("is refused where a range would be ignored and the animation spread over the whole page", () => {
    browserWith({ rangeName: "normal", offset: { toString: () => "100%" } });
    expect(pageScrollTimeline()).toBeNull();
    browserWith(undefined);
    expect(pageScrollTimeline()).toBeNull();
  });

  it("is refused, not thrown, where making one fails", () => {
    browserWith("100px", { throws: true });
    expect(pageScrollTimeline()).toBeNull();
  });
});
