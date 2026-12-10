/**
 * @vitest-environment jsdom
 *
 * A list read to the visitor one line at a time (use-reading-pace.ts): the
 * home page's "Denot builds" list.
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READING_PACE, useReadingPace } from "./use-reading-pace";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Watch = { fire: (isIntersecting: boolean) => void; options?: IntersectionObserverInit; disconnect: ReturnType<typeof vi.fn>; observed: Element[] };
let watches: Watch[] = [];
let resizes: { fire: () => void; disconnect: ReturnType<typeof vi.fn>; observed: Element[] }[] = [];
let reduced = false;

/** Five lines, each 40px tall with 20px between them: the list is 280px. */
const LINE = 40;
const GAP = 20;

function List({ lines, pace }: { lines: number; pace?: number }) {
  const list = useRef<HTMLUListElement>(null);
  useReadingPace(list, pace);
  return (
    <ul ref={list} id="list">
      {Array.from({ length: lines }, (_, i) => (
        <li key={i}>
          <span>Line {i + 1}</span>
        </li>
      ))}
    </ul>
  );
}

let container: HTMLDivElement;
let root: Root;
const list = () => container.querySelector<HTMLElement>("#list")!;
const lines = () => [...list().querySelectorAll("li")];
const read = () => lines().map((li) => li.dataset.read);
const thread = () => list().style.getPropertyValue("--thread");
const mount = (lines = 5, pace?: number) => act(() => root.render(<List lines={lines} pace={pace} />));
const onScreen = (yes = true) => act(() => watches[0].fire(yes));
const tick = (ms = READING_PACE) => act(() => vi.advanceTimersByTime(ms));
const pointer = (type: string, el: Element) => act(() => el.dispatchEvent(new Event(type, { bubbles: type === "pointerover" })));

beforeEach(() => {
  vi.useFakeTimers();
  watches = [];
  resizes = [];
  reduced = false;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      watch: Watch;
      constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void, options?: IntersectionObserverInit) {
        this.watch = { fire: (isIntersecting) => callback([{ isIntersecting }]), options, disconnect: vi.fn(), observed: [] };
        watches.push(this.watch);
      }
      observe(el: Element) {
        this.watch.observed.push(el);
      }
      disconnect() {
        this.watch.disconnect();
      }
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      watch: (typeof resizes)[number];
      constructor(callback: () => void) {
        this.watch = { fire: callback, disconnect: vi.fn(), observed: [] };
        resizes.push(this.watch);
      }
      observe(el: Element) {
        this.watch.observed.push(el);
      }
      disconnect() {
        this.watch.disconnect();
      }
    },
  );
  // jsdom lays nothing out: each line is LINE tall, GAP below the last
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => LINE });
  Object.defineProperty(HTMLElement.prototype, "offsetTop", {
    configurable: true,
    get(this: HTMLElement) {
      return [...(this.parentElement?.children ?? [])].indexOf(this) * (LINE + GAP);
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      const n = this.children.length;
      return n * LINE + (n - 1) * GAP;
    },
  });
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce") })) as unknown as typeof window.matchMedia;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  for (const key of ["offsetHeight", "offsetTop", "clientHeight"]) delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
});

describe("useReadingPace", () => {
  it("reads the first line from the moment script runs, the thread at its foot", () => {
    mount();
    expect(list().hasAttribute("data-pace")).toBe(true);
    expect(read()).toEqual(["now", "next", "next", "next", "next"]);
    expect(thread()).toBe(String(Math.round((LINE / 280) * 10000) / 10000));
    expect(watches[0].observed).toEqual([list()]);
    expect(watches[0].options?.threshold).toBe(0.35);
  });

  it("waits until the list is on screen before it goes on", () => {
    mount();
    tick(READING_PACE * 3);
    expect(read()[0]).toBe("now");
    onScreen();
    tick(READING_PACE - 1);
    expect(read()[0]).toBe("now");
    tick(1);
    expect(read()).toEqual(["past", "now", "next", "next", "next"]);
    expect(thread()).toBe(String(Math.round(((LINE + GAP + LINE) / 280) * 10000) / 10000));
  });

  it("goes on a line at a time to the last, with the thread to the foot of the list, and back to the first", () => {
    mount();
    onScreen();
    tick(READING_PACE * 4);
    expect(read()).toEqual(["past", "past", "past", "past", "now"]);
    expect(thread()).toBe("1");
    tick();
    expect(read()).toEqual(["now", "next", "next", "next", "next"]);
  });

  it("keeps the pace asked for", () => {
    mount(5, 1000);
    onScreen();
    tick(1000);
    expect(read()[1]).toBe("now");
  });

  it("stops off screen, and goes on from where it was when back", () => {
    mount();
    onScreen();
    tick();
    onScreen(false);
    tick(READING_PACE * 3);
    expect(read()[1]).toBe("now");
    onScreen();
    tick();
    expect(read()[2]).toBe("now");
  });

  it("does not go on while the tab is hidden", () => {
    mount();
    onScreen();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    tick(READING_PACE * 2);
    expect(read()[0]).toBe("now");
    hidden.mockRestore();
    tick();
    expect(read()[1]).toBe("now");
  });

  it("reads a line under the pointer at once and holds it there until the pointer leaves the list", () => {
    mount();
    onScreen();
    pointer("pointerover", lines()[3].querySelector("span")!);
    expect(read()).toEqual(["past", "past", "past", "now", "next"]);
    expect(thread()).toBe(String(Math.round(((3 * (LINE + GAP) + LINE) / 280) * 10000) / 10000));
    tick(READING_PACE * 3);
    expect(read()[3]).toBe("now");
    pointer("pointerleave", list());
    tick();
    expect(read()[4]).toBe("now");
  });

  it("measures the thread again when the list changes size", () => {
    mount();
    expect(resizes[0].observed).toEqual([list()]);
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => LINE * 2 });
    act(() => resizes[0].fire());
    expect(thread()).toBe(String(Math.round(((LINE * 2) / 280) * 10000) / 10000));
  });

  it("with reduced motion sets nothing: every line is in full ink, with the whole thread", () => {
    reduced = true;
    mount();
    expect(list().hasAttribute("data-pace")).toBe(false);
    expect(read()).toEqual(Array(5).fill(undefined));
    expect(thread()).toBe("");
    expect(watches).toHaveLength(0);
  });

  it("with no IntersectionObserver sets nothing", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    mount();
    expect(list().hasAttribute("data-pace")).toBe(false);
  });

  it("with one line sets nothing: there is nothing to read past", () => {
    mount(1);
    expect(list().hasAttribute("data-pace")).toBe(false);
    expect(read()).toEqual([undefined]);
  });

  it("works where there is no ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    mount();
    onScreen();
    tick();
    expect(read()[1]).toBe("now");
  });

  it("leaves the list as drawn when it is taken away, and stops", () => {
    mount();
    onScreen();
    const el = list();
    const all = lines();
    act(() => root.render(null));
    expect(el.hasAttribute("data-pace")).toBe(false);
    expect(el.style.getPropertyValue("--thread")).toBe("");
    expect(all.map((li) => li.dataset.read)).toEqual(Array(5).fill(undefined));
    expect(watches[0].disconnect).toHaveBeenCalled();
    expect(resizes[0].disconnect).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
