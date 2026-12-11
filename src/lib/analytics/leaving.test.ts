/**
 * How a page went, as far as it can tell (leaving.ts): told by the
 * Navigation API's navigate event, or by its absence, and by a wheel turned
 * upwards at the very top just before (a trackpad pull down). And what the
 * visitor's own hands were doing: whether taking it could have been theirs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { compactStack, NAVIGATE_WITHIN_MS, PULL_WITHIN_MS, TOP_EDGE_PX, watchLeaving, type LeavingWatch } from "./leaving";

let now = 1_000;
let scrollY = 0;
let watch: LeavingWatch | null = null;

/** A stand-in for window.navigation: an event target, as the real one is. */
function navigationApi() {
  const navigation = new EventTarget();
  Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
  return navigation;
}

/** A navigate event as the Navigation API fires it. */
function navigate(
  navigation: EventTarget,
  { type, user = false, same = false, download = null }: { type: string; user?: boolean; same?: boolean; download?: string | null },
) {
  const event = Object.assign(new Event("navigate"), {
    navigationType: type,
    userInitiated: user,
    destination: { sameDocument: same },
    downloadRequest: download,
  });
  navigation.dispatchEvent(event);
}

const wheel = (deltaY: number, deltaX = 0) => window.dispatchEvent(new WheelEvent("wheel", { deltaY, deltaX }));
const key = (init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent("keydown", init));
/** The pointer coming over the page, or leaving it at a height (non-bubbling, on the page's root, as the browser fires them). */
const pointerEnters = () => document.documentElement.dispatchEvent(new MouseEvent("mouseenter"));
const pointerLeaves = (clientY: number) => document.documentElement.dispatchEvent(new MouseEvent("mouseleave", { clientY }));

beforeEach(() => {
  now = 1_000;
  scrollY = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
});

afterEach(() => {
  watch?.stop();
  watch = null;
  delete (window as { navigation?: unknown }).navigation;
  vi.restoreAllMocks();
});

describe("how the page went", () => {
  it("by script: a reload the page's own code asked for, with where it asked", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "reload" });
    const leaving = watch.read("page");
    expect(leaving).toMatchObject({ left_by: "script", left_as: "reload", pulled_down: false });
    // Its calls, compacted (jsdom's own dispatch comes first here; Chromium
    // has none, so e2e/seasons-bookmark.spec.ts sees the page's own code).
    expect(leaving.left_from).toMatch(/^\S+ \S+\.js:\d+:\d+( < \S+ \S+:\d+:\d+){3}$/);
  });

  it("by the browser: nothing heard (its reload button or keys, a trackpad's pull, the tab closed)", () => {
    navigationApi();
    watch = watchLeaving();
    expect(watch.read("page")).toEqual({ left_by: "browser", pulled_down: false });
  });

  it("by a link the visitor followed, to another document", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "push", user: true });
    expect(watch.read("page")).toEqual({ left_by: "link", left_as: "push", pulled_down: false });
  });

  it("by Back or Forward between the page's own entries, then the reload that followed", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "traverse", user: true, same: true });
    expect(watch.read("route")).toEqual({ left_by: "history", left_as: "traverse", pulled_down: false });
    // Next.js reloads on Back to an entry it did not make: the script reload says so.
    navigate(navigation, { type: "reload" });
    expect(watch.read("page")).toMatchObject({ left_by: "script", left_as: "reload" });
  });

  it("to another page of the site in the same visit: the router's move, not the page going", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "push", user: true, same: true });
    expect(watch.read("route")).toEqual({ left_by: "link", left_as: "push", pulled_down: false });
    // That move is not the page going: a reload after it was the browser's.
    expect(watch.read("page")).toEqual({ left_by: "browser", pulled_down: false });
  });

  it("does not take the router keeping its place, or a download, for the page going", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "replace", same: true });
    navigate(navigation, { type: "push", user: true, download: "menu.pdf" });
    expect(watch.read("page")).toEqual({ left_by: "browser", pulled_down: false });
    expect(watch.read("route")).toEqual({ left_by: "unknown", pulled_down: false });
  });

  it("forgets a navigation that never took the page", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "push" });
    now += NAVIGATE_WITHIN_MS + 1;
    expect(watch.read("page")).toEqual({ left_by: "browser", pulled_down: false });
  });

  it("cannot say, in a browser without the Navigation API", () => {
    watch = watchLeaving();
    expect(watch.read("page")).toEqual({ left_by: "unknown", pulled_down: false });
  });

  it("still says what it heard once stopped", () => {
    const navigation = navigationApi();
    watch = watchLeaving();
    navigate(navigation, { type: "reload" });
    watch.stop();
    navigate(navigation, { type: "push", user: true });
    expect(watch.read("page")).toMatchObject({ left_by: "script", left_as: "reload" });
  });
});

describe("a pull down at the top, just before", () => {
  it("is a wheel turned upwards at the very top in the moment before the page went", () => {
    navigationApi();
    watch = watchLeaving();
    wheel(-30);
    now += PULL_WITHIN_MS;
    expect(watch.read("page")).toEqual({ left_by: "browser", pulled_down: true });
    now += 1;
    expect(watch.read("page").pulled_down).toBe(false);
  });

  it("is not scrolling down, scrolling up further down the page, or sideways", () => {
    watch = watchLeaving();
    wheel(30);
    wheel(-5, -60);
    scrollY = 400;
    wheel(-30);
    expect(watch.read("page").pulled_down).toBe(false);
  });
});

describe("compactStack", () => {
  it("keeps the calls after its own, as function and file", () => {
    const chrome = [
      "Error",
      "    at onNavigate (https://denot.app/_next/static/chunks/74cee92a7f59c14b.js:1:100)",
      "    at Object.startAgain (https://denot.app/_next/static/chunks/74cee92a7f59c14b.js:1:2345)",
      "    at https://denot.app/_next/static/chunks/aee6c7720838f8a2.js:1:99",
    ].join("\n");
    expect(compactStack(chrome, "denot.app")).toBe("Object.startAgain 74cee92a7f59c14b.js:1:2345 < aee6c7720838f8a2.js:1:99");
  });

  it("reads Safari's and Firefox's too", () => {
    const safari = [
      "onNavigate@https://denot.app/_next/static/chunks/74cee92a7f59c14b.js:1:100",
      "startAgain@https://denot.app/_next/static/chunks/74cee92a7f59c14b.js:1:2345",
      "@https://denot.app/_next/static/chunks/aee6c7720838f8a2.js:1:99",
    ].join("\n");
    expect(compactStack(safari, "denot.app")).toBe("startAgain 74cee92a7f59c14b.js:1:2345 < aee6c7720838f8a2.js:1:99");
  });

  it("keeps four calls at most, and says nothing for no stack", () => {
    const deep = ["Error", ...Array.from({ length: 9 }, (_, i) => `    at f${i} (https://x.test/a.js:1:${i})`)].join("\n");
    expect(compactStack(deep, "x.test")!.split(" < ")).toEqual(["f1 a.js:1:1", "f2 a.js:1:2", "f3 a.js:1:3", "f4 a.js:1:4"]);
    expect(compactStack(undefined)).toBeUndefined();
    expect(compactStack("Error")).toBeUndefined();
  });

  it("says whose a call is when it is not the site's own: a tool's script, a browser extension's", () => {
    const chrome = [
      "Error",
      "    at onNavigate (https://denot.app/_next/static/chunks/74cee92a7f59c14b.js:1:100)",
      "    at refresh (chrome-extension://abcdefghijklmnopabcdefghijklmnop/scripts/content.js:12:7)",
      "    at https://www.googletagmanager.com/debug/bootstrap?id=G-1:3:44",
      "    at tick (https://denot.app/_next/static/chunks/aee6c7720838f8a2.js:1:99)",
    ].join("\n");
    expect(compactStack(chrome, "denot.app")).toBe(
      "refresh chrome-extension://abcdefghijklmnopabcdefghijklmnop/content.js:12:7 < www.googletagmanager.com/bootstrap?id=G-1:3:44 < tick aee6c7720838f8a2.js:1:99",
    );
    const firefox = ["onNavigate@https://denot.app/a.js:1:1", "refresh@moz-extension://1b2c3d/content.js:12:7"].join("\n");
    expect(compactStack(firefox, "denot.app")).toBe("refresh moz-extension://1b2c3d/content.js:12:7");
  });

  it("takes the page's own host for the site's, unless told", () => {
    const here = ["Error", "    at onNavigate (x.js:1:1)", `    at mine (${window.location.origin}/_next/static/chunks/a.js:1:2)`].join("\n");
    expect(compactStack(here)).toBe("mine a.js:1:2");
  });
});

describe("the visitor's own hands, as the page went", () => {
  it("a reload asked for from the keyboard: F5, or R with Command or Control", () => {
    for (const init of [{ key: "F5" }, { key: "r", metaKey: true }, { key: "R", ctrlKey: true, shiftKey: true }]) {
      watch = watchLeaving();
      expect(watch.hands().reload_key).toBe(false);
      key(init);
      expect(watch.hands().reload_key).toBe(true);
      watch.stop();
    }
  });

  it("not any other key, and not one pressed long before", () => {
    watch = watchLeaving();
    key({ key: "r" });
    key({ key: "t", metaKey: true });
    expect(watch.hands().reload_key).toBe(false);
    key({ key: "r", metaKey: true });
    now += NAVIGATE_WITHIN_MS + 1; // the page stayed: that reload never came
    expect(watch.hands().reload_key).toBe(false);
  });

  it("where the pointer was: never seen, over the page, gone up to the browser's own buttons, or gone another way", () => {
    watch = watchLeaving();
    expect(watch.hands().pointer).toBe("unseen");
    window.dispatchEvent(new MouseEvent("mousemove"));
    expect(watch.hands().pointer).toBe("in");
    pointerLeaves(TOP_EDGE_PX);
    expect(watch.hands().pointer).toBe("top");
    pointerEnters();
    expect(watch.hands().pointer).toBe("in");
    pointerLeaves(-4); // already past the edge when the browser said so
    expect(watch.hands().pointer).toBe("top");
    pointerEnters();
    pointerLeaves(TOP_EDGE_PX + 1); // out of a side, or the bottom
    expect(watch.hands().pointer).toBe("out");
    window.dispatchEvent(new Event("pointerdown")); // a press: it is over the page
    expect(watch.hands().pointer).toBe("in");
  });

  it("a pointer that went up stays gone while it only moves about up there", () => {
    watch = watchLeaving();
    window.dispatchEvent(new MouseEvent("mousemove"));
    pointerLeaves(0);
    window.dispatchEvent(new MouseEvent("mousemove")); // heard once, at the start: not again
    expect(watch.hands().pointer).toBe("top");
  });

  it("whether the page had the keyboard", () => {
    watch = watchLeaving();
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    expect(watch.hands().focused).toBe(true);
    hasFocus.mockReturnValue(false); // the address bar, another window, the developer tools
    expect(watch.hands().focused).toBe(false);
  });

  it("how long since they last did anything: a press, a key, the wheel", () => {
    watch = watchLeaving();
    expect(watch.hands()).not.toHaveProperty("idle_ms"); // nothing yet
    for (const act of [() => window.dispatchEvent(new Event("pointerdown")), () => key({ key: "a" }), () => wheel(30)]) {
      act();
      now += 2_500.4;
      expect(watch.hands().idle_ms).toBe(2_500);
    }
  });

  it("says all of it together, and no more once stopped", () => {
    watch = watchLeaving();
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    window.dispatchEvent(new Event("pointerdown"));
    now += 3_000;
    expect(watch.hands()).toEqual({ reload_key: false, pointer: "in", focused: true, idle_ms: 3_000 });
    watch.stop();
    key({ key: "F5" });
    pointerLeaves(0);
    expect(watch.hands()).toMatchObject({ reload_key: false, pointer: "in" });
  });
});
