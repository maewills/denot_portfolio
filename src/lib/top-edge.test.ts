/**
 * The top edge of the page on a desktop (top-edge.ts): a wheel turned
 * upwards at the very top is cancelled, so a trackpad pull there (macOS 27's
 * pull to refresh) cannot reload the page. Everything else is left alone.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { holdTopEdge } from "./top-edge";

let release: () => void = () => {};
let scrollY = 0;

beforeEach(() => {
  scrollY = 0;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
  document.body.innerHTML = `
    <main id="main"><p id="para">Words</p></main>
    <div id="panel" style="overflow-y: auto"><p id="inPanel">A case study</p></div>
    <div id="plain"><p id="inPlain">Not a scroller</p></div>`;
  release = holdTopEdge();
});

afterEach(() => {
  release();
  document.body.innerHTML = "";
});

/** A wheel turned over `id`: deltaY below 0 is up the page. Says whether it was cancelled. */
function wheel(id: string, init: WheelEventInit): boolean {
  const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init });
  document.getElementById(id)!.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("the top edge of the page, on a desktop", () => {
  it("cancels a pull down at the very top: the wheel turned upwards", () => {
    expect(wheel("para", { deltaY: -40 })).toBe(true);
    // A gesture's first event, before it moves either way, too: let through,
    // Chrome would let nothing after it be cancelled.
    expect(wheel("para", { deltaY: 0, deltaX: 0 })).toBe(true);
    // Mostly up, a little sideways.
    expect(wheel("para", { deltaY: -40, deltaX: 6 })).toBe(true);
  });

  it("leaves scrolling down the page alone", () => {
    expect(wheel("para", { deltaY: 40 })).toBe(false);
  });

  it("leaves a wheel turned upwards alone once the page is scrolled: there is room above", () => {
    scrollY = 300;
    expect(wheel("para", { deltaY: -40 })).toBe(false);
  });

  it("leaves sideways alone: two fingers across a trackpad are Back and Forward", () => {
    expect(wheel("para", { deltaY: 0, deltaX: -60 })).toBe(false);
    expect(wheel("para", { deltaY: -5, deltaX: 60 })).toBe(false);
  });

  it("leaves pinch zoom alone (a wheel with ctrl)", () => {
    expect(wheel("para", { deltaY: -40, ctrlKey: true })).toBe(false);
  });

  it("lets a panel of its own scroll up, and holds it once it is at its top", () => {
    const panel = document.getElementById("panel")!;
    panel.scrollTop = 120;
    expect(wheel("inPanel", { deltaY: -40 })).toBe(false);
    panel.scrollTop = 0;
    expect(wheel("inPanel", { deltaY: -40 })).toBe(true);
  });

  it("does not take an element that is not a scroller for one", () => {
    const plain = document.getElementById("plain")!;
    plain.scrollTop = 50; // jsdom keeps it, but nothing there scrolls
    expect(wheel("inPlain", { deltaY: -40 })).toBe(true);
  });

  it("leaves a wheel event that cannot be cancelled alone", () => {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: false, deltaY: -40 });
    document.getElementById("para")!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("lets go", () => {
    release();
    expect(wheel("para", { deltaY: -40 })).toBe(false);
  });
});
