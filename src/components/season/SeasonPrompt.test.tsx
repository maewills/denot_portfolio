/**
 * The opening bookmark (SeasonPrompt.tsx, docs/seasons.md): it asks one
 * thing, "Update season?", and drops once per browser, only outside autumn
 * and only to a visitor who has not turned the seasons on. Changing season
 * answers it, and turns the seasons on; going on browsing rolls it up, but only once it has been out
 * for STAY_MS and only on the visitor's third action on the page, never
 * while they keep still; a reload, the tab closed or a link out with it out
 * puts it away for good, so it never flies in and unrolls a second time.
 * Unless the page went before it could be read: then it drops once more.
 * And unless the site's storage was emptied under the page: then the page
 * writes nothing back as it goes, and the next load is a first visit.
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
import { pageReload, setSeason } from "@/lib/season/store";
import { ASKED_KEY, GLIMPSED, READ_MS } from "@/lib/season/storage";
import { ACTION_GAP_MS, ROLL_UP_ON_ACTION, SCROLL_AWAY_PX, STAY_MS } from "@/lib/season/bookmark-stay";
import { PROMPT_AFTER_MS } from "@/lib/season/bookmark-stay";
import { SeasonPrompt } from "./SeasonPrompt";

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
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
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

  it("names the size of the leaf that flies to the picker, so its box is known before it loads", () => {
    render();
    const leaf = document.querySelector<HTMLImageElement>("img.season-guide")!;
    expect(leaf.getAttribute("src")).toBe("/seasons/autumn/leaf-3.webp");
    expect([leaf.getAttribute("width"), leaf.getAttribute("height")]).toEqual(["256", "351"]);
    expect(leaf.getAttribute("loading")).toBe("lazy");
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

describe("when it drops", () => {
  /** The visitor's browser in a time zone. */
  const inZone = (timeZone: string) =>
    vi.spyOn(Intl, "DateTimeFormat").mockReturnValue({ resolvedOptions: () => ({ timeZone }) } as Intl.DateTimeFormat);

  it("offers the season outside, by the visitor's hemisphere", () => {
    inZone("Australia/Sydney");
    out();
    expect(bookmark()!.textContent).toContain("Switch from autumn to summer");
    act(() => seasonSwitch().click());
    expect(document.documentElement.getAttribute("data-season")).toBe("summer");
  });

  it("never in autumn: no leaf, no bookmark, and nothing marked, so it waits for another season", () => {
    vi.setSystemTime(new Date("2026-10-20T10:00:00Z"));
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(0);
    expect(asked()).toBeNull();
    pageHide();
    unmount();
    expect(asked()).toBeNull();
    // the same browser, back in December
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    out();
  });

  it("never in the south's autumn", () => {
    inZone("Australia/Sydney");
    vi.setSystemTime(new Date("2027-04-10T10:00:00Z"));
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(asked()).toBeNull();
  });

  it("never to a visitor who has turned the seasons on", () => {
    window.localStorage.setItem("denot-season", "follow");
    render();
    wait(PROMPT_AFTER_MS * 2);
    expect(bookmark()).toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(0);
  });

  it("not once the picker has turned the seasons on while it waited", () => {
    render();
    wait(PROMPT_AFTER_MS - 1000);
    act(() => setSeason("summer", "picker"));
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
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched", out_ms: 0, actions: 0 }, { beforeUnload: true }]]);
    // Nothing more is said as the page goes.
    pageHide();
    unmount();
    expect(calls("season_prompt_closed")).toHaveLength(1);
  });

  it("on the home page it rolls up as night falls, its switch showing the choice, and the page starts again without it", () => {
    document.body.appendChild(document.createElement("section")).setAttribute("data-season-opening", "");
    const startAgain = vi.spyOn(pageReload, "startAgain").mockImplementation(() => {});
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
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched", out_ms: 0, actions: 0 }, { beforeUnload: true }]]);
  });

  it("turns the seasons on with its switch: the season outside, with nothing to preview", () => {
    out();
    act(() => seasonSwitch().click());
    expect(window.localStorage.getItem("denot-season")).toBe("follow");
    expect(window.sessionStorage.getItem("denot-season-preview")).toBeNull();
  });

  it("with the picker, its clasp, too", () => {
    out();
    act(() => setSeason("spring", "picker"));
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
    // the seasons on, and spring a preview for the visit
    expect(window.localStorage.getItem("denot-season")).toBe("follow");
    expect(window.sessionStorage.getItem("denot-season-preview")).toBe("spring");
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "switched", out_ms: 0, actions: 0 }, { beforeUnload: true }]]);
  });

  // The picker as SeasonControls.tsx draws it: the desktop's radios and the
  // phone's one glyph, only one of them drawn at a time.
  for (const drawn of ["radio", "glyph"] as const) {
    it(`gives the keyboard back to the picker, to whichever is drawn (${drawn === "radio" ? "a desktop's radio" : "a phone's one glyph"})`, () => {
      const picker = document.body.appendChild(document.createElement("div"));
      picker.setAttribute("data-season-controls", "nav");
      picker.innerHTML =
        '<div class="season-picker"><fieldset><input type="radio" name="s"><input type="radio" name="s" checked></fieldset>' +
        '<button type="button" class="season-turn"></button></div>';
      const control = drawn === "radio" ? picker.querySelector("input:checked")! : picker.querySelector(".season-turn")!;
      const rects = vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
        return (this === control ? [{}] : []) as unknown as DOMRectList;
      });
      out();
      seasonSwitch().focus();
      act(() => seasonSwitch().click());
      expect(document.activeElement).toBe(control);
      rects.mockRestore();
      picker.remove();
    });
  }
});

describe("where the keyboard is as it drops", () => {
  it("takes the focus when nothing has it, so it is read out and Tab goes on into it", () => {
    out();
    expect(document.activeElement).toBe(bookmark());
  });

  it("leaves the focus where the visitor is", () => {
    const field = document.body.appendChild(document.createElement("input"));
    field.focus();
    out();
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it("takes it when where the visitor was leaves the page: the consent banner's button, pressed as it drops", async () => {
    const banner = document.body.appendChild(document.createElement("div"));
    const accept = banner.appendChild(document.createElement("button"));
    accept.focus();
    out();
    expect(document.activeElement).toBe(accept);
    await act(async () => banner.remove());
    expect(document.activeElement).toBe(bookmark());
  });

  it("not once the visitor has gone on somewhere else themselves", async () => {
    const banner = document.body.appendChild(document.createElement("div"));
    const accept = banner.appendChild(document.createElement("button"));
    const field = document.body.appendChild(document.createElement("input"));
    accept.focus();
    out();
    act(() => field.focus());
    await act(async () => banner.remove());
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it("not once it is put away", async () => {
    const banner = document.body.appendChild(document.createElement("div"));
    const accept = banner.appendChild(document.createElement("button"));
    accept.focus();
    out();
    escape();
    expect(bookmark()).toBeNull();
    await act(async () => banner.remove());
    expect(document.activeElement).toBe(document.body);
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
        { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: READ_MS, actions: 0, drops_again: false },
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
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "escape", out_ms: 0, actions: 0 }, { beforeUnload: false }]]);
  });

  it("going to another page in the same visit leaves it behind, once", () => {
    out();
    wait(READ_MS + 4_000);
    unmount();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed")).toEqual([
      [
        "season_prompt_closed",
        { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: READ_MS + 4_000, actions: 0, drops_again: false },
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
      ["season_prompt_closed", { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: 80, actions: 0, drops_again: true }, { beforeUnload: true }],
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

describe("the site's storage emptied under the page, with the bookmark out", () => {
  /** What every open page of the site hears when storage changes somewhere else. */
  function storageSays(init: StorageEventInit) {
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", init));
    });
  }
  /** The browser's own "Delete browsing data", or its developer tools: all of the site's local storage, gone. */
  function cleared() {
    window.localStorage.clear();
    storageSays({ key: null, newValue: null, storageArea: window.localStorage });
  }

  it("the reload that follows writes nothing back: the next load is a first visit, and the bookmark drops", () => {
    out();
    wait(READ_MS + 3_000); // read, as far as the page knows: it would have put it away for good
    cleared();
    pageHide();
    expect(asked()).toBeNull();
    expect(calls("season_prompt_closed")).toEqual([
      [
        "season_prompt_closed",
        { how: "left_page", left_by: "unknown", pulled_down: false, out_ms: READ_MS + 3_000, actions: 0, drops_again: true },
        { beforeUnload: true },
      ],
    ]);

    unmount();
    render();
    wait(PROMPT_AFTER_MS);
    expect(bookmark()).not.toBeNull();
    expect(calls("season_prompt_shown")).toHaveLength(2);
  });

  it("nor does a page that goes moments after it came: nothing counts it as seen once already", () => {
    out();
    cleared();
    wait(80);
    pageHide();
    expect(asked()).toBeNull();
    expect(calls("season_prompt_closed")[0][1]).toMatchObject({ out_ms: 80, drops_again: true });
  });

  it("cleared before it came out, the same", () => {
    render();
    cleared();
    wait(PROMPT_AFTER_MS);
    expect(bookmark()).not.toBeNull();
    wait(READ_MS);
    pageHide();
    expect(asked()).toBeNull();
  });

  it("going to another page of the site after it, the same", () => {
    out();
    wait(READ_MS);
    cleared();
    unmount();
    expect(asked()).toBeNull();
    expect(calls("season_prompt_closed")[0][1]).toMatchObject({ how: "left_page", drops_again: true });
  });

  it("only its own answer taken out of storage (the developer tools), the same", () => {
    out();
    wait(READ_MS);
    storageSays({ key: ASKED_KEY, oldValue: GLIMPSED, newValue: null, storageArea: window.localStorage });
    pageHide();
    expect(asked()).toBeNull();
  });

  it("answered on the page after that, it is answered: that is the visitor's choice now", () => {
    out();
    cleared();
    escape();
    expect(asked()).toBe("1");
  });

  it("is not another key changing, its answer written in another tab, or the tab's session storage emptied", () => {
    out();
    wait(READ_MS);
    storageSays({ key: "denot-season", oldValue: "autumn", newValue: null, storageArea: window.localStorage });
    storageSays({ key: ASKED_KEY, oldValue: null, newValue: GLIMPSED, storageArea: window.localStorage });
    storageSays({ key: null, newValue: null, storageArea: window.sessionStorage });
    pageHide();
    expect(asked()).toBe("1");
    expect(calls("season_prompt_closed")[0][1]).toMatchObject({ drops_again: false });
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
    expect(closed()).toEqual({ how: "left_page", left_by: "browser", pulled_down: true, out_ms: 80, actions: 0, drops_again: true });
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
    expect(closed()).toEqual({ how: "left_page", left_by: "link", left_as: "push", pulled_down: false, out_ms: 0, actions: 0, drops_again: true });
  });

  it("stops listening once it is put away", () => {
    out();
    escape();
    navigate("reload");
    pageHide();
    expect(calls("season_prompt_closed")).toEqual([["season_prompt_closed", { how: "escape", out_ms: 0, actions: 0 }, { beforeUnload: false }]]);
  });
});

describe("going on browsing with it out", () => {
  /** The page scrolled to y, as one movement: a scroll event every frame on the way (one event: a jump). */
  function scrollTo(y: number, frames = 6) {
    const start = window.scrollY;
    for (let step = 1; step <= frames; step++) {
      act(() => {
        Object.defineProperty(window, "scrollY", { configurable: true, value: start + ((y - start) * step) / frames });
        window.dispatchEvent(new Event("scroll"));
        if (step < frames) vi.advanceTimersByTime(16);
      });
    }
  }
  /** One scroll down, then a pause long enough to make the next thing its own action. */
  const scroll = (by = 300) => {
    scrollTo(window.scrollY + by);
    wait(ACTION_GAP_MS + 1);
  };
  /** Something on the page, outside the bookmark and the picker. */
  const elsewhere = () => document.body.appendChild(Object.assign(document.createElement("button"), { textContent: "Elsewhere" }));
  const click = (target: Element = document.body) =>
    act(() => {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
  const pause = () => wait(ACTION_GAP_MS + 1);
  const closed = () => calls("season_prompt_closed");

  it("asks for at least 8 seconds and the third action: not shorter", () => {
    expect(STAY_MS).toBeGreaterThanOrEqual(8000);
    expect(ROLL_UP_ON_ACTION).toBe(3);
  });

  it("keeps still and it stays, however long", () => {
    out();
    wait(10 * 60_000);
    expect(bookmark()).not.toBeNull();
    expect(asked()).toBeNull();
    expect(closed()).toHaveLength(0);
  });

  it("stays for STAY_MS whatever the visitor does, to the millisecond: scrolling, clicking and tabbing on", () => {
    out();
    const shownAt = Date.now();
    const button = elsewhere();
    for (let i = 0; i < 4; i++) scroll();
    click();
    pause();
    act(() => button.focus());
    pause();
    expect(bookmark()).not.toBeNull();
    // A scroll that counts the very moment before STAY_MS is up: still out.
    wait(shownAt + STAY_MS - 1 - Date.now());
    scrollTo(window.scrollY + 300, 1);
    expect(bookmark()).not.toBeNull();
    expect(asked()).toBeNull();
    expect(closed()).toHaveLength(0);
    // The same scroll going on as STAY_MS is up: the visitor is browsing on, and it rolls up.
    wait(1);
    scrollTo(window.scrollY + 40, 1);
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "scrolled", out_ms: STAY_MS, actions: 7 });
  });

  it("then rolls up on the next action, for the visitor was already browsing on, and says so", () => {
    out();
    const shownAt = Date.now();
    scroll();
    scroll();
    scroll();
    wait(STAY_MS);
    // Keeping still past STAY_MS, it does not go by itself.
    expect(bookmark()).not.toBeNull();
    const at = Date.now() - shownAt;
    scroll();
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
    expect(at).toBeGreaterThan(STAY_MS);
    expect(closed()).toEqual([["season_prompt_closed", { how: "scrolled", out_ms: at, actions: 4 }, { beforeUnload: false }]]);
  });

  it("after STAY_MS, a visitor who had kept still takes three actions to roll it up: one or two leave it out", () => {
    out();
    wait(STAY_MS);
    scroll();
    expect(bookmark()).not.toBeNull();
    click();
    pause();
    expect(bookmark()).not.toBeNull();
    scroll();
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "scrolled", actions: 3 });
  });

  it("names the action that rolled it up: a click elsewhere", () => {
    out();
    wait(STAY_MS);
    scroll();
    scroll();
    click();
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "clicked_away", actions: 3 });
  });

  it("names the action that rolled it up: Tab taking the focus out of it", () => {
    out();
    const [one, two, three] = [elsewhere(), elsewhere(), elsewhere()];
    wait(STAY_MS);
    act(() => one.focus());
    pause();
    act(() => two.focus());
    pause();
    expect(bookmark()).not.toBeNull();
    act(() => three.focus());
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "tabbed_away", actions: 3 });
  });

  it("counts one scroll as one action, however many scroll events it fires and however far it goes", () => {
    out();
    wait(STAY_MS);
    scrollTo(4000); // one long movement
    scrollTo(9000); // and on, without a pause: the same scroll
    expect(bookmark()).not.toBeNull();
    pause();
    scroll();
    expect(bookmark()).not.toBeNull();
    scroll();
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ actions: 3 });
  });

  it("does not count a nudge: a scroll of SCROLL_AWAY_PX or less", () => {
    out();
    wait(STAY_MS);
    for (let i = 0; i < 6; i++) scroll(i % 2 ? -SCROLL_AWAY_PX : SCROLL_AWAY_PX);
    expect(bookmark()).not.toBeNull();
    expect(asked()).toBeNull();
  });

  it("counts a click and what it brings (focus, a scroll to where it leads) as one action", () => {
    out();
    const link = elsewhere();
    wait(STAY_MS);
    for (let i = 0; i < 2; i++) {
      act(() => link.focus());
      click(link);
      scrollTo(window.scrollY + 600);
      act(() => link.blur());
      pause();
    }
    expect(bookmark()).not.toBeNull();
    click(link);
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "clicked_away", actions: 3 });
  });

  it("names a click that lands on something focusable for the click, not for Tab: its focus comes first", () => {
    out();
    const link = elsewhere();
    wait(STAY_MS);
    scroll();
    scroll();
    act(() => {
      link.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      link.focus(); // the press gives the focus, and the action is counted here
    });
    expect(bookmark()).toBeNull();
    click(link);
    expect(closed()).toHaveLength(1);
    expect(closed()[0][1]).toMatchObject({ how: "clicked_away", actions: 3 });
  });

  it("does not take a touch starting a swipe for a click away", () => {
    out();
    wait(STAY_MS);
    for (let i = 0; i < 6; i++) {
      act(() => {
        document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      });
      pause();
    }
    expect(bookmark()).not.toBeNull();
  });

  it("does not count what is done on the bookmark itself or on the picker, its clasp", () => {
    const picker = document.body.appendChild(document.createElement("div"));
    picker.setAttribute("data-season-controls", "nav");
    picker.innerHTML = '<fieldset class="season-picker"><input type="radio" name="s" checked></fieldset>';
    out();
    wait(STAY_MS);
    for (let i = 0; i < 4; i++) {
      click(bookmark()!.querySelector(".bm-paper")!);
      pause();
      click(picker.querySelector("fieldset")!);
      pause();
      act(() => seasonSwitch().focus());
      pause();
    }
    expect(bookmark()).not.toBeNull();
  });

  it("Escape still puts it away at once, before STAY_MS", () => {
    out();
    wait(1_000);
    escape();
    expect(bookmark()).toBeNull();
    expect(closed()).toEqual([["season_prompt_closed", { how: "escape", out_ms: 1_000, actions: 0 }, { beforeUnload: false }]]);
  });

  it("changing season still answers it at once, before STAY_MS", () => {
    out();
    scroll();
    act(() => seasonSwitch().click());
    expect(bookmark()).toBeNull();
    expect(closed()[0][1]).toMatchObject({ how: "switched", actions: 1 });
  });

  it("says how many actions the visitor had taken when the page went with it out", () => {
    out();
    scroll();
    click();
    pause();
    wait(READ_MS);
    pageHide();
    expect(closed()[0][1]).toMatchObject({ how: "left_page", actions: 2, drops_again: false });
  });

  it("with reduced motion, the same: it stays STAY_MS and goes on the third action", () => {
    reduced = true;
    render();
    wait(1200);
    expect(bookmark()).not.toBeNull();
    scroll();
    scroll();
    scroll();
    expect(bookmark()).not.toBeNull();
    wait(STAY_MS);
    expect(bookmark()).not.toBeNull();
    click();
    expect(bookmark()).toBeNull();
    expect(asked()).toBe("1");
  });
});
