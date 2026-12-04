/**
 * The opening bookmark (SeasonPrompt.tsx, docs/seasons.md): it asks one
 * thing, "Update season?", and drops once per browser. Changing season
 * answers it; a reload, the tab closed or a link out with it out puts it
 * away for good, so it never flies in and unrolls a second time. Unless
 * the page went before it could be read: then it drops once more.
 */
import { act } from "react";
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

import { track } from "@/lib/analytics";
import { page, setSeason } from "@/lib/season/store";
import { ASKED_KEY, GLIMPSED, READ_MS } from "@/lib/season/storage";
import { PROMPT_AFTER_MS, SeasonPrompt } from "./SeasonPrompt";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let reduced = false;
let mounted: Root | null = null;

function render() {
  const nav = document.body.appendChild(document.createElement("nav"));
  mounted = createRoot(nav);
  act(() => mounted!.render(<SeasonPrompt words={DEFAULT_COPY} />));
}

const unmount = () => {
  act(() => mounted?.unmount());
  mounted = null;
};

const bookmark = () => document.querySelector<HTMLElement>(".season-bookmark");
const seasonSwitch = () => bookmark()!.querySelector<HTMLButtonElement>('[role="switch"]')!;
const asked = () => window.localStorage.getItem(ASKED_KEY);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const calls = (name: string) => vi.mocked(track).mock.calls.filter(([event]) => event === name);
const escape = () =>
  act(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });

/** The page going: a reload, the tab closed, a link out (or into the back/forward cache). */
function pageHide(persisted = false) {
  act(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted }));
  });
}

/** A first visit in December, the opening played: the bookmark out. */
function out() {
  render();
  wait(PROMPT_AFTER_MS);
  expect(bookmark()).not.toBeNull();
}

/** Unrolled, and rolling up takes time: the sheet stays while it rolls (its roll-up never ends here). */
function rollingUpNeverEnds() {
  (Element.prototype as Element).animate = () =>
    ({ cancel: vi.fn(), finished: new Promise(() => {}), playState: "finished", effect: null }) as unknown as Animation;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
  reduced = false;
  document.documentElement.setAttribute("data-season", "autumn");
  document.documentElement.setAttribute("data-deco", "off");
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce"), media: query })) as typeof window.matchMedia;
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
    expect(calls("season_prompt_shown")).toHaveLength(1);
    expect(asked()).toBeNull();
  });

  it("asks one thing, Update season?, under its motto and swash: no Get festive?, no Seasons label", () => {
    out();
    expect(bookmark()!.querySelector(".bm-label")).toBeNull();
    expect(bookmark()!.querySelector(".bm-flourish")!.nextElementSibling!.className).toBe("bm-row");
    expect(bookmark()!.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(seasonSwitch().getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.prompt.update.label"]);
    expect(bookmark()!.querySelectorAll(".bm-row")).toHaveLength(1);
    expect(bookmark()!.textContent).toContain(DEFAULT_COPY["nav.season.prompt.update"]);
    expect(bookmark()!.textContent).not.toMatch(/festive/i);
    expect(bookmark()!.textContent).not.toContain(DEFAULT_COPY["nav.season.festive.autumn"]);
  });

  it("has nothing to press but its switch: answering it, or going on browsing, puts it away", () => {
    out();
    const controls = [...bookmark()!.querySelectorAll("button, a, input, [tabindex]:not(.season-bookmark)")];
    expect(controls).toEqual([seasonSwitch()]);
    expect(bookmark()!.textContent).not.toMatch(/\bdone\b/i);
    // the question is the sheet's last line
    expect(bookmark()!.querySelector(".bm-paper")!.lastElementChild!.className).toBe("bm-row");
  });

  it("does not bring it out once it has been put away", () => {
    window.localStorage.setItem(ASKED_KEY, "1");
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(0);
  });
});

describe("changing season while it is out answers it", () => {
  it("with its switch: put away for good, said by beacon before the page goes", () => {
    out();
    act(() => seasonSwitch().click());
    expect(document.documentElement.getAttribute("data-season")).toBe("winter");
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
    expect(calls("season_changed")).toEqual([["season_changed", { season: "winter", from: "autumn", source: "prompt" }, { beforeUnload: false }]]);
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched" }, { beforeUnload: true }]]);
    // Nothing more is said as the page goes.
    pageHide();
    unmount();
    expect(calls("season_prompt_closed")).toHaveLength(1);
  });

  it("on the home page it rolls up as night falls, its switch showing the choice, and the page starts again without it", () => {
    document.body.appendChild(document.createElement("section")).setAttribute("data-season-opening", "");
    const startAgain = vi.spyOn(page, "startAgain").mockImplementation(() => {});
    rollingUpNeverEnds();
    out();
    act(() => seasonSwitch().click());
    expect(startAgain).toHaveBeenCalledOnce();
    // The page has not the new season yet (it is starting again), but the switch has.
    expect(document.documentElement.getAttribute("data-season")).toBe("autumn");
    expect(bookmark()!.hasAttribute("data-leaving")).toBe(true);
    expect(seasonSwitch().getAttribute("aria-checked")).toBe("true");
    expect(asked()).toBe("1");

    // The page that loads next does not bring it out again.
    unmount();
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(1);
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched" }, { beforeUnload: true }]]);
  });

  it("with the picker, its clasp, too", () => {
    out();
    act(() => setSeason("spring", "picker"));
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched" }, { beforeUnload: true }]]);
  });

  it("gives the keyboard back to the picker", () => {
    const picker = document.body.appendChild(document.createElement("div"));
    picker.setAttribute("data-season-controls", "nav");
    picker.innerHTML = '<fieldset class="season-picker"><input type="radio" name="s" checked></fieldset>';
    out();
    seasonSwitch().focus();
    act(() => seasonSwitch().click());
    expect(document.activeElement).toBe(picker.querySelector("input"));
  });
});

describe("the page going with the bookmark out", () => {
  it("a reload puts it away for good, so it does not drop again", () => {
    out();
    wait(READ_MS);
    pageHide();
    expect(asked()).toBe("1");
    // jsdom has no Navigation API, so how the page went is not known here.
    expect(calls("season_prompt_closed")).toEqual([
      [
        "season_prompt_closed",
        { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: READ_MS, drops_again: false },
        { beforeUnload: true },
      ],
    ]);

    // The page that loads next does not bring it out again.
    unmount();
    expect(calls("season_prompt_closed")).toHaveLength(1); // said once, not again as React lets go
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(1);
  });

  it("back from the back/forward cache, it is no longer hanging there", () => {
    out();
    wait(READ_MS);
    pageHide(true);
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
  });

  it("before it has come out, leaves it to come next time", () => {
    render();
    wait(PROMPT_AFTER_MS - 1);
    pageHide();
    expect(asked()).toBeNull();
    expect(calls("season_prompt_closed")).toHaveLength(0);
  });

  it("once it has been answered, says nothing more", () => {
    reduced = true;
    render();
    wait(1200);
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(bookmark()).toBeNull();
    pageHide();
    unmount();
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "escape" }, { beforeUnload: false }]]);
  });

  it("going to another page in the same visit leaves it behind, once", () => {
    out();
    wait(READ_MS + 4_000);
    unmount();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed")).toEqual([
      [
        "season_prompt_closed",
        { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: READ_MS + 4_000, drops_again: false },
        { beforeUnload: false },
      ],
    ]);
  });
});

describe("the page going before the bookmark could be read", () => {
  /** The next page load, the opening played. */
  function nextLoad() {
    unmount();
    render();
    wait(PROMPT_AFTER_MS);
  }

  it("a reload moments after it came: it drops again on the next load, and there it stays", () => {
    out();
    wait(80);
    pageHide();
    expect(asked()).toBe(GLIMPSED);
    expect(calls("season_prompt_closed")).toEqual([
      ["season_prompt_closed", { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: 80, drops_again: true }, { beforeUnload: true }],
    ]);

    nextLoad();
    expect(bookmark()).not.toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(2);
    wait(30_000);
    expect(bookmark()).not.toBeNull();
    // Answered there, it is put away for good.
    escape();
    expect(asked()).toBe("1");
    nextLoad();
    expect(bookmark()).toBeNull();
  });

  it("is up to the moment it can have been read: from then on the page going puts it away for good", () => {
    out();
    wait(READ_MS - 1);
    pageHide();
    expect(asked()).toBe(GLIMPSED);

    nextLoad();
    wait(READ_MS);
    pageHide();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed")[1][1]).toMatchObject({ out_ms: READ_MS, drops_again: false });
  });

  it("taken away unread a second time, it is put away for good: nothing can keep bringing it back", () => {
    out();
    pageHide();
    nextLoad();
    pageHide();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed").map(([, properties]) => properties!.drops_again)).toEqual([true, false]);
    nextLoad();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(2);
  });

  it("going to another page of the site moments after it came: the home page brings it back", () => {
    out();
    unmount();
    expect(asked()).toBe(GLIMPSED);
    expect(calls("season_prompt_closed")[0][1]).toMatchObject({ how: "left_page", out_ms: 0, drops_again: true });
    render();
    wait(PROMPT_AFTER_MS);
    expect(bookmark()).not.toBeNull();
  });

  it("put away by the visitor in that moment, it is answered: it does not come back", () => {
    out();
    escape();
    expect(asked()).toBe("1");
    pageHide();
    nextLoad();
    expect(bookmark()).toBeNull();
  });
});

describe("saying how the page went with the bookmark out", () => {
  /** A stand-in for the Navigation API (jsdom has none): navigate is fired for what the page itself starts. */
  let navigation: EventTarget;
  beforeEach(() => {
    navigation = new EventTarget();
    Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
  });
  afterEach(() => {
    delete (window as { navigation?: unknown }).navigation;
  });

  const navigate = (type: string, user = false, same = false) =>
    navigation.dispatchEvent(
      Object.assign(new Event("navigate"), { navigationType: type, userInitiated: user, destination: { sameDocument: same }, downloadRequest: null }),
    );
  const closed = () => calls("season_prompt_closed")[0][1]!;

  it("the browser reloading it moments after it dropped (its button or keys, a trackpad's pull, an extension)", () => {
    out();
    wait(80);
    act(() => {
      window.dispatchEvent(new WheelEvent("wheel", { deltaY: -24 }));
    });
    pageHide();
    expect(closed()).toEqual({ how: "left_page", left_by: "browser", pulled_down: true, out_ms: 80, drops_again: true });
  });

  it("the page's own code reloading it, with where it asked", () => {
    out();
    navigate("reload");
    pageHide();
    expect(closed()).toMatchObject({ how: "left_page", left_by: "script", left_as: "reload", pulled_down: false });
    expect(closed().left_from).toEqual(expect.any(String));
  });

  it("a link followed to another page of the site", () => {
    out();
    navigate("push", true, true);
    unmount();
    expect(closed()).toEqual({ how: "left_page", left_by: "link", left_as: "push", pulled_down: false, out_ms: 0, drops_again: true });
  });

  it("stops listening once it is put away", () => {
    out();
    escape();
    navigate("reload");
    pageHide();
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "escape" }, { beforeUnload: false }]]);
  });
});
