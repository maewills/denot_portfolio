/**
 * Which slots each part of the site is handed, by prefix. The server resolves
 * these (resolveCopy) and passes the final words to the client components, so
 * no page carries words it doesn't draw. A plain module, so server pages can
 * read it (a "use client" module's exports are only references there).
 */

/** The home page: every section, the nav, the footer and its cookie button. */
export const HOME_SLOTS = ["nav.", "hero.", "intro.", "work.", "book.", "about.", "xd.", "footer.", "cookie.settings"] as const

/** The nav and footer around Field Notes. */
export const FRAME_SLOTS = ["nav.", "footer.", "cookie.settings"] as const

/** The cookie banner, on every page. */
export const COOKIE_SLOTS = ["cookie."] as const

/** The merge game. */
export const MERGE_SLOTS = ["merge."] as const
