import { describe, expect, it } from "vitest";
import { SEASON_BOOT_SCRIPT } from "./boot";
import { coverMap, sceneRandom } from "./scene/cover";
import {
  DEFAULT_SEASON,
  FOLLOW,
  NIGHT_RGB,
  NON_AUTUMN_SEASONS,
  SEASONS,
  THEME_COLOR,
  VISIT_GAP_MS,
  follows,
  hemisphereForTimeZone,
  isSeason,
  previewLapsed,
  seasonOrDefault,
  seasonForDate,
  seasonToShow,
  type Hemisphere,
} from "./season";
import { FESTIVE_KEY, PREVIEW_KEY, PREVIEW_AWAY_KEY, SEASON_KEY } from "./storage";

const day = (month: number, date = 15) => new Date(2026, month - 1, date);

describe("seasonForDate", () => {
  it("uses meteorological seasons in the north", () => {
    expect(seasonForDate(day(12, 1))).toBe("winter");
    expect(seasonForDate(day(2, 28))).toBe("winter");
    expect(seasonForDate(day(3, 1))).toBe("spring");
    expect(seasonForDate(day(5, 31))).toBe("spring");
    expect(seasonForDate(day(6, 1))).toBe("summer");
    expect(seasonForDate(day(8, 31))).toBe("summer");
    expect(seasonForDate(day(9, 1))).toBe("autumn");
    expect(seasonForDate(day(11, 30))).toBe("autumn");
  });

  it("is the opposite season in the south", () => {
    expect(seasonForDate(day(12), "south")).toBe("summer");
    expect(seasonForDate(day(4), "south")).toBe("autumn");
    expect(seasonForDate(day(7), "south")).toBe("winter");
    expect(seasonForDate(day(10), "south")).toBe("spring");
  });
});

describe("hemisphereForTimeZone", () => {
  it.each(["Australia/Sydney", "Pacific/Auckland", "America/Sao_Paulo", "America/Argentina/Cordoba", "Africa/Johannesburg", "Antarctica/Troll"])(
    "%s is southern",
    (zone) => expect(hemisphereForTimeZone(zone)).toBe("south"),
  );

  it.each(["Europe/London", "America/New_York", "Asia/Tokyo", "Pacific/Honolulu", "America/Bogota", "", null, undefined])(
    "%s is northern",
    (zone) => expect(hemisphereForTimeZone(zone)).toBe("north"),
  );
});

describe("follows", () => {
  it("is true once the seasons are turned on, and for a season's name stored before previews", () => {
    expect(FOLLOW).toBe("follow");
    expect(follows(FOLLOW)).toBe(true);
    for (const season of SEASONS) expect(follows(season), season).toBe(true);
  });

  it("is false for nothing stored, or anything else", () => {
    for (const junk of [null, undefined, "", "Follow", "on", "monsoon", 1, {}]) expect(follows(junk), String(junk)).toBe(false);
  });
});

describe("previewLapsed", () => {
  const now = new Date(2026, 11, 10, 12);
  const ago = (ms: number) => String(now.getTime() - ms);

  it("is 30 minutes away: PostHog's own session gap", () => {
    expect(VISIT_GAP_MS).toBe(30 * 60 * 1000);
  });

  it("holds while the tab is on screen (nothing stored), however long", () => {
    expect(previewLapsed(null, now)).toBe(false);
    expect(previewLapsed(undefined, now)).toBe(false);
  });

  it("holds while the tab has been away 30 minutes or less", () => {
    expect(previewLapsed(ago(0), now)).toBe(false);
    expect(previewLapsed(ago(29 * 60 * 1000), now)).toBe(false);
    expect(previewLapsed(ago(VISIT_GAP_MS), now)).toBe(false);
  });

  it("is over after that", () => {
    expect(previewLapsed(ago(VISIT_GAP_MS + 1), now)).toBe(true);
    expect(previewLapsed(ago(24 * 60 * 60 * 1000), now)).toBe(true);
  });

  it("is over with a time stored that cannot be read", () => {
    for (const junk of ["", "soon", "-5", "1.5", "12abc", 1700000000000]) expect(previewLapsed(junk, now), String(junk)).toBe(true);
  });

  it("holds when the clock has been put back since", () => {
    expect(previewLapsed(String(now.getTime() + 60 * 60 * 1000), now)).toBe(false);
  });
});

describe("seasonToShow", () => {
  const at = (year: number, month: number, date = 15) => new Date(year, month - 1, date, 12);
  const now = at(2026, 12, 10);
  const away = String(now.getTime() - 60_000);
  const stale = String(now.getTime() - VISIT_GAP_MS - 1);
  const nothing = { follow: null, preview: null, previewAway: null };

  it("is autumn for good for a visitor who never turned the seasons on", () => {
    for (let month = 1; month <= 12; month++) {
      expect(seasonToShow(nothing, at(2027, month), "north")).toBe("autumn");
      expect(seasonToShow(nothing, at(2027, month), "south")).toBe("autumn");
      expect(seasonToShow({ ...nothing, follow: "monsoon" }, at(2027, month), "north")).toBe("autumn");
    }
  });

  it("is the season outside, all year round, once the seasons are on", () => {
    for (let month = 1; month <= 12; month++) {
      const when = at(2027, month);
      expect(seasonToShow({ ...nothing, follow: FOLLOW }, when, "north")).toBe(seasonForDate(when, "north"));
      expect(seasonToShow({ ...nothing, follow: FOLLOW }, when, "south")).toBe(seasonForDate(when, "south"));
    }
    expect(seasonToShow({ ...nothing, follow: FOLLOW }, at(2026, 12, 10), "north")).toBe("winter");
    expect(seasonToShow({ ...nothing, follow: FOLLOW }, at(2027, 3, 1), "north")).toBe("spring");
    expect(seasonToShow({ ...nothing, follow: FOLLOW }, at(2027, 3, 1), "south")).toBe("autumn");
  });

  it("follows the seasons for a choice stored before previews, whatever it was", () => {
    for (const season of SEASONS) {
      expect(seasonToShow({ ...nothing, follow: season }, at(2026, 12, 10), "north"), season).toBe("winter");
      expect(seasonToShow({ ...nothing, follow: season }, at(2027, 7), "north"), season).toBe("summer");
    }
  });

  it("shows a preview while its visit lasts, on screen or briefly away, whether or not the seasons are on", () => {
    for (const season of SEASONS) {
      expect(seasonToShow({ follow: FOLLOW, preview: season, previewAway: null }, now, "north")).toBe(season);
      expect(seasonToShow({ follow: FOLLOW, preview: season, previewAway: away }, now, "north")).toBe(season);
      expect(seasonToShow({ follow: null, preview: season, previewAway: away }, now, "south")).toBe(season);
    }
  });

  it("drops a preview whose visit is over: the season outside, or autumn", () => {
    expect(seasonToShow({ follow: FOLLOW, preview: "summer", previewAway: stale }, now, "north")).toBe("winter");
    expect(seasonToShow({ follow: FOLLOW, preview: "summer", previewAway: "soon" }, now, "north")).toBe("winter");
    expect(seasonToShow({ follow: null, preview: "summer", previewAway: stale }, now, "north")).toBe("autumn");
  });

  it("ignores a preview that is not a season", () => {
    expect(seasonToShow({ follow: FOLLOW, preview: "monsoon", previewAway: null }, now, "north")).toBe("winter");
    expect(seasonToShow({ follow: null, preview: "", previewAway: null }, now, "north")).toBe("autumn");
  });
});

describe("NON_AUTUMN_SEASONS", () => {
  it("is every season but autumn, in the seasons' order", () => {
    expect(NON_AUTUMN_SEASONS).toEqual(["winter", "spring", "summer"]);
  });
});

describe("seasonOrDefault", () => {
  it("returns a stored season and autumn for anything else", () => {
    for (const season of SEASONS) expect(seasonOrDefault(season)).toBe(season);
    for (const junk of [null, undefined, "", "Winter", "october", 3, {}]) {
      expect(seasonOrDefault(junk)).toBe(DEFAULT_SEASON);
    }
    expect(DEFAULT_SEASON).toBe("autumn");
  });

  it("has a night sky and a theme colour for every season", () => {
    for (const season of SEASONS) {
      expect(NIGHT_RGB[season]).toMatch(/^\d+,\d+,\d+$/);
      expect(THEME_COLOR[season]).toMatch(/^#[0-9A-F]{6}$/);
    }
    // Autumn is today's site, exactly.
    expect(NIGHT_RGB.autumn).toBe("21,12,42");
    expect(THEME_COLOR.autumn).toBe("#ECDBA9");
  });

  it("gives every season a night sky that is dark and never green", () => {
    for (const season of SEASONS) {
      const [r, g, b] = NIGHT_RGB[season].split(",").map(Number);
      // a night sky: near black, as dark as autumn's or darker
      expect(Math.max(r, g, b), season).toBeLessThanOrEqual(42);
      // black, blue or autumn's purple; green never leads
      expect(b, season).toBeGreaterThanOrEqual(g);
    }
    // Spring's is black: the night is not its leaves.
    expect(NIGHT_RGB.spring).toBe("11,12,16");
  });
});

/** The page's clock, time zone and this tab's sessionStorage, as the boot script reads them from `window`. */
type Where = { now?: Date; timeZone?: string | "throws"; session?: Record<string, string> | "throws" };

/** A Web Storage stand-in: `entries`, or one that throws on every read (storage blocked). */
function fakeStorage(entries: Record<string, string> | "throws") {
  return {
    getItem: (key: string) => {
      if (entries === "throws") throw new Error("blocked");
      return key in entries ? entries[key] : null;
    },
  };
}

/** Run the real boot string against a fake document, storage, clock and time zone. */
function boot(storage: Record<string, string> | "throws", { now = new Date(2026, 11, 10, 12), timeZone = "Europe/London", session = {} }: Where = {}) {
  const attrs: Record<string, string> = {};
  const metas: Record<string, string>[] = [];
  const document = {
    documentElement: { setAttribute: (k: string, v: string) => void (attrs[k] = v) },
    createElement: () => {
      const meta: Record<string, string> = {};
      return { setAttribute: (k: string, v: string) => void (meta[k] = v), meta };
    },
    head: { appendChild: (el: { meta: Record<string, string> }) => void metas.push(el.meta) },
  };
  // `new Date()` on the page is `now`
  function PageDate() {
    return new Date(now);
  }
  const window = {
    localStorage: fakeStorage(storage),
    sessionStorage: fakeStorage(session),
    Date: PageDate,
    Intl: {
      DateTimeFormat: () => {
        if (timeZone === "throws") throw new Error("no Intl");
        return { resolvedOptions: () => ({ timeZone }) };
      },
    },
  };
  new Function("window", "document", SEASON_BOOT_SCRIPT)(window, document);
  return { attrs, metas };
}

/** A preview in this tab, put away `ago` ms before `now` (a reload is the page put away a moment before). */
const previewing = (season: string, now: Date, ago = 60) => ({ [PREVIEW_KEY]: season, [PREVIEW_AWAY_KEY]: String(now.getTime() - ago) });

describe("the pre-paint boot script", () => {
  it("is plain ES5 with no template syntax", () => {
    expect(SEASON_BOOT_SCRIPT).not.toMatch(/=>|`|\bconst\b|\blet\b/);
  });

  it("always sets a season the page knows", () => {
    const now = new Date(2026, 11, 10, 12);
    const stores: Record<string, string>[] = [{}, { [SEASON_KEY]: FOLLOW }, { [SEASON_KEY]: "monsoon" }];
    const sessions: Record<string, string>[] = [{}, previewing("summer", now), previewing("monsoon", now)];
    for (const stored of stores) {
      for (const session of sessions) {
        expect(isSeason(boot(stored, { now, session }).attrs["data-season"])).toBe(true);
      }
    }
  });

  it("is autumn, with its theme colour, for a visitor who never turned the seasons on", () => {
    const stores: Record<string, string>[] = [{}, { [SEASON_KEY]: "nonsense" }, { [SEASON_KEY]: "" }, { [SEASON_KEY]: "AUTUMN" }];
    for (const stored of stores) {
      const { attrs, metas } = boot(stored);
      expect(attrs).toEqual({ "data-season": "autumn", "data-deco": "off" });
      expect(metas).toEqual([{ name: "theme-color", content: THEME_COLOR.autumn }]);
    }
  });

  it("agrees with seasonToShow() in every month and hemisphere, for every stored value, preview and time away", () => {
    const follow = [FOLLOW, ...SEASONS, "monsoon", "", undefined];
    const previews = [...SEASONS, "monsoon", "", undefined];
    const away: (number | "none" | "junk")[] = [0, 60_000, VISIT_GAP_MS, VISIT_GAP_MS + 1, 24 * 60 * 60 * 1000, -60 * 60 * 1000, "none", "junk"];
    const zones: [string | "throws", Hemisphere][] = [
      ["Europe/London", "north"],
      ["America/New_York", "north"],
      ["Australia/Sydney", "south"],
      ["America/Argentina/Cordoba", "south"],
      ["Pacific/Auckland", "south"],
      ["", "north"],
      ["throws", "north"],
    ];
    let checked = 0;
    for (let i = 0; i < 14; i++) {
      // every month from November 2026 to December 2027, on its first and last day
      for (const date of [1, 31]) {
        const now = new Date(2026, 10 + i, 1, 12);
        now.setDate(Math.min(date, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()));
        for (const [timeZone, hemisphere] of zones) {
          for (const stored of follow) {
            for (const preview of previews) {
              for (const ago of away) {
                const local: Record<string, string> = stored === undefined ? {} : { [SEASON_KEY]: stored };
                const session: Record<string, string> = {};
                if (preview !== undefined) session[PREVIEW_KEY] = preview;
                if (ago === "junk") session[PREVIEW_AWAY_KEY] = "soon";
                else if (ago !== "none") session[PREVIEW_AWAY_KEY] = String(now.getTime() - ago);
                const shown = boot(local, { now, timeZone, session }).attrs["data-season"];
                const expected = seasonToShow({ follow: local[SEASON_KEY] ?? null, preview: session[PREVIEW_KEY] ?? null, previewAway: session[PREVIEW_AWAY_KEY] ?? null }, now, hemisphere);
                expect(shown, `${stored} / previewing ${preview}, ${ago} away, at ${now.toDateString()} in ${timeZone}`).toBe(expected);
                checked++;
              }
            }
          }
        }
      }
    }
    expect(checked).toBe(14 * 2 * 7 * follow.length * previews.length * away.length);
  });

  it("follows the seasons, north and south, with the season's theme colour", () => {
    const on = { [SEASON_KEY]: FOLLOW };
    expect(boot(on, { now: new Date(2027, 1, 28, 23, 59) }).attrs["data-season"]).toBe("winter");
    expect(boot(on, { now: new Date(2027, 2, 1, 0, 0) }).attrs["data-season"]).toBe("spring");
    expect(boot(on, { now: new Date(2027, 2, 1), timeZone: "Australia/Sydney" }).attrs["data-season"]).toBe("autumn");
    expect(boot(on, { now: new Date(2027, 2, 1) }).metas).toEqual([{ name: "theme-color", content: THEME_COLOR.spring }]);
  });

  it("shows this tab's preview for the rest of its visit, and the season outside after it", () => {
    const now = new Date(2026, 11, 10, 12);
    const on = { [SEASON_KEY]: FOLLOW };
    expect(boot(on, { now, session: previewing("summer", now) }).attrs["data-season"]).toBe("summer");
    expect(boot(on, { now, session: previewing("summer", now) }).metas).toEqual([{ name: "theme-color", content: THEME_COLOR.summer }]);
    expect(boot(on, { now, session: previewing("summer", now, VISIT_GAP_MS + 1) }).attrs["data-season"]).toBe("winter");
  });

  it("follows the calendar in the north when the time zone cannot be read", () => {
    expect(boot({ [SEASON_KEY]: FOLLOW }, { now: new Date(2027, 6, 1), timeZone: "throws" }).attrs).toEqual({ "data-season": "summer", "data-deco": "off" });
  });

  it("still reads Festive, following the seasons or not", () => {
    expect(boot({ [SEASON_KEY]: FOLLOW, [FESTIVE_KEY]: "on" }, { now: new Date(2027, 3, 1), timeZone: "throws" }).attrs).toEqual({ "data-season": "spring", "data-deco": "on" });
    expect(boot({ [FESTIVE_KEY]: "on" }).attrs["data-deco"]).toBe("on");
  });

  it("turns decorations on only for the stored value 'on'", () => {
    expect(boot({ [FESTIVE_KEY]: "on" }).attrs["data-deco"]).toBe("on");
    expect(boot({ [FESTIVE_KEY]: "yes" }).attrs["data-deco"]).toBe("off");
  });

  it("falls back to autumn when storage throws", () => {
    expect(boot("throws", { session: "throws" }).attrs).toEqual({ "data-season": "autumn", "data-deco": "off" });
  });

  it("reads each storage alone when only the other is blocked", () => {
    const now = new Date(2026, 11, 10, 12);
    expect(boot("throws", { now, session: previewing("spring", now) }).attrs["data-season"]).toBe("spring");
    expect(boot({ [SEASON_KEY]: FOLLOW, [FESTIVE_KEY]: "on" }, { now, session: "throws" }).attrs).toEqual({ "data-season": "winter", "data-deco": "on" });
  });
});

describe("coverMap", () => {
  it("fills a wide box by width and crops the height around the focus", () => {
    const map = coverMap(1536, 512, 1536, 1024, 0.5, 0.6);
    expect(map.scale).toBe(1);
    expect(map.x(0)).toBe(0);
    expect(map.x(1)).toBe(1536);
    // 512 px of the 1024 px image are hidden; 60% of that above the box.
    expect(map.y(0)).toBeCloseTo(-307.2);
    expect(map.y(1)).toBeCloseTo(716.8);
  });

  it("fills a tall box by height and crops the sides", () => {
    const map = coverMap(400, 800, 1536, 1024, 0.5, 0.5);
    expect(map.scale).toBeCloseTo(0.78125);
    expect(map.y(0)).toBeCloseTo(0);
    expect(map.y(1)).toBeCloseTo(800);
    expect(map.x(0.5)).toBeCloseTo(200);
    expect(map.x(0)).toBeCloseTo(-400);
  });

  it("holds the piece size between 0.7 and 1.3", () => {
    expect(coverMap(300, 200, 1536, 1024).unit).toBe(0.7);
    expect(coverMap(4000, 3000, 1536, 1024).unit).toBe(1.3);
    expect(coverMap(1275, 850, 1536, 1024).unit).toBeCloseTo(1, 1);
  });

  it("sceneRandom() repeats", () => {
    const a = sceneRandom(71);
    const b = sceneRandom(71);
    const run = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(run);
    run.forEach((n) => {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    });
  });
});
