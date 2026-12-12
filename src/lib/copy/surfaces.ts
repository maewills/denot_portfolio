/**
 * Which slots each part of the site is handed, by prefix. The server resolves
 * these (resolveCopy) and passes the final words to the client components, so
 * no page carries words it doesn't draw. A plain module, so server pages can
 * read it (a "use client" module's exports are only references there).
 */

/** The home page: every section, the nav, the footer and its cookie button. */
export const HOME_SLOTS = ["nav.", "hero.", "intro.", "work.", "book.", "about.", "xd.", "footer.", "ex.", "cookie.settings", "profile.social."] as const;

/** A case study, as a panel over the book or on its own page: its own words,
 *  every project's, the Work page's other work and chapters (its "Next
 *  study" may lead there), and the words of a project's "get involved" button. */
export const STUDY_SLOTS = ["study.", "book.project.", "portfolio.entry.", "portfolio.theme.", "support.involved.", "support.ui.newTab"] as const;

/** Another piece of work's case study (EntryStudyContent): its words, its
 *  chapter's, and the case studies' (its "Next study" may lead to one). */
export const ENTRY_STUDY_SLOTS = ["study.", "book.project.", "portfolio.entry.", "portfolio.theme."] as const;

/** The nav and footer around Field Notes. */
export const FRAME_SLOTS = ["nav.", "footer.", "ex.stamp.", "cookie.settings", "profile.social."] as const;

/** "Follow @maewills": its heading and her profiles' words. */
export const FOLLOW_SLOTS = ["follow.", "profile.social."] as const;

/** The About page: her profile, her CV's words, the book's work she names,
 *  and Field Notes' intro, under the postscript that leads there. */
export const ABOUT_SLOTS = ["profile.", "cv.", "meta.site.author", "book.project.", "field-notes.intro"] as const;

/** The CV page. */
export const CV_SLOTS = ["cv.", "profile.", "meta.site.author"] as const;

/** The Work page: its chapters and entries, the book's work in them, the pictures' words, and her tagline under its postscript. */
export const WORK_SLOTS = ["portfolio.", "book.project.", "study.shot.", "meta.site.author", "profile.tagline"] as const;

/** The Art page. */
export const ART_SLOTS = ["art.", "meta.site.author"] as const;

/** The Links page: its links, her profiles, the bookplate and the privacy link. */
export const LINKS_SLOTS = ["links.", "profile.", "ex.bookplate.", "meta.site.author", "footer.legal.privacy", "jsonld.crumb.links"] as const;

/** The Support page, and the work it asks support for. */
export const SUPPORT_SLOTS = ["support.", "book.project.", "jsonld.crumb.support"] as const;

/** The Privacy page, with the button that opens the cookie settings. */
export const PRIVACY_SLOTS = ["legal.", "privacy.", "cookie.settings"] as const;

/** The Terms page. */
export const TERMS_SLOTS = ["legal.", "terms."] as const;

/** Field Notes' pages: its own words, its titles, the site's name and share picture. */
export const FIELD_NOTES_SLOTS = ["field-notes.", "meta.field-notes.", "meta.site."] as const;

/** A page that is not there (src/app/not-found.tsx). */
export const NOT_FOUND_SLOTS = ["legal.back", "notfound.", "meta.notfound."] as const;

/** A page that could not be drawn (src/app/error.tsx): handed down from the
 *  layout, as an error page cannot ask for words itself. */
export const ERROR_SLOTS = ["legal.back", "error."] as const;

/** The skip link, first on every page (src/components/chrome/SkipLink.tsx). */
export const SKIP_SLOTS = ["nav.skip"] as const;

/** The cookie banner, on every page. */
export const COOKIE_SLOTS = ["cookie."] as const;
