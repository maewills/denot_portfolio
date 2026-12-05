/**
 * @vitest-environment jsdom
 *
 * A ring of ink where a press came down (ripple.ts), on the link-in-bio
 * page's buttons and the footer's marks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dropRipple } from "./ripple";

function host() {
  const el = document.createElement("a");
  el.getBoundingClientRect = () => ({ left: 100, top: 200, width: 44, height: 40, right: 144, bottom: 240, x: 100, y: 200, toJSON: () => ({}) });
  document.body.appendChild(el);
  return el;
}

describe("dropRipple", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("drops a ring centred on the press, a little over twice the host's longer side, hidden from screen readers", () => {
    const el = host();
    const ring = dropRipple(el, { clientX: 110, clientY: 230 }, "footer-ripple");
    expect(ring.parentElement).toBe(el);
    expect(ring.className).toBe("footer-ripple");
    expect(ring.getAttribute("aria-hidden")).toBe("true");
    const size = 44 * 2.2;
    expect(parseFloat(ring.style.width)).toBeCloseTo(size);
    expect(parseFloat(ring.style.height)).toBeCloseTo(size);
    expect(parseFloat(ring.style.left)).toBeCloseTo(10 - size / 2);
    expect(parseFloat(ring.style.top)).toBeCloseTo(30 - size / 2);
  });

  it("goes when its animation ends", () => {
    const el = host();
    const ring = dropRipple(el, { clientX: 0, clientY: 0 }, "bio-ripple");
    ring.dispatchEvent(new Event("animationend"));
    expect(el.children).toHaveLength(0);
  });

  it("goes after its life even if the animation never ends, and each press drops its own", () => {
    const el = host();
    dropRipple(el, { clientX: 0, clientY: 0 }, "bio-ripple", 500);
    vi.advanceTimersByTime(300);
    dropRipple(el, { clientX: 5, clientY: 5 }, "bio-ripple", 500);
    expect(el.children).toHaveLength(2);
    vi.advanceTimersByTime(200);
    expect(el.children).toHaveLength(1);
    vi.advanceTimersByTime(300);
    expect(el.children).toHaveLength(0);
  });
});
