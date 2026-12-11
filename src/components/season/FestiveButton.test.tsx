/**
 * Festive's switch: a lightbulb in the bottom right-hand corner,
 * which pulses twice once the visitor has scrolled past the storybook.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

vi.mock("@/lib/analytics", () => ({ EVENTS: {}, track: vi.fn() }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, className, loading }: { src: string; alt: string; className?: string; loading?: "eager" | "lazy" }) => <img src={src} alt={alt} className={className} loading={loading} />,
}));

import { FestiveButton, scrolledPast } from "./FestiveButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const root = document.documentElement;
let reduced = false;
let mounted: Root | null = null;

/** The storybook, wherever the test puts its bottom edge. */
function storybook(bottom: number) {
  const book = document.body.appendChild(document.createElement("section"));
  book.setAttribute("data-festive-nudge", "");
  const at = { bottom };
  book.getBoundingClientRect = () => ({ bottom: at.bottom }) as DOMRect;
  return at;
}

function render() {
  const host = document.body.appendChild(document.createElement("div"));
  mounted = createRoot(host);
  act(() => mounted!.render(<FestiveButton words={DEFAULT_COPY} />));
  return host.querySelector<HTMLButtonElement>("[data-festive-button]")!;
}

/** Frames asked for, drawn when the test says the browser would draw them. */
let frames: FrameRequestCallback[] = [];
/** The visitor scrolls, and the browser draws the next frame. */
const scroll = () =>
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    const due = frames;
    frames = [];
    for (const frame of due) frame(0);
  });
const nudging = (button: HTMLElement) => button.hasAttribute("data-nudging");

beforeEach(() => {
  reduced = false;
  root.setAttribute("data-season", "winter");
  root.setAttribute("data-deco", "off");
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce"), media: query })) as typeof window.matchMedia;
  frames = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => frames.push(frame));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.innerHTML = "";
  window.localStorage.clear();
});

describe("the Festive lightbulb", () => {
  it("is a switch named Festive, the bulb its only picture, its tooltip the season's", () => {
    const button = render();
    expect(button.getAttribute("role")).toBe("switch");
    expect(button.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.festive"]);
    expect(button.title).toBe(DEFAULT_COPY["nav.season.festive.winter"]);
    expect(button.getAttribute("aria-checked")).toBe("false");
    const bulb = button.querySelector("img")!;
    expect(bulb.getAttribute("src")).toBe("/festive/lightbulb.png");
    expect(bulb.getAttribute("alt")).toBe("");
    // on the first screen, so never left to load when it nears it
    expect(bulb.getAttribute("loading")).toBe("eager");
    expect(button.textContent).toBe("");
  });

  it("turns Festive on with a burst of sparkles, and off again", () => {
    const button = render();
    act(() => button.click());
    expect(root.getAttribute("data-deco")).toBe("on");
    expect(button.getAttribute("aria-checked")).toBe("true");
    expect(button.querySelectorAll(".festive-sparks i").length).toBe(8);
    act(() => button.click());
    expect(root.getAttribute("data-deco")).toBe("off");
    expect(button.getAttribute("aria-checked")).toBe("false");
  });

  it("pulses once the visitor has scrolled past the storybook, and only then", () => {
    const book = storybook(600);
    const button = render();
    expect(nudging(button)).toBe(false);
    scroll();
    expect(nudging(button)).toBe(false);
    // the book's last line at the very top of the screen is past it
    book.bottom = 0;
    scroll();
    expect(nudging(button)).toBe(true);
    // its two pulses done, it rests
    act(() => {
      // jsdom has no AnimationEvent, and React listens for the name its
      // engine knows the event by
      for (const type of ["animationend", "webkitAnimationEnd"]) {
        const end = new Event(type, { bubbles: true });
        Object.defineProperty(end, "animationName", { value: "festive-nudge" });
        button.dispatchEvent(end);
      }
    });
    expect(nudging(button)).toBe(false);
  });

  it("pulses once a page: back up and down again, it stays still", () => {
    const book = storybook(-10);
    const button = render();
    scroll();
    expect(nudging(button)).toBe(true);
    act(() => button.click());
    expect(nudging(button)).toBe(false);
    act(() => button.click());
    book.bottom = 400;
    scroll();
    book.bottom = -10;
    scroll();
    expect(nudging(button)).toBe(false);
  });

  it("stays still when Festive is already on, with reduced motion, and on a page with no storybook", () => {
    storybook(-10);
    root.setAttribute("data-deco", "on");
    let button = render();
    scroll();
    expect(nudging(button)).toBe(false);
    act(() => mounted!.unmount());
    document.body.innerHTML = "";

    storybook(-10);
    root.setAttribute("data-deco", "off");
    reduced = true;
    button = render();
    scroll();
    expect(nudging(button)).toBe(false);
    act(() => mounted!.unmount());
    document.body.innerHTML = "";

    reduced = false;
    button = render();
    scroll();
    expect(nudging(button)).toBe(false);
  });
});

describe("scrolled past", () => {
  it("is the bottom edge at or above the top of the screen", () => {
    const at = (bottom: number) => ({ getBoundingClientRect: () => ({ bottom }) }) as Element;
    expect(scrolledPast(at(1))).toBe(false);
    expect(scrolledPast(at(0))).toBe(true);
    expect(scrolledPast(at(-300))).toBe(true);
  });
});
