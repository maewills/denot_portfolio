import { describe, expect, it } from "vitest";
import { SEASON_BOOT_SCRIPT } from "./boot";
import { coverMap, sceneRandom } from "./scene/cover";
import {
  DEFAULT_SEASON,
  NIGHT_RGB,
  NON_AUTUMN_SEASONS,
  SEASONS,
  THEME_COLOR,
  hemisphereForTimeZone,
  isSeason,
  seasonOrDefault,
  seasonForDate,
} from "./season";
import { FESTIVE_KEY, SEASON_KEY } from "./storage";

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

/** Run the real boot string against a fake document and storage. */
function boot(storage: Record<string, string> | "throws") {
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
  const window = {
    localStorage: {
      getItem: (key: string) => {
        if (storage === "throws") throw new Error("blocked");
        return key in storage ? storage[key] : null;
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

  it("agrees with seasonOrDefault() for every stored value", () => {
    for (const stored of [...SEASONS, "nonsense", "", "AUTUMN", undefined]) {
      const { attrs, metas } = boot(stored === undefined ? {} : { [SEASON_KEY]: stored });
      const season = seasonOrDefault(stored);
      expect(attrs["data-season"]).toBe(season);
      expect(attrs["data-deco"]).toBe("off");
      expect(metas).toEqual([{ name: "theme-color", content: THEME_COLOR[season] }]);
      expect(isSeason(attrs["data-season"])).toBe(true);
    }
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
