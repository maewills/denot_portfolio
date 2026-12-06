/**
 * Everything the site reads from Notion (the notes, their authors, every
 * Site Copy slot's words, the share pictures, the support links, the Work
 * and Art rows' order, pictures and words, the Work rows' bodies and the Page
 * rows' bodies) in one query and a read of each Work and Page row's body, cached so
 * Notion is asked at most once a minute per deployment whatever the traffic,
 * with a last-good answer behind it. Pattern ported from REPO THEM
 * (github.com/maewills/repo-them-cms, lib/content/store.ts and blocks.ts).
 *
 * Every page, feed and route asks this module rather than Notion.
 */
import { cache } from "react"
import { unstable_cache } from "next/cache"

import type { SiteCopy } from "@/lib/copy/slots"
import { fetchBlockTree, type NBlock } from "@/lib/notion/blocks"
import { describeDatabase, listChildren, queryContent } from "@/lib/notion/client"
import { notionConfigured, notionRefusal, notionSetupProblem } from "@/lib/notion/config"
import { rethrowNextSignal } from "@/lib/notion/next-signal"
import { isPageSlug, readPageBody, saysAnything as pageSaysAnything, type PageBody } from "@/lib/notion/page-body"
import { readContent, type ArtPicture, type FieldNote, type Person, type RowPage, type WorkPage, type WorkPictures, type WorkWords } from "@/lib/notion/posts"
import type { MediaRef } from "@/lib/notion/types"
import { readWorkBody, saysAnything, type WorkBody } from "@/lib/notion/work-body"
import { withPageWords } from "@/lib/site/page-words"
import { withWorkWords } from "@/lib/site/work-words"

export type { ArtPicture, FieldNote, NBlock, Person, WorkPictures, WorkWords }

/** The cache tag the rows carry (notes, people, copy); the webhook routes clear it. */
export const SITE_TAG = "notion"

/** The tag every note's body carries, to clear them all at once. */
export const BODIES_TAG = "field-notes-bodies"

/** The tag one note's body carries, so a webhook about it clears it alone. */
export const noteTag = (id: string): string => `field-note:${id.replace(/-/g, "")}`

export type SiteContent = {
  /** every ticked note, scheduled ones included: `liveNotes` picks what shows */
  notes: FieldNote[]
  /** the authors notes can name */
  people: Person[]
  /** Site Copy as Notion has it: ticked rows' words by slot (src/lib/copy/slots.ts),
   *  "" for a line that can go whose rows are unticked (src/lib/notion/posts.ts),
   *  with the Work rows' words laid over their work's slots (src/lib/site/work-words.ts)
   *  and the Page rows' bodies over their page's, line by line, the newest edit
   *  winning (src/lib/site/page-words.ts) */
  copy: SiteCopy
  /** Site Copy rows' pictures by slot: the share pictures */
  pictures: Record<string, MediaRef>
  /** Site Copy rows' Link by slot: the tipping pages' addresses (src/lib/site/support.ts) */
  links: Record<string, string>
  /** Work rows' Order by the work's id: the book's order (src/lib/site/book.ts) */
  workOrder: Record<string, number>
  /** Work rows' Desktop Image and Mobile Image by the work's id: the pictures
   *  in its computer and phone frames (src/lib/site/work-pictures.ts) */
  workPictures: Record<string, WorkPictures>
  /** Work rows' words by the work's id; already in `copy`, and their Theme
   *  files the work on the Work page (src/lib/site/work-words.ts, filedUnder) */
  workWords: Record<string, WorkWords>
  /** Art rows' pictures by the chapter's id (src/lib/site/art-pictures.ts) */
  artPictures: Record<string, ArtPicture[]>
  /** The Art page's chapters an unticked Art row takes off it, by id (src/lib/site/art.ts) */
  artOff: string[]
}

/** No Notion: no notes, and every slot shows the words in the code. */
export const EMPTY: SiteContent = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {}, artOff: [] }

let warnedUnconfigured = false

/**
 * A Work row's body, read as its work's story, cached by the row's last edit
 * as a note's body is (`getNoteBody`): an unedited row is fetched once.
 */
function getWorkBody(page: WorkPage): Promise<WorkBody> {
  return unstable_cache(async () => readWorkBody(await fetchBlockTree(page.id, listChildren)), ["work-body-v1", page.id, page.lastEdited], {
    revalidate: 600,
    tags: [SITE_TAG],
  })()
}

/** Every Work row's body that says something, by the work's id. */
async function workBodies(pages: Record<string, WorkPage>): Promise<Record<string, WorkBody>> {
  const read = await Promise.all(Object.entries(pages).map(async ([slug, page]) => [slug, await getWorkBody(page)] as const))
  return Object.fromEntries(read.filter(([, body]) => saysAnything(body)))
}

/**
 * A Page row's body, as written, with each line's last edit, cached by the
 * row's last edit as a Work row's is: it is read as the page's slots against
 * Site Copy as it is now, each time the rows are (src/lib/site/page-words.ts).
 */
function getPageBody(page: RowPage): Promise<PageBody> {
  return unstable_cache(async () => readPageBody(await fetchBlockTree(page.id, listChildren)), ["page-body-v3", page.id, page.lastEdited], {
    revalidate: 600,
    tags: [SITE_TAG],
  })()
}

/** Every Page row's body that says something, by the page's Slug; a row for
 *  a page the site does not have is never read. */
async function pageBodies(rows: Record<string, RowPage>): Promise<Record<string, PageBody>> {
  const pages = Object.entries(rows).filter(([slug]) => isPageSlug(slug))
  const read = await Promise.all(pages.map(async ([slug, page]) => [slug, await getPageBody(page)] as const))
  return Object.fromEntries(read.filter(([, body]) => pageSaysAnything(body)))
}

async function fetchSiteContent(): Promise<SiteContent> {
  const { schema, description } = await describeDatabase()
  const { workPages, pageRows, copyEdited, ...content } = readContent(await queryContent(schema))
  // a notes-only database has no Site Copy: its own description is Field Notes' intro
  if (!schema.hasKind && description && content.copy["field-notes.intro"] === undefined) content.copy["field-notes.intro"] = description
  const [works, pages] = await Promise.all([workBodies(workPages), pageBodies(pageRows)])
  // a Work row's words, and its body, fill its work's slots, over their Site Copy rows';
  // a Page row's body fills its page's, line by line, unless the line's Site
  // Copy row was edited since: the newest edit wins
  return { ...content, copy: withPageWords(withWorkWords(content.copy, content.workWords, works), pages, copyEdited) }
}

/**
 * The rows, fetched at most once a minute for the whole deployment. Errors
 * escape the cached function on purpose, so a throttle is never stored as
 * "there are no notes": the previous answer is served instead and the next
 * request tries again.
 */
const getSiteContentCached = unstable_cache(fetchSiteContent, ["site-content-v12"], {
  revalidate: 60,
  tags: [SITE_TAG],
})

/** The last answer Notion gave this server instance. */
let lastGood: SiteContent | null = null

/**
 * The site's content, with a fallback behind it: Notion → this instance's last
 * good answer → none (every slot then shows the code's words). Shared by
 * everything that renders in one request.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!notionConfigured()) {
    if (process.env.NODE_ENV === "production" && !warnedUnconfigured) {
      warnedUnconfigured = true
      console.warn(`[notion] ${notionSetupProblem()} Until then the site shows its own words and Field Notes is empty (docs/field-notes.md).`)
    }
    return EMPTY
  }
  try {
    const live = await getSiteContentCached()
    lastGood = live
    return live
  } catch (error) {
    rethrowNextSignal(error)
    const refusal = notionRefusal(error)
    console.error(`[notion] ${refusal ?? `Notion could not be read: ${error instanceof Error ? error.message : String(error)}`} Showing the last good content until then.`)
    return lastGood ?? EMPTY
  }
})

/** Site Copy as Notion has it, for a page to resolve its slots (src/lib/copy/slots.ts). */
export const getSiteCopy = async (): Promise<SiteCopy> => (await getSiteContent()).copy

/**
 * A note's body, cached by its last edit. The key carries the row's
 * `last_edited_time`, which Notion moves whenever anything on the page
 * changes, so an unedited note is fetched once and an edited one the next
 * time it is asked for. Notion keeps that time to the minute, so a second
 * edit inside the same minute would share the key; the ten-minute expiry,
 * and the webhook's clearing of the note's own tag, catch it.
 *
 * A failure throws on purpose: inside an incremental render that keeps the
 * last good page being served.
 */
export function getNoteBody(note: Pick<FieldNote, "id" | "lastEdited">): Promise<NBlock[]> {
  if (!notionConfigured()) return Promise.resolve([])
  return unstable_cache(() => fetchBlockTree(note.id, listChildren), ["field-note-body-v3", note.id, note.lastEdited], {
    revalidate: 600,
    tags: [BODIES_TAG, noteTag(note.id)],
  })()
}
