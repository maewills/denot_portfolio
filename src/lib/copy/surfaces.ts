/**
 * Which slots each part of the site is handed, by prefix. The server resolves
 * these (resolveCopy) and passes the final words to the client components, so
 * no page carries words it doesn't draw. A plain module, so server pages can
 * read it (a "use client" module's exports are only references there).
 */

/** The home page: every section, the nav, the footer and its cookie button. */
export const HOME_SLOTS = ["nav.", "hero.", "intro.", "work.", "book.", "about.", "xd.", "footer.", "ex.", "cookie.settings", "profile.social."] as const

/** A case study, as a panel over the book or on its own page: its own words,
 *  every project's, and the words of a project's "get involved" button. */
export const STUDY_SLOTS = ["study.", "book.project.", "support.involved.", "support.ui.newTab"] as const

/** Another piece of work's case study (EntryStudyContent): its words, and its chapter's. */
export const ENTRY_STUDY_SLOTS = ["study.", "portfolio.entry.", "portfolio.theme."] as const

/** The nav and footer around Field Notes. */
export const FRAME_SLOTS = ["nav.", "footer.", "ex.stamp.", "cookie.settings", "profile.social."] as const

/** "Follow @maewills": its heading and her profiles' words. */
export const FOLLOW_SLOTS = ["follow.", "profile.social."] as const

/** A page that is not there (src/app/not-found.tsx). */
export const NOT_FOUND_SLOTS = ["legal.back", "notfound.", "meta.notfound."] as const

/** A page that could not be drawn (src/app/error.tsx): handed down from the
 *  layout, as an error page cannot ask for words itself. */
export const ERROR_SLOTS = ["legal.back", "error."] as const

/** The cookie banner, on every page. */
export const COOKIE_SLOTS = ["cookie."] as const
