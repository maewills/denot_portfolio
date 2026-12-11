/**
 * The hooks more than one component leans on to ask about the visitor's
 * browser: whether the window is as narrow as a phone's (use-is-mobile.ts),
 * and the visitor's ask for less motion (use-reduced-motion.ts).
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOBILE_BELOW, isMobileWidth, useIsMobile } from "./use-is-mobile";
import { REDUCED_MOTION, prefersReducedMotion } from "./reduced-motion";
import { useReducedMotion } from "./use-reduced-motion";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const desktop = window.innerWidth;

const resizeTo = (width: number) =>
  act(() => {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    window.dispatchEvent(new Event("resize"));
  });

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  Object.defineProperty(window, "innerWidth", { value: desktop, configurable: true });
  vi.useRealTimers();
});

describe("useIsMobile", () => {
  const Probe = () => <p>{useIsMobile() ? "phone" : "desktop"}</p>;

  it("draws the desktop on the server, whatever the window", () => {
    Object.defineProperty(window, "innerWidth", { value: 390, configurable: true });
    expect(renderToStaticMarkup(<Probe />)).toBe("<p>desktop</p>");
  });

  it("is a phone below the breakpoint and a desktop from it up, through resizes", () => {
    Object.defineProperty(window, "innerWidth", { value: MOBILE_BELOW - 1, configurable: true });
    act(() => root.render(<Probe />));
    expect(container.textContent).toBe("phone");
    expect(isMobileWidth()).toBe(true);
    resizeTo(MOBILE_BELOW);
    expect(container.textContent).toBe("desktop");
    expect(isMobileWidth()).toBe(false);
    resizeTo(320);
    expect(container.textContent).toBe("phone");
  });

  it("stops listening once it is gone", () => {
    const removed = vi.spyOn(window, "removeEventListener");
    act(() => root.render(<Probe />));
    act(() => root.render(null));
    expect(removed.mock.calls.some(([type]) => type === "resize")).toBe(true);
  });
});

/** A stand-in for the browser's media query for less motion, flipped at will. */
function stubReducedMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: reduce,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", (q: string) => (q === REDUCED_MOTION ? query : { matches: false, addEventListener() {}, removeEventListener() {} }));
  return {
    listeners,
    set: (value: boolean) =>
      act(() => {
        query.matches = value;
        for (const fn of listeners) fn();
      }),
  };
}

describe("useReducedMotion", () => {
  const Probe = () => <p>{useReducedMotion() ? "still" : "moving"}</p>;
  afterEach(() => vi.unstubAllGlobals());

  it("moves on the server, whatever the visitor asks", () => {
    stubReducedMotion(true);
    expect(renderToStaticMarkup(<Probe />)).toBe("<p>moving</p>");
  });

  it("follows the visitor's ask, now and as they change it, and stops listening once gone", () => {
    const media = stubReducedMotion(true);
    expect(prefersReducedMotion()).toBe(true);
    act(() => root.render(<Probe />));
    expect(container.textContent).toBe("still");
    media.set(false);
    expect(container.textContent).toBe("moving");
    act(() => root.unmount());
    expect(media.listeners.size).toBe(0);
    root = createRoot(container);
  });

  it("moves where the browser cannot say", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(prefersReducedMotion()).toBe(false);
  });
});
