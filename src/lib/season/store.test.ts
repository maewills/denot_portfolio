/**
 * A change of season (store.ts, docs/seasons.md): through night and in place
 * on most pages; on the home page, whose hero opens on its own night, the
 * page starts again from the top at full dark, so the opening plays again in
 * the new season.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics", () => ({
  EVENTS: { seasonChanged: "season_changed", festiveToggled: "decorations_toggled" },
  track: vi.fn(),
}));

type Store = typeof import("./store");
let store: Store;
let track: ReturnType<typeof vi.fn>;
let nights: CustomEvent<import("./store").NightDetail>[];
let startAgain: ReturnType<typeof vi.fn>;

/** SeasonNight's part: take the change on and remember it, to swap at "full dark". */
const takeNight = (event: CustomEvent<import("./store").NightDetail>) => {
  event.preventDefault();
  nights.push(event);
};

function motion(allowed: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") ? !allowed : false, media: query }));
}

const season = () => document.documentElement.getAttribute("data-season");
const stored = () => window.localStorage.getItem("denot-season");
const previewed = () => window.sessionStorage.getItem("denot-season-preview");

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  // 10 December 2026, in London: winter outside
  vi.setSystemTime(new Date(2026, 11, 10, 12));
  vi.spyOn(Intl, "DateTimeFormat").mockReturnValue({ resolvedOptions: () => ({ timeZone: "Europe/London" }) } as Intl.DateTimeFormat);
  store = await import("./store");
  track = (await import("@/lib/analytics")).track as unknown as ReturnType<typeof vi.fn>;
  track.mockClear();
  startAgain = vi.fn();
  vi.spyOn(store.pageReload, "startAgain").mockImplementation(startAgain);
  nights = [];
  window.addEventListener(store.SEASON_NIGHT_EVENT, takeNight);
  document.documentElement.setAttribute("data-season", "autumn");
  document.body.innerHTML = "";
  window.localStorage.clear();
  window.sessionStorage.clear();
  motion(true);
});

/** Lets the wait for the event to leave run out. */
const settle = () => vi.advanceTimersByTimeAsync(0);

afterEach(() => {
  window.removeEventListener(store.SEASON_NIGHT_EVENT, takeNight);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a change of season on a page without an opening", () => {
  it("passes through night and swaps in place at full dark", () => {
    store.setSeason("winter");
    // the season outside: the seasons are on, and there is nothing to preview
    expect(stored()).toBe("follow");
    expect(previewed()).toBeNull();
    expect(nights).toHaveLength(1);
    expect(nights[0].detail).toMatchObject({ season: "winter", restart: false });
    // nothing changes before full dark
    expect(season()).toBe("autumn");
    nights[0].detail.swap();
    expect(season()).toBe("winter");
    expect(startAgain).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith("season_changed", { season: "winter", from: "autumn", source: "picker" }, { beforeUnload: false });
  });

  it("swaps at once with reduced motion", () => {
    motion(false);
    store.setSeason("spring", "prompt");
    expect(nights).toHaveLength(0);
    expect(season()).toBe("spring");
    expect(startAgain).not.toHaveBeenCalled();
  });

  it("does nothing for the season already shown", () => {
    const chosen = vi.fn();
    window.addEventListener(store.SEASON_CHOSEN_EVENT, chosen);
    store.setSeason("autumn");
    window.removeEventListener(store.SEASON_CHOSEN_EVENT, chosen);
    expect(nights).toHaveLength(0);
    expect(track).not.toHaveBeenCalled();
    expect(stored()).toBeNull();
    expect(chosen).not.toHaveBeenCalled();
  });

  it("says a season was chosen at once, before dusk falls, with where it was chosen", () => {
    const chosen: CustomEvent<import("./store").ChosenDetail>[] = [];
    const onChosen = (event: CustomEvent<import("./store").ChosenDetail>) => chosen.push(event);
    window.addEventListener(store.SEASON_CHOSEN_EVENT, onChosen);
    store.setSeason("winter", "prompt");
    window.removeEventListener(store.SEASON_CHOSEN_EVENT, onChosen);
    expect(chosen.map((event) => event.detail)).toEqual([{ season: "winter", source: "prompt" }]);
    expect(season()).toBe("autumn"); // still before full dark
  });
});

describe("a change of season on the home page", () => {
  beforeEach(() => {
    document.body.innerHTML = '<section id="hero" data-season-opening=""></section>';
  });

  it("knows the page has an opening", () => {
    vi.mocked(store.pageReload.startAgain).mockRestore();
    expect(store.pageReload.hasOpening()).toBe(true);
    document.body.innerHTML = "";
    expect(store.pageReload.hasOpening()).toBe(false);
  });

  it("falls to night, then starts the page again instead of swapping in place", async () => {
    store.setSeason("winter");
    expect(stored()).toBe("follow");
    expect(nights).toHaveLength(1);
    expect(nights[0].detail).toMatchObject({ season: "winter", restart: true });
    // The event leaves before the page does.
    expect(track).toHaveBeenCalledWith("season_changed", { season: "winter", from: "autumn", source: "picker" }, { beforeUnload: true });
    await settle();
    expect(startAgain).not.toHaveBeenCalled();

    nights[0].detail.swap();
    await settle();
    expect(startAgain).toHaveBeenCalledOnce();
    // The reload brings the new season; this page is not repainted on its way out.
    expect(season()).toBe("autumn");
  });

  it("changes in place after all if the page is somehow still here", async () => {
    store.setSeason("summer");
    nights[0].detail.swap();
    await vi.advanceTimersByTimeAsync(store.RESTART_GRACE_MS - 1);
    expect(season()).toBe("autumn");
    await vi.advanceTimersByTimeAsync(1);
    expect(season()).toBe("summer");
  });

  it("starts again at once with reduced motion", async () => {
    motion(false);
    store.setSeason("spring", "prompt");
    expect(nights).toHaveLength(0);
    await settle();
    expect(startAgain).toHaveBeenCalledOnce();
    expect(season()).toBe("autumn");
  });

  it("keeps the latest choice made during dusk, even back to the season shown", async () => {
    store.setSeason("winter");
    store.setSeason("autumn");
    expect(nights).toHaveLength(2);
    // autumn in December: a preview, for the page that starts again
    expect(stored()).toBe("follow");
    expect(previewed()).toBe("autumn");
    expect(track).toHaveBeenLastCalledWith("season_changed", { season: "autumn", from: "winter", source: "picker" }, { beforeUnload: true });
    nights[1].detail.swap();
    await settle();
    expect(startAgain).toHaveBeenCalledOnce();
  });

});

describe("starting again", () => {
  it("reloads without the browser putting back the scroll, then settles once loaded", async () => {
    vi.mocked(store.pageReload.startAgain).mockRestore();
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    window.history.scrollRestoration = "auto";
    store.pageReload.startAgain();
    expect(window.history.scrollRestoration).toBe("manual");
    expect(window.sessionStorage.getItem(store.STARTED_AGAIN_KEY)).toBe("1");
    expect(reload).toHaveBeenCalledOnce();

    // the page loads again (document.readyState is "complete" here)
    store.pageReload.settle();
    expect(window.sessionStorage.getItem(store.STARTED_AGAIN_KEY)).toBeNull();
    await settle();
    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("leaves the browser's scroll alone on an ordinary visit", async () => {
    window.history.scrollRestoration = "manual";
    store.pageReload.settle();
    await settle();
    expect(window.history.scrollRestoration).toBe("manual");
    window.history.scrollRestoration = "auto";
  });
});

describe("Festive", () => {
  it("never starts the page again", () => {
    document.body.innerHTML = '<section data-season-opening=""></section>';
    store.setFestive(true);
    expect(document.documentElement.getAttribute("data-deco")).toBe("on");
    expect(startAgain).not.toHaveBeenCalled();
  });
});

describe("a page React has to draw again", () => {
  // React owns <html>: drawing the page again in the browser (a hydration that
  // fails) writes back the server's autumn and Festive off, over the visitor's
  // choice. SeasonKeeper puts the stored choice back before the browser paints.
  const redraw = () => {
    document.documentElement.setAttribute("data-season", "autumn");
    document.documentElement.setAttribute("data-deco", "off");
    document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  };
  let stopListening = () => {};
  afterEach(() => stopListening());
  const changes = () => {
    const seen: string[] = [];
    stopListening = store.subscribeToSeason(() => seen.push(season() ?? ""));
    return seen;
  };

  it("keeps the visitor's season and Festive", async () => {
    window.localStorage.setItem("denot-season", "follow");
    window.localStorage.setItem("denot-decorations", "on");
    redraw();
    const seen = changes();
    expect(store.restoreStoredSeason()).toBe(true);
    expect(season()).toBe("winter");
    expect(document.documentElement.getAttribute("data-deco")).toBe("on");
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe((await import("./season")).THEME_COLOR.winter);
    // React's subscribers hear of it once
    expect(seen).toEqual(["winter"]);
    // and nothing is stored or tracked: it is the same choice
    expect(stored()).toBe("follow");
    expect(track).not.toHaveBeenCalled();
  });

  it("keeps a preview", () => {
    window.localStorage.setItem("denot-season", "follow");
    window.sessionStorage.setItem("denot-season-preview", "summer");
    redraw();
    expect(store.restoreStoredSeason()).toBe(true);
    expect(season()).toBe("summer");
  });

  it("changes nothing when the page already shows the visitor's season", () => {
    window.localStorage.setItem("denot-season", "follow");
    document.documentElement.setAttribute("data-season", "winter");
    document.documentElement.setAttribute("data-deco", "off");
    const seen = changes();
    expect(store.restoreStoredSeason()).toBe(false);
    expect(seen).toEqual([]);
  });

  it("leaves a first visit in autumn", () => {
    redraw();
    expect(store.restoreStoredSeason()).toBe(false);
    expect(season()).toBe("autumn");
    expect(document.documentElement.getAttribute("data-deco")).toBe("off");
  });
});

describe("a change of season, and the seasons turned on", () => {
  it("turns the seasons on, and previews a season that is not the one outside", () => {
    motion(false);
    store.setSeason("summer");
    expect(stored()).toBe("follow");
    expect(previewed()).toBe("summer");
    expect(window.localStorage.getItem("denot-season-month")).toBeNull();
  });

  it("moves a page left open on to the new season, and says nothing of it", () => {
    window.localStorage.setItem("denot-season", "follow");
    vi.setSystemTime(new Date(2027, 1, 28, 23, 30));
    document.documentElement.setAttribute("data-season", "winter");
    document.documentElement.setAttribute("data-deco", "off");
    const seen: string[] = [];
    const stop = store.subscribeToSeason(() => seen.push(season() ?? ""));
    // still February: winter
    expect(store.restoreStoredSeason()).toBe(false);
    vi.setSystemTime(new Date(2027, 2, 1, 8));
    // March: spring, with spring's bars
    expect(store.restoreStoredSeason()).toBe(true);
    stop();
    expect(season()).toBe("spring");
    expect(seen).toEqual(["spring"]);
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe("#F6EFE0");
    // nothing stored, and no change of the visitor's reported
    expect(stored()).toBe("follow");
    expect(track).not.toHaveBeenCalled();
  });

  it("moves a page on from a preview whose tab was away more than 30 minutes", async () => {
    motion(false);
    store.setSeason("summer");
    expect(season()).toBe("summer");
    const { markPreviewAway } = await import("./storage");
    markPreviewAway();
    vi.setSystemTime(new Date(2026, 11, 10, 12, 29));
    expect(store.restoreStoredSeason()).toBe(false);
    expect(season()).toBe("summer");
    vi.setSystemTime(new Date(2026, 11, 10, 12, 31));
    expect(store.restoreStoredSeason()).toBe(true);
    expect(season()).toBe("winter");
    // the visitor changed nothing: only their own change was reported
    expect(track).toHaveBeenCalledTimes(1);
  });

  it("follows another tab turning the seasons on, unless this one is previewing", () => {
    store.restoreStoredSeason();
    expect(season()).toBe("autumn");
    const stop = store.subscribeToSeason(() => {});
    // another tab turns the seasons on: this one shows the season outside
    window.localStorage.setItem("denot-season", "follow");
    window.dispatchEvent(new StorageEvent("storage", { key: "denot-season", oldValue: null, newValue: "follow", storageArea: window.localStorage }));
    expect(season()).toBe("winter");
    // previewing summer here, it stays on its preview
    window.sessionStorage.setItem("denot-season-preview", "summer");
    store.restoreStoredSeason();
    window.dispatchEvent(new StorageEvent("storage", { key: "denot-season", oldValue: "follow", newValue: "follow", storageArea: window.localStorage }));
    expect(season()).toBe("summer");
    // the site's storage emptied there: nothing to follow, the page stays as it is
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: window.localStorage }));
    window.dispatchEvent(new StorageEvent("storage", { key: "denot-season", oldValue: "follow", newValue: null, storageArea: window.localStorage }));
    expect(season()).toBe("summer");
    stop();
  });

  it("never steps on a change of season on its way", () => {
    window.localStorage.setItem("denot-season", "follow");
    store.setSeason("summer");
    // dusk is falling: summer is chosen and stored, not yet shown
    expect(nights).toHaveLength(1);
    expect(season()).toBe("autumn");
    expect(store.restoreStoredSeason()).toBe(false);
    expect(season()).toBe("autumn");
    // full dark: the visitor's change
    nights[0].detail.swap();
    expect(season()).toBe("summer");
    expect(store.restoreStoredSeason()).toBe(false);
  });
});
