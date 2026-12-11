import { describe, expect, it } from "vitest";
import { SEASON_BOOT_SCRIPT } from "./boot";
import { coverMap, sceneRandom } from "./scene/cover";
import {
  DEFAULT_SEASON,
  NIGHT_RGB,
  NON_AUTUMN_SEASONS,
  SEASONS,
  SEASONS_BEGAN,
  THEME_COLOR,
  hemisphereForTimeZone,
  isSeason,
  monthOf,
  seasonNumber,
  seasonOrDefault,
  seasonForDate,
  seasonToShow,
  type Hemisphere,
} from "./season";
import { CHOSEN_IN_KEY, FESTIVE_KEY, SEASON_KEY } from "./storage";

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

describe("seasonNumber", () => {
  it("is one season from December to February, across the new year", () => {
    const winter = seasonNumber(2026, 11);
    expect(seasonNumber(2027, 0)).toBe(winter);
    expect(seasonNumber(2027, 1)).toBe(winter);
  });

  it("goes up by one at the start of each December, March, June and September", () => {
    const winter = seasonNumber(2026, 11);
    expect(seasonNumber(2026, 10)).toBe(winter - 1); // November: autumn
    expect(seasonNumber(2027, 2)).toBe(winter + 1); // March: spring
    expect(seasonNumber(2027, 5)).toBe(winter + 2); // June: summer
    expect(seasonNumber(2027, 8)).toBe(winter + 3); // September: autumn
    expect(seasonNumber(2027, 11)).toBe(winter + 4); // the next winter, a different one
  });

  it("has every month of a season agree with seasonForDate, in every year", () => {
    for (let year = 2025; year <= 2030; year++) {
      for (let month = 0; month < 12; month++) {
        const n = seasonNumber(year, month);
        const next = month === 11 ? seasonNumber(year + 1, 0) : seasonNumber(year, month + 1);
        const sameSeason = seasonForDate(new Date(year, month, 15)) === seasonForDate(new Date(year, month + 1, 15));
        expect(next - n, `${year}-${month + 1}`).toBe(sameSeason ? 0 : 1);
      }
    }
  });
});

describe("monthOf", () => {
  it("writes the month on the visitor's own clock, as it is stored", () => {
    expect(monthOf(new Date(2026, 11, 31, 23, 59))).toBe("2026-12");
    expect(monthOf(new Date(2027, 0, 1, 0, 0))).toBe("2027-01");
    expect(monthOf(new Date(2027, 8, 1))).toBe("2027-09");
  });
});

describe("seasonToShow", () => {
  const at = (year: number, month: number, date = 15) => new Date(year, month - 1, date);

  it("is autumn for a visitor who never chose, whatever the date", () => {
    for (const month of [1, 4, 7, 10, 12]) {
      for (const choice of [null, undefined, "", "monsoon", "Winter"]) {
        expect(seasonToShow(choice, "2026-12", at(2027, month), "north")).toBe("autumn");
        expect(seasonToShow(choice, null, at(2027, month), "south")).toBe("autumn");
      }
    }
  });

  it("holds a choice for the rest of the season it was made in, whatever it is", () => {
    // winter chosen on 10 December: winter to the last day of February
    expect(seasonToShow("winter", "2026-12", at(2026, 12, 31), "north")).toBe("winter");
    expect(seasonToShow("winter", "2026-12", at(2027, 1), "north")).toBe("winter");
    expect(seasonToShow("winter", "2026-12", at(2027, 2, 28), "north")).toBe("winter");
    // a season other than the one outside, chosen for fun, holds as long
    expect(seasonToShow("summer", "2026-12", at(2027, 2, 28), "north")).toBe("summer");
    expect(seasonToShow("autumn", "2027-01", at(2027, 2), "south")).toBe("autumn");
  });

  it("follows the calendar once the season it was chosen in is over", () => {
    // winter chosen in December, the visitor back in the spring
    expect(seasonToShow("winter", "2026-12", at(2027, 3, 1), "north")).toBe("spring");
    expect(seasonToShow("winter", "2026-12", at(2027, 4), "north")).toBe("spring");
    // and on, as the seasons turn, until they choose again
    expect(seasonToShow("winter", "2026-12", at(2027, 7), "north")).toBe("summer");
    expect(seasonToShow("winter", "2026-12", at(2027, 10), "north")).toBe("autumn");
    expect(seasonToShow("winter", "2026-12", at(2027, 12), "north")).toBe("winter");
    // summer chosen for fun in December is not summer again next December
    expect(seasonToShow("summer", "2026-12", at(2027, 12), "north")).toBe("winter");
    // in the south, their own season: March is autumn in Sydney
    expect(seasonToShow("summer", "2026-12", at(2027, 3), "south")).toBe("autumn");
  });

  it("counts a choice stored with no month as made when seasons began, December 2026", () => {
    expect(SEASONS_BEGAN).toBe("2026-12");
    expect(seasonToShow("spring", null, at(2026, 12, 20), "north")).toBe("spring");
    expect(seasonToShow("spring", undefined, at(2027, 2), "north")).toBe("spring");
    expect(seasonToShow("autumn", null, at(2027, 3), "north")).toBe("spring");
    expect(seasonToShow("autumn", null, at(2027, 3), "south")).toBe("autumn");
  });

  it("follows the calendar for a month it cannot read, or one in the future", () => {
    for (const month of ["", "garbage", "2027-13", "2027-00", "27-01", "2027-1", " 2027-01", 202701]) {
      expect(seasonToShow("summer", month, at(2027, 1), "north"), String(month)).toBe("winter");
    }
    // the clock put back after choosing: not this season
    expect(seasonToShow("summer", "2027-06", at(2027, 1), "north")).toBe("winter");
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

/** The page's clock and time zone, as the boot script reads them from `window`. */
type Where = { now?: Date; timeZone?: string | "throws" };

/** Run the real boot string against a fake document, storage, clock and time zone. */
function boot(storage: Record<string, string> | "throws", { now = new Date(2026, 11, 10), timeZone = "Europe/London" }: Where = {}) {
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
    localStorage: {
      getItem: (key: string) => {
        if (storage === "throws") throw new Error("blocked");
        return key in storage ? storage[key] : null;
      },
    },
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

describe("the pre-paint boot script", () => {
  it("is plain ES5 with no template syntax", () => {
    expect(SEASON_BOOT_SCRIPT).not.toMatch(/=>|`|\bconst\b|\blet\b/);
  });

  it("agrees with seasonOrDefault() for every value stored this season", () => {
    for (const stored of [...SEASONS, "nonsense", "", "AUTUMN", undefined]) {
      const { attrs, metas } = boot(stored === undefined ? {} : { [SEASON_KEY]: stored, [CHOSEN_IN_KEY]: "2026-12" });
      const season = seasonOrDefault(stored);
      expect(attrs["data-season"]).toBe(season);
      expect(attrs["data-deco"]).toBe("off");
      expect(metas).toEqual([{ name: "theme-color", content: THEME_COLOR[season] }]);
      expect(isSeason(attrs["data-season"])).toBe(true);
    }
  });

  it("agrees with seasonToShow() in every month, hemisphere and for every stored choice and month", () => {
    const choices = [...SEASONS, "monsoon", "", undefined];
    const chosenIn = [undefined, "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-12", "2028-06", "2027-13", "2027-00", "garbage", ""];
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
    for (let i = 0; i < 26; i++) {
      // every month from November 2026 to December 2028, on its first, middle and last day
      for (const date of [1, 15, 31]) {
        const now = new Date(2026, 10 + i, 1);
        now.setDate(Math.min(date, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()));
        for (const [timeZone, hemisphere] of zones) {
          for (const choice of choices) {
            for (const month of chosenIn) {
              const storage: Record<string, string> = {};
              if (choice !== undefined) storage[SEASON_KEY] = choice;
              if (month !== undefined) storage[CHOSEN_IN_KEY] = month;
              const shown = boot(storage, { now, timeZone }).attrs["data-season"];
              expect(shown, `${choice} chosen in ${month}, at ${now.toDateString()} in ${timeZone}`).toBe(seasonToShow(choice, month ?? null, now, hemisphere));
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBe(26 * 3 * 7 * 7 * 12);
  });

  it("moves a choice made in December on to spring in March, north and south", () => {
    const winter = { [SEASON_KEY]: "winter", [CHOSEN_IN_KEY]: "2026-12" };
    expect(boot(winter, { now: new Date(2027, 1, 28, 23, 59) }).attrs["data-season"]).toBe("winter");
    expect(boot(winter, { now: new Date(2027, 2, 1, 0, 0) }).attrs["data-season"]).toBe("spring");
    expect(boot(winter, { now: new Date(2027, 2, 1), timeZone: "Australia/Sydney" }).attrs["data-season"]).toBe("autumn");
    // its theme colour with it
    expect(boot(winter, { now: new Date(2027, 2, 1) }).metas).toEqual([{ name: "theme-color", content: THEME_COLOR.spring }]);
  });

  it("follows the calendar in the north when the time zone cannot be read", () => {
    const old = { [SEASON_KEY]: "autumn", [CHOSEN_IN_KEY]: "2026-12" };
    expect(boot(old, { now: new Date(2027, 6, 1), timeZone: "throws" }).attrs).toEqual({ "data-season": "summer", "data-deco": "off" });
  });

  it("still reads Festive when the season has moved on", () => {
    const attrs = boot({ [SEASON_KEY]: "winter", [CHOSEN_IN_KEY]: "2026-12", [FESTIVE_KEY]: "on" }, { now: new Date(2027, 3, 1), timeZone: "throws" }).attrs;
    expect(attrs).toEqual({ "data-season": "spring", "data-deco": "on" });
  });

  it("turns decorations on only for the stored value 'on'", () => {
    expect(boot({ [FESTIVE_KEY]: "on" }).attrs["data-deco"]).toBe("on");
    expect(boot({ [FESTIVE_KEY]: "yes" }).attrs["data-deco"]).toBe("off");
  });

  it("falls back to autumn when storage throws", () => {
    const { attrs } = boot("throws");
    expect(attrs).toEqual({ "data-season": "autumn", "data-deco": "off" });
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
