/**
 * The stars are random, so the server must draw none and the browser draws
 * them once hydrated, with no hydration mismatch. Then they fade and are removed.
 */
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TwinklingStars } from "./TwinklingStars";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root | undefined;
let recoverable: unknown[];
let consoleErrors: string[];

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement("div");
  document.body.append(container);
  recoverable = [];
  consoleErrors = [];
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const message = args.map(String).join(" ");
    // Vitest doesn't compile styled-jsx, so React sees <style jsx> as a plain attribute.
    const isStyledJsxNotice = message.includes("non-boolean attribute") && args.includes("jsx");
    if (!isStyledJsxNotice) consoleErrors.push(message);
  });
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  vi.useRealTimers();
  expect(consoleErrors).toEqual([]);
});

function hydrate() {
  container.innerHTML = renderToString(<TwinklingStars />);
  act(() => {
    root = hydrateRoot(container, <TwinklingStars />, { onRecoverableError: (e) => recoverable.push(e) });
  });
}

const starStyles = () => [...container.querySelectorAll<HTMLElement>(".star")].map((s) => s.style.cssText);
/** What a test waiting for the stars to go looks for (e2e/support/visitor.ts, `starsGone`). */
const MARK = "[data-opening-stars]";

describe("TwinklingStars", () => {
  it("draws no stars on the server", () => {
    expect(renderToString(<TwinklingStars />)).not.toContain('class="star');
  });

  it("draws 60 stars once hydrated, without a mismatch", () => {
    hydrate();
    expect(container.querySelectorAll(".star")).toHaveLength(60);
    expect(recoverable).toEqual([]);
  });

  it("keeps the same stars when it re-renders", () => {
    hydrate();
    const before = starStyles();
    act(() => root!.render(<TwinklingStars />));
    expect(starStyles()).toEqual(before);
  });

  it("fades out after 800ms and is removed 600ms later", () => {
    hydrate();
    const overlay = container.firstElementChild as HTMLElement;
    act(() => vi.advanceTimersByTime(800));
    expect(overlay.style.opacity).toBe("0");
    expect(container.querySelector(".star")).not.toBeNull();
    act(() => vi.advanceTimersByTime(600));
    expect(container.querySelector(".star")).toBeNull();
  });

  it("is marked for as long as it is in the page: as the server draws it, while it fades, and not once removed", () => {
    const drawn = document.createElement("div");
    drawn.innerHTML = renderToString(<TwinklingStars />);
    // the layer itself, with its wash, before any star is drawn
    expect(drawn.querySelector(MARK)).toBe(drawn.firstElementChild);
    expect(drawn.querySelector(".star")).toBeNull();

    hydrate();
    expect(container.querySelector(MARK)).toBe(container.firstElementChild);
    act(() => vi.advanceTimersByTime(800 + 599));
    expect(container.querySelector(MARK)).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector(MARK)).toBeNull();
    expect(container.childElementCount).toBe(0);
  });
});
