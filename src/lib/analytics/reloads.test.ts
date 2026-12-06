/**
 * Why a page was reloaded (reloads.ts): the page that goes leaves how it
 * went, with analytics accepted; the page that comes by a reload says it,
 * once (page_reloaded). Who asked for the reload, and whether it could have
 * been the visitor's own hands.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const analytics = vi.hoisted(() => ({ accepted: true }));

vi.mock("./index", () => ({
  EVENTS: { pageReloaded: "page_reloaded" },
  canTrack: () => analytics.accepted,
  track: vi.fn(),
}));

import { forgetHeldForTests } from "@/lib/safe-storage";
import { track } from "./index";
import type { LeavingWatch } from "./leaving";
import { LEFT_KEY, RELOADED_WITHIN_MS, writeLeftToStorage, trackReload, watchReloads, type Left } from "./reloads";

const NOW = new Date("2026-12-04T19:06:48Z").getTime();
let loadedAs: string | undefined;
let stop: (() => void) | null = null;

/** A watch that saw the browser take a page nobody was touching. */
const sawNothing: LeavingWatch = {
  read: () => ({ left_by: "browser", pulled_down: false }),
  hands: () => ({ reload_key: false, pointer: "in", focused: true, idle_ms: 3_160 }),
  stop: () => {},
};

const left = (): Left | null => JSON.parse(window.sessionStorage.getItem(LEFT_KEY) ?? "null");
const leave = (word: Partial<Left> | string) => window.sessionStorage.setItem(LEFT_KEY, typeof word === "string" ? word : JSON.stringify(word));
const said = () => vi.mocked(track).mock.calls;
const pageHide = () => window.dispatchEvent(new PageTransitionEvent("pagehide"));

/** What the page before this one left, a moment ago. */
const word = (over: Partial<Left> = {}): Partial<Left> => ({
  left_by: "browser",
  pulled_down: false,
  reload_key: false,
  pointer: "in",
  focused: true,
  idle_ms: 3_160,
  at: NOW - 400,
  path: window.location.pathname,
  visible: true,
  lived_ms: 9_300,
  ...over,
});

beforeEach(() => {
  analytics.accepted = true;
  loadedAs = "reload";
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.spyOn(performance, "now").mockImplementation(() => 9_300.4);
  vi.spyOn(performance, "getEntriesByType").mockImplementation((type) =>
    type === "navigation" && loadedAs ? ([{ type: loadedAs }] as unknown as PerformanceEntryList) : [],
  );
});

afterEach(() => {
  stop?.();
  stop = null;
  window.sessionStorage.clear();
  forgetHeldForTests();
  delete (window as { navigation?: unknown }).navigation;
  vi.mocked(track).mockClear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("a page going", () => {
  it("leaves how it went for the page that loads next", () => {
    writeLeftToStorage(sawNothing);
    expect(left()).toEqual({
      left_by: "browser",
      pulled_down: false,
      reload_key: false,
      pointer: "in",
      focused: true,
      idle_ms: 3_160,
      at: NOW,
      path: window.location.pathname,
      visible: true,
      lived_ms: 9_300,
    });
  });

  it("keeps nothing without analytics accepted", () => {
    analytics.accepted = false;
    writeLeftToStorage(sawNothing);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("analytics refused on a page that had left something before: that goes with it", () => {
    writeLeftToStorage(sawNothing); // gone once, to another site, and back from the back/forward cache
    expect(left()).not.toBeNull();
    analytics.accepted = false; // "Essential Only"
    writeLeftToStorage(sawNothing);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("goes quietly where storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(() => writeLeftToStorage(sawNothing)).not.toThrow();
  });
});

describe("the page that loads", () => {
  it("came by a reload: says how the page before it went, and only once", () => {
    leave(word());
    trackReload();
    expect(said()).toEqual([
      [
        "page_reloaded",
        {
          left_by: "browser",
          left_as: undefined,
          left_from: undefined,
          pulled_down: false,
          reload_key: false,
          pointer: "in",
          focused: true,
          idle_ms: 3_160,
          visible: true,
          lived_ms: 9_300,
        },
      ],
    ]);
    expect(window.sessionStorage.getItem(LEFT_KEY)).toBeNull();
    trackReload();
    expect(said()).toHaveLength(1);
  });

  it("a reload the page's own code asked for comes with where it asked", () => {
    leave(word({ left_by: "script", left_as: "reload", left_from: "Object.startAgain 3dbc36ce4cd488c6.js:1:2345" }));
    trackReload();
    expect(said()[0][1]).toMatchObject({ left_by: "script", left_as: "reload", left_from: "Object.startAgain 3dbc36ce4cd488c6.js:1:2345" });
  });

  it("the visitor's own reload shows their hands", () => {
    leave(word({ reload_key: true, idle_ms: 180 }));
    trackReload();
    expect(said()[0][1]).toMatchObject({ left_by: "browser", reload_key: true, idle_ms: 180 });
  });

  it.each([
    ["a mail link followed", { left_by: "link", left_as: "push" }],
    ["a navigation by script that never came about", { left_by: "script", left_as: "replace", left_from: "go chunk.js:1:2" }],
    ["Back within the page", { left_by: "history", left_as: "traverse" }],
    ["a reload the browser counted as the visitor's own", { left_by: "link", left_as: "reload" }],
  ] as const)("the page heard something else before it went (%s), not its reload: that came from outside it", (_what, heard) => {
    leave(word(heard));
    trackReload();
    const [, properties] = said()[0];
    expect(properties).toMatchObject({ left_by: "browser", reload_key: false, pointer: "in" });
    expect(properties!.left_as).toBeUndefined();
    expect(properties!.left_from).toBeUndefined();
  });

  it("a browser that cannot say who took a page stays unknown", () => {
    leave(word({ left_by: "unknown" }));
    trackReload();
    expect(said()[0][1]).toMatchObject({ left_by: "unknown" });
  });

  it.each(["navigate", "back_forward", "prerender", undefined])("came another way (%s): says nothing, and what was left is gone", (type) => {
    loadedAs = type;
    leave(word());
    trackReload();
    expect(said()).toHaveLength(0);
    expect(window.sessionStorage.getItem(LEFT_KEY)).toBeNull();
  });

  it("says nothing for what another page of the tab left, or an older visit to this one", () => {
    for (const other of [
      word({ path: "/work" }),
      word({ at: NOW - RELOADED_WITHIN_MS - 1 }),
      word({ at: NOW + 5_000 }), // a clock set back since
      word({ at: undefined }),
    ]) {
      leave(other);
      trackReload();
      expect(said()).toHaveLength(0);
      expect(window.sessionStorage.getItem(LEFT_KEY)).toBeNull();
    }
    leave(word({ at: NOW - RELOADED_WITHIN_MS })); // a slow reload still counts
    trackReload();
    expect(said()).toHaveLength(1);
  });

  it("says nothing with nothing left, or with what no page left", () => {
    trackReload();
    for (const junk of ["", "not json", "null", "7", '"reload"']) {
      leave(junk);
      trackReload();
    }
    expect(said()).toHaveLength(0);
    expect(window.sessionStorage.getItem(LEFT_KEY)).toBeNull();
  });

  it("goes on quietly where storage or the browser's own account of the load is missing", () => {
    leave(word());
    vi.spyOn(performance, "getEntriesByType").mockImplementation(() => {
      throw new TypeError("not here");
    });
    expect(() => trackReload()).not.toThrow();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(() => trackReload()).not.toThrow();
    expect(said()).toHaveLength(0);
  });
});

describe("keeping watch for the whole of a page's life", () => {
  /** A stand-in for window.navigation, and a navigate event as it fires one. */
  function navigationApi() {
    const navigation = new EventTarget();
    Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
    return (navigationType: string) =>
      navigation.dispatchEvent(Object.assign(new Event("navigate"), { navigationType, userInitiated: false, destination: { sameDocument: false } }));
  }

  it("a reload by the page's own code: the page it loads says so, with where it was asked", () => {
    const navigate = navigationApi();
    loadedAs = "navigate";
    stop = watchReloads(); // a first load: nothing to say
    expect(said()).toHaveLength(0);
    navigate("reload");
    pageHide();
    expect(left()).toMatchObject({ left_by: "script", left_as: "reload", left_from: expect.any(String), reload_key: false, pointer: "unseen" });
    stop();

    loadedAs = "reload";
    stop = watchReloads(); // the page that loads
    expect(said()).toEqual([["page_reloaded", expect.objectContaining({ left_by: "script", left_as: "reload", left_from: expect.any(String) })]]);
    expect(window.sessionStorage.getItem(LEFT_KEY)).toBeNull();
  });

  it("a reload from outside the page, the visitor's hands nowhere near: the browser's, and not theirs", () => {
    navigationApi();
    stop = watchReloads();
    window.dispatchEvent(new MouseEvent("mousemove"));
    window.dispatchEvent(new Event("pointerdown")); // "Accept All"
    pageHide(); // no navigate event came first
    stop();
    stop = watchReloads();
    expect(said()).toEqual([["page_reloaded", expect.objectContaining({ left_by: "browser", reload_key: false, pointer: "in", idle_ms: 0 })]]);
  });

  it("a mail link followed, then a reload from outside the page: the link is not blamed for it", () => {
    const navigation = new EventTarget();
    Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
    stop = watchReloads();
    // "Say hello!": the mail app opens, the page stays.
    navigation.dispatchEvent(Object.assign(new Event("navigate"), { navigationType: "push", userInitiated: true, destination: { sameDocument: false } }));
    pageHide(); // and moments later it is reloaded, with no navigate event
    expect(left()).toMatchObject({ left_by: "link", left_as: "push" });
    stop();
    stop = watchReloads();
    expect(said()).toEqual([["page_reloaded", expect.objectContaining({ left_by: "browser" })]]);
    expect(said()[0][1]).not.toHaveProperty("left_as");
  });

  it("the visitor's own reload: the key they pressed, or the pointer gone up to the reload button", () => {
    navigationApi();
    stop = watchReloads();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r", metaKey: true }));
    pageHide();
    stop();
    stop = watchReloads();
    expect(said().at(-1)![1]).toMatchObject({ left_by: "browser", reload_key: true });

    document.documentElement.dispatchEvent(new MouseEvent("mouseleave", { clientY: 0 }));
    pageHide();
    stop();
    stop = watchReloads();
    expect(said().at(-1)![1]).toMatchObject({ left_by: "browser", reload_key: false, pointer: "top" });
  });

  it("every going overwrites the last, and once stopped it leaves nothing", () => {
    stop = watchReloads();
    pageHide();
    const first = left()!.at;
    vi.setSystemTime(NOW + 2_000);
    pageHide(); // back from the back/forward cache, and gone again
    expect(left()!.at).toBe(first + 2_000);
    stop();
    stop = null;
    window.sessionStorage.clear();
    pageHide();
    expect(window.sessionStorage.length).toBe(0);
  });

  it("without analytics accepted nothing is kept, so nothing is said", () => {
    analytics.accepted = false;
    stop = watchReloads();
    pageHide();
    expect(window.sessionStorage.length).toBe(0);
    stop();
    stop = watchReloads();
    expect(said()).toHaveLength(0);
  });
});
