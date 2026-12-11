/**
 * The wait before the season bookmark comes: while it is due (bookmarkDue:
 * once per browser, the seasons not yet on, a season outside that is not
 * autumn), after the opening and the cookie banner, a leaf flies to the
 * picker, which pulses, and then the bookmark arrives. Without a picker, a leaf, Web Animations or
 * with reduced motion, it simply arrives. Leaving the page stops it.
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AFTER_BANNER_MS, PING_BEFORE_MS, PROMPT_AFTER_MS, REDUCED_AFTER_MS } from "@/lib/season/bookmark-stay";
import type { Clasp } from "./use-leaf-arrival";

const s = vi.hoisted(() => ({
  due: true,
  reduced: false,
  consent: "granted" as string,
  animates: true,
  flight: null as null | { onfinish: (() => void) | null; cancel: ReturnType<typeof vi.fn> },
  flown: [] as { leaf: HTMLElement; to: DOMRect }[],
}));
vi.mock("@/lib/season/storage", () => ({ bookmarkDue: () => s.due }));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => s.reduced }));
vi.mock("@/lib/analytics", () => ({ CONSENT_CLOSED_EVENT: "consent-closed", readConsent: () => s.consent }));
vi.mock("./bookmark-motion", () => ({
  canAnimate: () => s.animates,
  flyLeaf: (leaf: HTMLElement, to: DOMRect) => {
    s.flown.push({ leaf, to });
    s.flight = { onfinish: null, cancel: vi.fn() };
    return s.flight;
  },
}));

import { useLeafArrival } from "./use-leaf-arrival";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
let arrive: ReturnType<typeof vi.fn>;
let picker: HTMLElement;
let clasp: Clasp;
const RECT = { left: 10, top: 20, width: 30, height: 40 } as DOMRect;

function Bookmark({ place, onArrive, withLeaf = true }: { place: () => Clasp; onArrive: () => void; withLeaf?: boolean }) {
  const leaf = useRef<HTMLSpanElement>(null);
  useLeafArrival(leaf, place, onArrive);
  return withLeaf ? <span ref={leaf} data-leaf="" /> : null;
}

const mount = (withLeaf = true) => act(() => root.render(<Bookmark place={() => clasp} onArrive={arrive} withLeaf={withLeaf} />));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(s, { due: true, reduced: false, consent: "granted", animates: true, flight: null, flown: [] });
  arrive = vi.fn();
  picker = document.createElement("div");
  clasp = { picker, rect: RECT };
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("useLeafArrival", () => {
  it("waits for the opening, flies the leaf to the picker, pulses it, then the bookmark arrives", () => {
    mount();
    wait(PROMPT_AFTER_MS - 1);
    expect(s.flown).toHaveLength(0);
    wait(1);
    expect(s.flown).toEqual([{ leaf: host.querySelector("[data-leaf]"), to: RECT }]);
    expect(arrive).not.toHaveBeenCalled();
    act(() => s.flight!.onfinish!());
    expect(picker.classList.contains("season-ping")).toBe(true);
    wait(PING_BEFORE_MS - 1);
    expect(arrive).not.toHaveBeenCalled();
    wait(1);
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(picker.classList.contains("season-ping")).toBe(true);
    wait(2400 - PING_BEFORE_MS);
    expect(picker.classList.contains("season-ping")).toBe(false);
  });

  it("never comes when it is not due: asked already, the seasons on, or autumn outside", () => {
    s.due = false;
    mount();
    wait(60_000);
    expect(arrive).not.toHaveBeenCalled();
    expect(s.flown).toHaveLength(0);
  });

  it("does not come if it stops being due while it waits (the picker used meanwhile)", () => {
    mount();
    s.due = false;
    wait(PROMPT_AFTER_MS);
    expect(arrive).not.toHaveBeenCalled();
    expect(s.flown).toHaveLength(0);
  });

  it("with reduced motion, comes sooner and with no flight", () => {
    s.reduced = true;
    mount();
    wait(REDUCED_AFTER_MS);
    expect(arrive).toHaveBeenCalledTimes(1);
    expect(s.flown).toHaveLength(0);
  });

  it("with no picker shown, no leaf, or no Web Animations, arrives with no flight", () => {
    for (const lacking of ["picker", "leaf", "animation"] as const) {
      arrive = vi.fn();
      clasp = lacking === "picker" ? null : { picker, rect: RECT };
      s.animates = lacking !== "animation";
      mount(lacking !== "leaf");
      wait(PROMPT_AFTER_MS);
      expect(arrive, lacking).toHaveBeenCalledTimes(1);
      expect(s.flown, lacking).toHaveLength(0);
      act(() => root.unmount());
      root = createRoot(host);
    }
  });

  it("while the cookie banner is up, waits for it to be answered, then a little more", () => {
    s.consent = "unset";
    mount();
    wait(PROMPT_AFTER_MS + 30_000);
    expect(s.flown).toHaveLength(0);
    act(() => {
      window.dispatchEvent(new Event("consent-closed"));
    });
    wait(AFTER_BANNER_MS - 1);
    expect(s.flown).toHaveLength(0);
    wait(1);
    expect(s.flown).toHaveLength(1);
  });

  it("stops wherever it has got to when the page goes: the flight cancelled, the pulse stopped, no arrival", () => {
    mount();
    wait(PROMPT_AFTER_MS);
    act(() => s.flight!.onfinish!());
    act(() => root.unmount());
    expect(s.flight!.cancel).toHaveBeenCalledTimes(1);
    expect(picker.classList.contains("season-ping")).toBe(false);
    wait(5000);
    expect(arrive).not.toHaveBeenCalled();
    root = createRoot(host);
  });

  it("stops listening for the banner when the page goes before it is answered", () => {
    s.consent = "unset";
    mount();
    wait(PROMPT_AFTER_MS);
    act(() => root.unmount());
    window.dispatchEvent(new Event("consent-closed"));
    wait(AFTER_BANNER_MS);
    expect(s.flown).toHaveLength(0);
    root = createRoot(host);
  });

  it("calls the latest place and arrive it was handed", () => {
    s.reduced = true;
    mount();
    const later = vi.fn();
    act(() => root.render(<Bookmark place={() => null} onArrive={later} />));
    wait(REDUCED_AFTER_MS);
    expect(arrive).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledTimes(1);
  });
});
