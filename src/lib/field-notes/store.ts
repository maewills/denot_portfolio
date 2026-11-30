/**
 * Everything Field Notes reads from Notion, cached so Notion is asked at most
 * once a minute per deployment whatever the traffic, with a last-good answer
 * behind it. Pattern ported from REPO THEM
 * (github.com/guttermoon/repo-them-cms, lib/content/store.ts and blocks.ts).
 *
 * Every page, feed and route asks this module rather than Notion.
 */
import { cache } from "react"
import { unstable_cache } from "next/cache"

import { fetchBlockTree, type NBlock } from "@/lib/notion/blocks"
import { describeDatabase, listChildren, queryContent } from "@/lib/notion/client"
import { notionConfigured } from "@/lib/notion/config"
import { rethrowNextSignal } from "@/lib/notion/next-signal"
import { COPY_KEYS, readContent, type FieldNote, type Person } from "@/lib/notion/posts"

export type { FieldNote, NBlock, Person }

/** The cache tag the notes' rows carry; the webhook routes clear it. */
export const FIELD_NOTES_TAG = "field-notes"

/** The tag every note's body carries, to clear them all at once. */
export const BODIES_TAG = "field-notes-bodies"

/** The tag one note's body carries, so a webhook about it clears it alone. */
export const noteTag = (id: string): string => `field-note:${id.replace(/-/g, "")}`

export type FieldNotesData = {
  /** every ticked note, scheduled ones included: `liveNotes` picks what shows */
  notes: FieldNote[]
  /** the authors notes can name */
  people: Person[]
  /** the Field Notes pages' words: Notion's, else DEFAULT_COPY */
  copy: FieldNotesCopy
}

/** The words the Field Notes pages print that are not a note's own. */
export type FieldNotesCopy = { intro: string; empty: string }

/**
 * The words used when Notion has none: no Site Copy row for the slot is
 * ticked, or no Notion is connected. Field Notes is new to the site, so these
 * are its only words written into the code.
 */
export const DEFAULT_COPY: FieldNotesCopy = {
  intro: "Notes from the workbench: process, experiments and the odd strange thing found along the way.",
  empty: "The first notes are still being written. Check back soon.",
}

export const EMPTY: FieldNotesData = { notes: [], people: [], copy: DEFAULT_COPY }

let warnedUnconfigured = false

async function fetchFieldNotes(): Promise<FieldNotesData> {
  const { schema, description } = await describeDatabase()
  const content = readContent(await queryContent(schema))
  return {
    notes: content.notes,
    people: content.people,
    copy: {
      // a Site Copy row, else (a notes-only database) the database's own description
      intro: content.copy[COPY_KEYS.intro] ?? (schema.hasKind ? "" : description),
      empty: content.copy[COPY_KEYS.empty] ?? "",
    },
  }
}

/** Notion's words, with the defaults where it has none. */
const withDefaults = (data: FieldNotesData): FieldNotesData => ({
  ...data,
  copy: { intro: data.copy.intro || DEFAULT_COPY.intro, empty: data.copy.empty || DEFAULT_COPY.empty },
})

/**
 * The rows, fetched at most once a minute for the whole deployment. Errors
 * escape the cached function on purpose, so a throttle is never stored as
 * "there are no notes": the previous answer is served instead and the next
 * request tries again.
 */
const getFieldNotesCached = unstable_cache(fetchFieldNotes, ["field-notes-v1"], {
  revalidate: 60,
  tags: [FIELD_NOTES_TAG],
})

/** The last answer Notion gave this server instance. */
let lastGood: FieldNotesData | null = null

/**
 * The notes, with a fallback behind them: Notion → this instance's last good
 * answer → none. Shared by everything that renders in one request.
 */
export const getFieldNotes = cache(async (): Promise<FieldNotesData> => {
  if (!notionConfigured()) {
    if (process.env.NODE_ENV === "production" && !warnedUnconfigured) {
      warnedUnconfigured = true
      console.warn("[field-notes] NOTION_TOKEN or NOTION_DATABASE_ID is not set; Field Notes is empty (docs/field-notes.md)")
    }
    return EMPTY
  }
  try {
    const live = withDefaults(await getFieldNotesCached())
    lastGood = live
    return live
  } catch (error) {
    rethrowNextSignal(error)
    console.error("[field-notes] Notion could not be read; showing the last good notes:", error instanceof Error ? error.message : error)
    return lastGood ?? EMPTY
  }
})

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
  return unstable_cache(() => fetchBlockTree(note.id, listChildren), ["field-note-body-v1", note.id, note.lastEdited], {
    revalidate: 600,
    tags: [BODIES_TAG, noteTag(note.id)],
  })()
}
