/**
 * The opening bookmark (SeasonPrompt.tsx, docs/seasons.md): shown once per
 * browser. A reload, the tab closed or a link out of the site with it out
 * puts it away for good; a change of season starting the home page again
 * keeps it out, and it comes back with the nav rather than flying in and
 * unrolling a second time.
 */
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

vi.mock("@/lib/analytics", () => ({
  EVENTS: {
    seasonChanged: "season_changed",
    festiveToggled: "decorations_toggled",
    seasonPromptShown: "season_prompt_shown",
    seasonPromptClosed: "season_prompt_closed",
  },
  readConsent: () => "denied",
  track: vi.fn(),
}));
vi.mock("@/lib/season/store", async (actual) => ({
  ...(await actual<typeof import("@/lib/season/store")>()),
  isStartingAgain: vi.fn(() => false),
}));

import { track } from "@/lib/analytics";
import { isStartingAgain } from "@/lib/season/store";
import { ASKED_KEY, BOOKMARK_HELD_KEY } from "@/lib/season/storage";
import { BACK_AFTER_MS, BACK_FADE_MS, PROMPT_AFTER_MS, SeasonPrompt } from "./SeasonPrompt";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let reduced = false;
let mounted: Root | null = null;

function render({ strict = false } = {}) {
  const nav = document.body.appendChild(document.createElement("nav"));
  mounted = createRoot(nav);
  const prompt = <SeasonPrompt words={DEFAULT_COPY} />;
  act(() => mounted!.render(strict ? <StrictMode>{prompt}</StrictMode> : prompt));
}

const unmount = () => {
  act(() => mounted?.unmount());
  mounted = null;
};

const bookmark = () => document.querySelector<HTMLElement>(".season-bookmark");
const asked = () => window.localStorage.getItem(ASKED_KEY);
const held = () => window.sessionStorage.getItem(BOOKMARK_HELD_KEY);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const closings = () => vi.mocked(track).mock.calls.filter(([event]) => event === "season_prompt_closed");
const showings = () => vi.mocked(track).mock.calls.filter(([event]) => event === "season_prompt_shown");

/** The page going: a reload, the tab closed, a link out (or into the back/forward cache). */
function pageHide(persisted = false) {
  act(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted }));
  });
}

/** A first visit, the opening played: the bookmark out. */
function out() {
  render();
  wait(PROMPT_AFTER_MS);
  expect(bookmark()).not.toBeNull();
}

beforeEach(() => {
  vi.useFakeTimers();
  reduced = false;
  document.documentElement.setAttribute("data-season", "autumn");
  document.documentElement.setAttribute("data-deco", "off");
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce"), media: query })) as typeof window.matchMedia;
  vi.mocked(isStartingAgain).mockReturnValue(false);
  vi.mocked(track).mockClear();
});

afterEach(() => {
  unmount();
  document.body.innerHTML = "";
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.useRealTimers();
  delete (Element.prototype as Partial<Element>).animate;
});

describe("a first visit", () => {
  it("brings the bookmark out once the opening has played, and says so", () => {
    render();
    wait(PROMPT_AFTER_MS - 1);
    expect(bookmark()).toBeNull();
    wait(1);
    expect(bookmark()).not.toBeNull();
    expect(showings()).toHaveLength(1);
    expect(asked()).toBeNull();
  });

  it("does not bring it out once it has been put away", () => {
    window.localStorage.setItem(ASKED_KEY, "1");
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(showings()).toHaveLength(0);
  });
});

describe("the page going with the bookmark out", () => {
  it("a reload puts it away for good, so it does not drop again", () => {
    out();
    pageHide();
    expect(asked()).toBe("1");
    expect(held()).toBeNull();
    expect(closings()).toEqual([["season_prompt_closed", { how: "left_page" }, { beforeUnload: true }]]);

    // The page that loads next does not bring it out again.
    unmount();
    expect(closings()).toHaveLength(1); // said once, not again as React lets go
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
  });

  it("back from the back/forward cache, it is no longer hanging there", () => {
    out();
    pageHide(true);
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
  });

  it("before it has come out, leaves it to come next time", () => {
    render();
    wait(PROMPT_AFTER_MS - 1);
    pageHide();
    expect(asked()).toBeNull();
    expect(closings()).toHaveLength(0);
  });

  it("once it has been answered, says nothing more", () => {
    reduced = true;
    render();
    wait(1200);
    act(() => bookmark()!.querySelector<HTMLButtonElement>(".bm-done")!.click());
    expect(bookmark()).toBeNull();
    pageHide();
    unmount();
    expect(closings()).toEqual([["season_prompt_closed", { how: "done" }]]);
  });

  it("going to another page in the same visit leaves it behind, once", () => {
    out();
    unmount();
    expect(asked()).toBe("1");
    expect(closings()).toEqual([["season_prompt_closed", { how: "left_page" }, { beforeUnload: false }]]);
  });
});

describe("a change of season starting the page again with the bookmark out", () => {
  it("keeps it out: not put away, held for the page that loads next", () => {
    out();
    vi.mocked(isStartingAgain).mockReturnValue(true);
    pageHide();
    expect(held()).toBe("1");
    expect(asked()).toBeNull();
    expect(closings()).toHaveLength(0);
    // Handed over: this page letting go of it afterwards puts nothing away.
    unmount();
    expect(asked()).toBeNull();
    expect(closings()).toHaveLength(0);
  });

  it("on the new page it comes back with the nav, fading in with the picker: no leaf, no unrolling, not shown again", () => {
    const animated: { el: Element; keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = [];
    (Element.prototype as Element).animate = function (this: Element, keyframes, options) {
      animated.push({ el: this, keyframes: keyframes as Keyframe[], options: options as KeyframeAnimationOptions });
      return { cancel: vi.fn(), finished: new Promise(() => {}), playState: "running" } as unknown as Animation;
    };
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
    render();
    wait(BACK_AFTER_MS - 1);
    expect(bookmark()).toBeNull();
    wait(1);
    // Back as the picker comes in (2.4 s), long before a first visit's (5.6 s).
    expect(BACK_AFTER_MS).toBe(2400);
    expect(BACK_AFTER_MS).toBeLessThan(PROMPT_AFTER_MS);
    expect(bookmark()).not.toBeNull();
    expect(held()).toBeNull();
    expect(showings()).toHaveLength(0);
    // The one animation is the sheet fading in, whole, with the picker.
    expect(animated).toHaveLength(1);
    expect(animated[0].el).toBe(bookmark());
    expect(animated[0].keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(animated[0].options).toMatchObject({ duration: BACK_FADE_MS });
    // Only the one bookmark: a first visit's wait does not bring out another.
    wait(PROMPT_AFTER_MS);
    expect(document.querySelectorAll(".season-bookmark")).toHaveLength(1);
    expect(showings()).toHaveLength(0);
    // A reload now is the visitor's own: put away for good.
    pageHide();
    expect(asked()).toBe("1");
  });

  it("with reduced motion, it is simply back", () => {
    reduced = true;
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
    render();
    wait(0);
    expect(bookmark()).not.toBeNull();
    expect(showings()).toHaveLength(0);
  });

  it("comes back in development too, where React mounts everything twice", () => {
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
    render({ strict: true });
    expect(asked()).toBeNull();
    wait(BACK_AFTER_MS);
    expect(bookmark()).not.toBeNull();
    expect(showings()).toHaveLength(0);
    expect(closings()).toHaveLength(0);
  });

  it("stays away if it was put away meanwhile, in another tab, and lets go", () => {
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
    render();
    window.localStorage.setItem(ASKED_KEY, "1");
    wait(BACK_AFTER_MS);
    expect(bookmark()).toBeNull();
    expect(held()).toBeNull();
  });

  it("a second change of season keeps it out again; a reload after that puts it away", () => {
    window.sessionStorage.setItem(BOOKMARK_HELD_KEY, "1");
    render();
    wait(BACK_AFTER_MS);
    vi.mocked(isStartingAgain).mockReturnValue(true);
    pageHide();
    expect(held()).toBe("1");
    expect(asked()).toBeNull();

    unmount();
    vi.mocked(isStartingAgain).mockReturnValue(false);
    render();
    wait(BACK_AFTER_MS);
    expect(bookmark()).not.toBeNull();
    pageHide();
    expect(asked()).toBe("1");
    expect(held()).toBeNull();
  });
});
