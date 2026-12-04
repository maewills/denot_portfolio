/**
 * The hooks more than one component leans on: whether the window is as
 * narrow as a phone's (use-is-mobile.ts), and a piece of the opening that
 * shows, fades and is taken away (use-fade-away.ts).
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFadeAway, type FadeAway } from "./use-fade-away";
import { MOBILE_BELOW, isMobileWidth, useIsMobile } from "./use-is-mobile";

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

describe("useFadeAway", () => {
  const SLOW: FadeAway = { after: 1500, transition: "opacity 2s linear", goneAfter: 2100 };
  const QUICK: FadeAway = { after: 800, transition: "opacity 0.5s ease-out", goneAfter: 600, hideAtOnce: true };

  function Piece({ fade }: { fade: FadeAway }) {
    const ref = useRef<HTMLDivElement>(null);
    return useFadeAway(ref, fade) ? <div ref={ref} id="piece" /> : null;
  }
  const piece = () => container.querySelector<HTMLElement>("#piece");

  it("shows, starts to go after its wait, and is taken away once it has gone", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={SLOW} />));
    act(() => vi.advanceTimersByTime(1499));
    expect(piece()!.style.opacity).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(piece()!.style.opacity).toBe("0");
    expect(piece()!.style.transition).toBe("opacity 2s linear");
    // still seen through while it fades
    expect(piece()!.style.visibility).toBe("");
    act(() => vi.advanceTimersByTime(2099));
    expect(piece()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(piece()).toBeNull();
  });

  it("hides at once where it is asked to", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={QUICK} />));
    act(() => vi.advanceTimersByTime(800));
    expect(piece()!.style.visibility).toBe("hidden");
    act(() => vi.advanceTimersByTime(600));
    expect(piece()).toBeNull();
  });

  it("leaves nothing running when it is taken away early", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={SLOW} />));
    act(() => vi.advanceTimersByTime(1600));
    act(() => root.render(null));
    expect(vi.getTimerCount()).toBe(0);
  });
});
