/**
 * Seasons for denot.app (docs/seasons.md).
 *
 * The site opens in autumn, and stays in autumn for a visitor who never asks
 * for anything else. A visitor who changes season (the picker in the nav, or
 * the opening bookmark's switch) turns the seasons on: from then on every
 * visit opens in the season outside their window, turning as the seasons do
 * (seasonToShow). A season picked with the picker is a preview: it lasts the
 * rest of the visit, and is never kept.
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
 * What `denot-season` holds once a visitor has turned the seasons on, by
 * changing season with the picker or the bookmark's switch (storage.ts).
 */
export const FOLLOW = "follow";

/**
 * A visit ends after this long away from its tab (ms), and a preview with it:
 * the same 30 minutes PostHog takes to end a session. Time with the page on
 * screen never counts, however long the visitor reads.
 */
export const VISIT_GAP_MS = 30 * 60 * 1000;

/**
 * Whether a stored `denot-season` turns the seasons on: FOLLOW, or a season's
 * name, as a choice was stored before previews (December 2026). Anything else,
 * nothing included, leaves the visitor in autumn.
 */
export function follows(stored: unknown): boolean {
  return stored === FOLLOW || isSeason(stored);
}

/** Digits only: when a preview's tab was put away (Date.now()), as stored. */
const AWAY_PATTERN = /^[0-9]+$/;

/**
 * Whether a preview's visit is over: its tab put away (`away`, as stored)
 * more than VISIT_GAP_MS before `now`. Nothing stored is a tab on screen,
 * whose visit goes on however long the visitor reads; a time that cannot be
 * read is over. A time ahead of `now` (the clock put back) has not lapsed.
 */
export function previewLapsed(away: unknown, now: Date): boolean {
  if (away === null || away === undefined) return false;
  if (typeof away !== "string" || !AWAY_PATTERN.test(away)) return true;
  return now.getTime() - Number(away) > VISIT_GAP_MS;
}

/** What a visitor's browser remembers of the seasons, as stored (storage.ts). */
export type Remembered = {
  /** `denot-season`, kept: FOLLOW once they have turned the seasons on. */
  follow: unknown;
  /** `denot-season-preview`, for this tab: the season being previewed. */
  preview: unknown;
  /** `denot-season-preview-away`, for this tab: when it was put away, if it is away. */
  previewAway: unknown;
};

/**
 * The season a visitor sees, from what their browser remembers:
 *
 * - A season they are previewing, until the visit is over (previewLapsed).
 * - Otherwise, if they have turned the seasons on (follows): the season
 *   outside their window now, by their own clock and hemisphere. December is
 *   winter in London and summer in Sydney; March is spring and autumn.
 * - Otherwise autumn, the site as it was drawn, for good.
 *
 * The boot script (boot.ts) does the same before the first paint, and
 * season.test.ts holds the two together.
 */
export function seasonToShow({ follow, preview, previewAway }: Remembered, now: Date, hemisphere: Hemisphere): Season {
  if (isSeason(preview) && !previewLapsed(previewAway, now)) return preview;
  return follows(follow) ? seasonForDate(now, hemisphere) : DEFAULT_SEASON;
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
