/**
 * Summer's glow over the foot of the page (GroundGlow.tsx, docs/seasons.md):
 * it is drawn in front of the page and of the nav, so it measures where the
 * words above it are and keeps its light clear of them, and never rises so
 * high it could be behind the nav's bar. The browser's layout is stood in for
 * here: every box is given.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GroundGlow } from "./GroundGlow";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Rect = { left: number; right: number; top: number; bottom: number };
const rect = ({ left, right, top, bottom }: Rect) => ({ left, right, top, bottom, x: left, y: top, width: right - left, height: bottom - top, toJSON: () => ({}) }) as DOMRect;

/** The boxes the page has, by element, and the lines each element's own text runs to. */
let boxes: Map<Element, Rect>;
let lines: Map<Element, Rect[]>;
let host: HTMLDivElement;
let root: Root;
let words: HTMLParagraphElement;
const originalRangeRects = Range.prototype.getClientRects;

beforeEach(() => {
  boxes = new Map();
  lines = new Map();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return rect(boxes.get(this) ?? { left: 0, right: 0, top: 0, bottom: 0 });
  });
  Range.prototype.getClientRects = function (this: Range) {
    const parent = this.startContainer.parentElement!;
    return (lines.get(parent) ?? []).map(rect) as unknown as DOMRectList;
  };
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
    draw(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 900, configurable: true });

  // the nav's bar, the words that must stay clear (and an ornament among
  // them, which need not), then the foot of the page
  document.body.innerHTML = `
    <div data-ground-ceiling></div>
    <div data-ground-clear>
      <p>Denot is where that kind of work gets built.</p>
      <span aria-hidden="true">IN</span>
    </div>
    <div id="host"></div>`;
  boxes.set(document.querySelector("[data-ground-ceiling]")!, { left: 0, right: 1440, top: 0, bottom: 64 });
  words = document.querySelector("p")!;
  const ornament = document.querySelector("span")!;
  boxes.set(words, { left: 32, right: 596, top: 520, bottom: 560 });
  lines.set(words, [{ left: 32, right: 596, top: 520, bottom: 560 }]);
  boxes.set(ornament, { left: 32, right: 1400, top: 600, bottom: 650 });
  lines.set(ornament, [{ left: 32, right: 1400, top: 600, bottom: 650 }]);
  host = document.querySelector("#host")!;
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  Range.prototype.getClientRects = originalRangeRects;
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

/** Draws the glow, its box where the page lays it out. */
function draw(box: Rect = { left: 0, right: 1440, top: 400, bottom: 668 }) {
  vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLDivElement) {
    return rect(this.classList.contains("season-ground-glow") ? box : (boxes.get(this) ?? { left: 0, right: 0, top: 0, bottom: 0 }));
  });
  act(() => root.render(<GroundGlow bottom={40} height="268px" />));
  return host.querySelector<HTMLDivElement>(".season-ground-glow")!;
}

describe("GroundGlow", () => {
  it("is a light only, placed as it is given, hidden from screen readers", () => {
    const glow = draw();
    expect(glow.style.bottom).toBe("40px");
    expect(glow.style.height).toBe("268px");
    expect(glow.getAttribute("aria-hidden")).toBe("true");
  });

  it("keeps its light clear of the words reaching into it: across them, it rises only to their lowest line", () => {
    const glow = draw();
    expect(glow.hasAttribute("data-clear")).toBe(true);
    expect(glow.style.getPropertyValue("--clear-left")).toBe("32px");
    expect(glow.style.getPropertyValue("--clear-right")).toBe("596px");
    // from its foot at 668 to the words' at 560; the ornament below them does not count
    expect(glow.style.getPropertyValue("--clear-height")).toBe("108px");
  });

  it("never rises so high it could be behind the nav's bar, scrolled to the foot", () => {
    // the page no taller than the window: the foot stays at 668, the bar ends at 64, 8 px clear
    expect(draw().style.getPropertyValue("--glow-max")).toBe("596px");
  });

  it("measures again when the window changes, and lets the light rise freely once the words are clear of it", () => {
    const glow = draw();
    boxes.set(words, { left: 32, right: 596, top: 260, bottom: 300 });
    lines.set(words, [{ left: 32, right: 596, top: 260, bottom: 300 }]);
    act(() => void window.dispatchEvent(new Event("resize")));
    expect(glow.hasAttribute("data-clear")).toBe(false);
  });

  it("out of season, when it is not drawn, keeps clear of nothing", () => {
    const glow = draw({ left: 0, right: 0, top: 0, bottom: 0 });
    expect(glow.hasAttribute("data-clear")).toBe(false);
  });
});
