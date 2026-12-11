/**
 * The picker's invite: while it is due, once the opening is over and the
 * cookie banner answered, it steps through the seasons once, counted, and
 * is then still. Never with reduced motion, never in a tab no one is looking
 * at, and never once the visitor has found the picker for themselves.
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AFTER_BANNER_MS } from "@/lib/season/bookmark-stay";
import { INVITE_AFTER_MS, INVITE_STEP_MS, INVITE_STEPS } from "@/lib/season/picker";

const s = vi.hoisted(() => ({
  due: true,
  dueWith: [] as boolean[],
  reduced: false,
  consent: "granted" as string,
  invited: 0,
  found: 0,
}));
vi.mock("@/lib/season/storage", () => ({
  inviteDue: (bookmarkHere: boolean) => {
    s.dueWith.push(bookmarkHere);
    return s.due;
  },
  markInvited: () => void (s.invited += 1),
  markPickerFound: () => void (s.found += 1),
}));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => s.reduced }));
vi.mock("@/lib/analytics", () => ({ CONSENT_CLOSED_EVENT: "consent-closed", readConsent: () => s.consent }));

import { useSeasonInvite } from "./use-season-invite";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
let hidden = false;
let drawn = true;

function Picker({ bookmarkHere = false }: { bookmarkHere?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const step = useSeasonInvite(ref, bookmarkHere);
  return <div ref={ref} data-picker="" data-step={step ?? "none"} />;
}

const mount = (bookmarkHere = false) => act(() => root.render(<Picker bookmarkHere={bookmarkHere} />));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const picker = () => host.querySelector<HTMLElement>("[data-picker]")!;
const step = () => picker().dataset.step;
/** Every step the invite showed, sampled at the middle of each. */
function playThrough(): string[] {
  const seen: string[] = [];
  for (let n = 0; n < INVITE_STEPS; n++) {
    wait(n === 0 ? INVITE_STEP_MS / 2 : INVITE_STEP_MS);
    seen.push(step()!);
  }
  wait(INVITE_STEP_MS);
  seen.push(step()!);
  return seen;
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(s, { due: true, dueWith: [], reduced: false, consent: "granted", invited: 0, found: 0 });
  hidden = false;
  drawn = true;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(() => (drawn ? [{}] : []) as unknown as DOMRectList);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useSeasonInvite", () => {
  it("waits for the opening, then steps through the four seasons once, counted, and is still", () => {
    mount();
    expect(step()).toBe("none");
    wait(INVITE_AFTER_MS - 1);
    expect(step()).toBe("none");
    expect(s.invited).toBe(0);
    wait(1);
    expect(s.invited).toBe(1);
    expect(playThrough()).toEqual(["0", "1", "2", "3", "none"]);
    wait(60_000);
    expect(step()).toBe("none");
    expect(s.invited).toBe(1);
  });

  it("asks whether it is due with whether the bookmark can drop on this page, as it mounts and again as it plays", () => {
    mount(true);
    wait(INVITE_AFTER_MS);
    expect(s.dueWith).toEqual([true, true]);
  });

  it("never plays while it is not due", () => {
    s.due = false;
    mount();
    wait(INVITE_AFTER_MS + INVITE_STEPS * INVITE_STEP_MS + 1000);
    expect(step()).toBe("none");
    expect(s.invited).toBe(0);
  });

  it("does not play if, by the time it would, it is due no more (the season changed meanwhile)", () => {
    mount();
    s.due = false;
    wait(INVITE_AFTER_MS + 1000);
    expect(step()).toBe("none");
    expect(s.invited).toBe(0);
  });

  it("never plays with reduced motion", () => {
    s.reduced = true;
    mount();
    wait(INVITE_AFTER_MS + 2000);
    expect(step()).toBe("none");
    expect(s.invited).toBe(0);
  });

  it("does not play where the picker is not drawn", () => {
    drawn = false;
    mount();
    wait(INVITE_AFTER_MS + 2000);
    expect(step()).toBe("none");
    expect(s.invited).toBe(0);
  });

  it("waits for the cookie banner to be answered", () => {
    s.consent = "unset";
    mount();
    wait(INVITE_AFTER_MS + 10_000);
    expect(s.invited).toBe(0);
    act(() => window.dispatchEvent(new Event("consent-closed")));
    wait(AFTER_BANNER_MS - 1);
    expect(s.invited).toBe(0);
    wait(1);
    expect(s.invited).toBe(1);
    expect(playThrough()).toEqual(["0", "1", "2", "3", "none"]);
  });

  it("waits, in a tab no one is looking at, for the visitor to come back to it", () => {
    hidden = true;
    mount();
    wait(INVITE_AFTER_MS + 5000);
    expect(s.invited).toBe(0);
    // hidden again (another change of visibility): still waiting
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(s.invited).toBe(0);
    hidden = false;
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(s.invited).toBe(1);
    expect(playThrough()).toEqual(["0", "1", "2", "3", "none"]);
  });

  for (const type of ["pointerenter", "pointerdown", "focusin"]) {
    it(`never plays for a visitor who finds the picker first (${type}), and marks it found`, () => {
      mount();
      wait(1000);
      act(() => picker().dispatchEvent(new Event(type, { bubbles: type !== "pointerenter" })));
      expect(s.found).toBe(1);
      wait(INVITE_AFTER_MS + 2000);
      expect(step()).toBe("none");
      expect(s.invited).toBe(0);
    });
  }

  it("stops at once, wherever it has got to, when the visitor finds the picker as it plays", () => {
    mount();
    wait(INVITE_AFTER_MS + INVITE_STEP_MS + 10);
    expect(step()).toBe("1");
    act(() => picker().dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(step()).toBe("none");
    expect(s.found).toBe(1);
    wait(INVITE_STEPS * INVITE_STEP_MS);
    expect(step()).toBe("none");
    expect(s.invited).toBe(1);
  });

  it("stops when the page goes, wherever it has got to", () => {
    mount();
    wait(INVITE_AFTER_MS - 10);
    act(() => root.unmount());
    root = createRoot(host);
    wait(10_000);
    expect(s.invited).toBe(0);
  });
});
