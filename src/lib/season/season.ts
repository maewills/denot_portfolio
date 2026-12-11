/**
 * Seasons for denot.app (docs/seasons.md).
 *
 * The site opens in autumn for a visitor who has never chosen a season. A
 * visitor may switch to any season with the picker in the nav or the opening
 * bookmark; that choice is remembered in their browser, with the month it was
 * made in. It holds for the rest of that season, and from then on the site
 * follows the calendar: the season outside the visitor's window, turning as
 * the seasons do, until they choose again (seasonToShow).
 */

export const SEASONS = ["autumn", "winter", "spring", "summer"] as const;
export type Season = (typeof SEASONS)[number];
export type Hemisphere = "north" | "south";

/** What the server renders, and what a first visit sees. */
export const DEFAULT_SEASON: Season = "autumn";

/**
 * Every season but autumn: the ones the page draws on top of autumn's own
 * (their falling art, ground and palette), as autumn's is the page itself.
 */
export type NonAutumnSeason = Exclude<Season, "autumn">;
export const NON_AUTUMN_SEASONS: readonly NonAutumnSeason[] = SEASONS.filter(
  (season): season is NonAutumnSeason => season !== "autumn",
);

export function isSeason(value: unknown): value is Season {
  return typeof value === "string" && (SEASONS as readonly string[]).includes(value);
}

/** Meteorological seasons by month (0 = January), northern hemisphere. */
export const NORTH: readonly Season[] = [
  "winter", "winter",
  "spring", "spring", "spring",
  "summer", "summer", "summer",
  "autumn", "autumn", "autumn",
  "winter",
];

/** The season in the other hemisphere at the same time of year. */
export const OPPOSITE: Record<Season, Season> = {
  autumn: "spring",
  spring: "autumn",
  winter: "summer",
  summer: "winter",
};

/** Today's season where the visitor is, by the month on their own clock. */
export function seasonForDate(date: Date, hemisphere: Hemisphere = "north"): Season {
  const north = NORTH[date.getMonth()];
  return hemisphere === "south" ? OPPOSITE[north] : north;
}

/** IANA zones south of the equator: prefixes (ending in "/") and whole names. */
export const SOUTHERN_ZONES: readonly string[] = [
  "Australia/",
  "Antarctica/",
  "America/Argentina/",
  "Pacific/Auckland",
  "Pacific/Chatham",
  "Pacific/Fiji",
  "Pacific/Tongatapu",
  "Pacific/Apia",
  "Pacific/Noumea",
  "Pacific/Port_Moresby",
  "Africa/Johannesburg",
  "Africa/Maputo",
  "Africa/Harare",
  "Africa/Lusaka",
  "Africa/Windhoek",
  "Africa/Gaborone",
  "Africa/Maseru",
  "Africa/Mbabane",
  "Indian/Mauritius",
  "Indian/Reunion",
  "Indian/Antananarivo",
  "America/Sao_Paulo",
  "America/Buenos_Aires",
  "America/Montevideo",
  "America/Santiago",
  "America/Asuncion",
  "America/La_Paz",
  "America/Lima",
  "America/Punta_Arenas",
  "Atlantic/Stanley",
];

/** The hemisphere a time zone sits in; northern when unknown. */
export function hemisphereForTimeZone(timeZone: string | null | undefined): Hemisphere {
  if (!timeZone) return "north";
  for (const zone of SOUTHERN_ZONES) {
    if (zone.endsWith("/") ? timeZone.startsWith(zone) : timeZone === zone) return "south";
  }
  return "north";
}

/** A season, if `value` is one, and autumn for anything else: what the page
 *  makes of the season on <html> (store.ts). */
export function seasonOrDefault(value: unknown): Season {
  return isSeason(value) ? value : DEFAULT_SEASON;
}

/** The visitor's hemisphere, from their browser's time zone; northern when unknown. */
export function visitorHemisphere(): Hemisphere {
  try {
    return hemisphereForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return "north"; // no Intl
  }
}

/** The season outside the visitor's window right now. */
export function seasonOutside(now: Date = new Date()): Season {
  return seasonForDate(now, visitorHemisphere());
}

/**
 * Which season of all time a month falls in: one more at the start of each
 * December, March, June and September (the meteorological seasons'
 * boundaries, the same in both hemispheres). December 2026 to February 2027
 * is one season; March 2027 the next. `month` counts from 0 = January.
 */
export function seasonNumber(year: number, month: number): number {
  return Math.floor((year * 12 + month + 1) / 3);
}

/** A month as it is stored with a choice, on the visitor's own clock: "2026-12". */
export const MONTH_PATTERN = /^[0-9]{4}-(0[1-9]|1[0-2])$/;

/** The month of `date`, on the visitor's own clock, as MONTH_PATTERN writes it. */
export function monthOf(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The month seasons came to the site (3 December 2026). A choice stored
 * before the month was stored with it has no month, and was made in this one.
 */
export const SEASONS_BEGAN = "2026-12";

/**
 * The season a visitor sees, from what their browser remembers: `choice`
 * (the season they chose) and `chosenIn` (the month they chose it in,
 * MONTH_PATTERN; absent for a choice made before months were stored, which
 * was made in SEASONS_BEGAN).
 *
 * - Never chose a season: autumn, the site as it was drawn.
 * - Chose one this season: their choice, whatever it is. Summer picked in
 *   December stays summer until March.
 * - Chose one in an earlier season: the season outside their window now,
 *   by their own clock and hemisphere. Winter picked in December is spring
 *   in March, summer in June, and so on, until they choose again.
 *
 * The boot script (boot.ts) does the same before the first paint, and
 * season.test.ts holds the two together.
 */
export function seasonToShow(choice: unknown, chosenIn: unknown, now: Date, hemisphere: Hemisphere): Season {
  if (!isSeason(choice)) return DEFAULT_SEASON;
  const month = chosenIn ?? SEASONS_BEGAN;
  const thisSeason = seasonNumber(now.getFullYear(), now.getMonth());
  if (typeof month === "string" && MONTH_PATTERN.test(month)) {
    if (seasonNumber(Number(month.slice(0, 4)), Number(month.slice(5)) - 1) === thisSeason) return choice;
  }
  return seasonForDate(now, hemisphere);
}

/** The night sky each season's opening and season changes pass through.
 *  Mirrored in seasons.css. */
export const NIGHT_RGB: Record<Season, string> = {
  autumn: "21,12,42",
  winter: "21,29,33",
  spring: "11,12,16",
  summer: "14,22,33",
};

/** The browser's own bars: the season's nav bar, so the browser, the nav and
 *  a phone's system bar are one colour (autumn's is today's, as ever). */
export const THEME_COLOR: Record<Season, string> = {
  autumn: "#ECDBA9",
  winter: "#F6FCFD",
  spring: "#F6EFE0",
  summer: "#F3E6CD",
};
