/**
 * Seasons for denot.app (docs/seasons.md).
 *
 * The site always opens in autumn. A visitor may switch to any season with
 * the picker in the nav; that choice is remembered in their browser. The
 * calendar is only ever used to name today's season in the opening prompt.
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
const NORTH: readonly Season[] = [
  "winter", "winter",
  "spring", "spring", "spring",
  "summer", "summer", "summer",
  "autumn", "autumn", "autumn",
  "winter",
];

const OPPOSITE: Record<Season, Season> = {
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
const SOUTHERN_ZONES = [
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

/** A season, if `value` is one, and autumn for anything else: what the boot
 *  script makes of the visitor's remembered choice (boot.ts). */
export function seasonOrDefault(value: unknown): Season {
  return isSeason(value) ? value : DEFAULT_SEASON;
}

/** The season outside the visitor's window right now. */
export function seasonOutside(now: Date = new Date()): Season {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // No Intl: northern.
  }
  return seasonForDate(now, hemisphereForTimeZone(timeZone));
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
