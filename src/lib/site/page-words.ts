/**
 * What a Page row in Notion says on its page.
 *
 * Each page with words of its own (the CV, About, Links, Sponsor, Privacy,
 * Terms, Art, Work and the home page) can have a row in Notion: Kind = Page,
 * its Slug the page's (`cv`, `about`, `links`, `sponsor`, `privacy`, `terms`,
 * `art`, `work`, `home`). The row's page body is the page's words, written as
 * the page reads (src/lib/notion/page-body.ts says how), and they fill the
 * page's Site Copy slots: `cv.*` for the CV; `profile.*` for About, which the
 * CV's header, the Links page and every page's structured data read too;
 * `links.item.*` for Links; and for the others the slots their outline names
 * (src/lib/notion/page-outlines.ts). The pages' own buttons, labels and
 * decorations (`*.ui.*` but a section's title, `legal.*`) stay their Site Copy
 * rows.
 *
 * The newest edit wins, line by line: a slot's words in the body win over its
 * own Site Copy row unless she edited the row after the body's line (Notion's
 * `last_edited_time` on the row, and on each block the slot's words were read
 * from, ./page-body.ts `PageWords.edited`). So rewording a line in either place
 * shows, whichever she used last, and a body written for her (from the site's
 * words, before she edited the rows) never hides her later edits. When either
 * time is unknown the body wins. The code's words come last. A part of the
 * page the body leaves out stays as the rows and the code have it.
 *
 * A list of words alone (the CV's opening paragraphs, what she does, a job's
 * lines, her roles, a facet's paragraphs, the privacy and terms pages' lists,
 * an Art chapter's paragraphs, the home page's "Denot builds:" and "If..."
 * lines) and the CV's jobs, skills and qualifications and About's questions
 * are the body's whole: the code's items past the body's last are left blank,
 * so hidden (src/lib/copy/site-copy.ts, HIDEABLE), and the body may have more
 * than the code (src/lib/copy/slots.ts, `extendsList`) where the page has room
 * for more. A list whose entries link somewhere (the CV's selected work,
 * About's facets and profiles, the Links buttons) is matched to the code's by
 * name and never blanked: an entry the body leaves out keeps its words.
 */
import { isPageSlug, pageWords, type PageBody } from "@/lib/notion/page-body"
import type { SiteCopy } from "@/lib/copy/slots"
import { DEFAULT_COPY } from "@/lib/copy/site-copy"

/** Every slot of a list past its `count`th item (`cv.job.4.title` and on,
 *  past three jobs): the code's, and any a Site Copy row adds. */
function itemsPast(list: string, count: number, copy: SiteCopy): string[] {
  const head = `${list}.`
  const keys = new Set([...Object.keys(DEFAULT_COPY), ...Object.keys(copy)])
  return [...keys].filter((key) => {
    if (!key.startsWith(head)) return false
    const n = Number(key.slice(head.length).split(".")[0])
    return Number.isInteger(n) && n > count
  })
}

/**
 * The Site Copy slots the Page rows' bodies fill, by the page's Slug, read
 * against Site Copy as it is now (`copy`). A list the body gives whole blanks
 * the code's items past its last. A row for a page the site does not have is
 * passed over. A slot whose Site Copy row was edited after the body's words
 * for it (`rows`, by slot; for a blanked item, after the list's newest line)
 * is left out: the row's words stand.
 */
export function pageCopy(bodies: Record<string, PageBody>, copy: SiteCopy = {}, rows: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [slug, body] of Object.entries(bodies)) {
    if (!isPageSlug(slug)) continue
    const { slots, lists, edited } = pageWords(slug, body, copy)
    for (const [list, count] of Object.entries(lists)) {
      for (const key of itemsPast(list, count, copy)) if (!rowIsNewer(rows[key], edited[list])) out[key] = ""
    }
    for (const [key, value] of Object.entries(slots)) if (!rowIsNewer(rows[key], edited[key])) out[key] = value
  }
  return out
}

/** Whether a slot's Site Copy row was edited after the body's words for it
 *  (Notion's times are one form, so they compare as words). Not when either
 *  time is unknown: then the body wins, as it always has. */
const rowIsNewer = (row: string | undefined, body: string | undefined): boolean => Boolean(row && body && row > body)

/**
 * Site Copy with the Page rows' bodies laid over it: what the pages read.
 * `rows` is when each slot's Site Copy row was last edited
 * (src/lib/notion/posts.ts, `copyEdited`): a row edited after the body's
 * line for it keeps its words; otherwise the body's win. The code's words come last.
 */
export function withPageWords(copy: SiteCopy, bodies: Record<string, PageBody> = {}, rows: Record<string, string> = {}): SiteCopy {
  return { ...copy, ...pageCopy(bodies, copy, rows) }
}
