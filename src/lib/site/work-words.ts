/**
 * What a Work row in Notion says about its work, on the site.
 *
 * Each piece of work (a case study in src/data/projects.ts, or an entry on
 * the Work page in ./portfolio.ts) can have a row in Notion: Kind = Work, its
 * Slug the work's id. Besides its pictures (./work-pictures.ts) and its place
 * in the book (./book.ts), the row's fields fill the work's Site Copy slots:
 *
 *   Field        a case study's slot           other work's slot
 *   Title        book.project.<id>.name        portfolio.entry.<slug>.name
 *   Work Type    book.project.<id>.tagline     portfolio.entry.<slug>.kind
 *   Description  book.project.<id>.hook        portfolio.entry.<slug>.tagline
 *   Year         book.project.<id>.year        (not shown)
 *   Role         book.project.<id>.role        portfolio.entry.<slug>.role
 *   Client       (not shown)                   portfolio.entry.<slug>.client, for client work
 *   Link         book.project.<id>.url         portfolio.entry.<slug>.url, for work that links out
 *
 * A filled field wins over the slot's own Site Copy row, which wins over the
 * code's words: the same order as the pictures. An empty field leaves the slot
 * as it was. A Link (http or https only) moves the "Visit" link of work that
 * has one; somewhere new, it brings its own words, the address's host
 * ("example.com"), unless the slot's `.site` row has been reworded in Notion.
 *
 * The row's Theme files the work under that chapter of the Work page, by the
 * chapter's name: as the code has it, or as its `portfolio.theme.<id>.title`
 * row renames it.
 */
import { projects } from "@/data/projects"
import type { WorkWords } from "@/lib/notion/posts"
import { copyText, type SiteCopy } from "@/lib/copy/slots"
import { DEFAULT_COPY } from "@/lib/copy/site-copy"
import { ENTRIES, THEMES } from "./portfolio"
import { hostOf, webAddress } from "./work-site"

/** Each field of a Work row and the slot it fills, by the kind of work
 *  (pairs, so no field's name reads as words to the every-word scan). */
const SLOTS: Record<"project" | "entry", [keyof WorkWords, string][]> = {
  project: [["name", "name"], ["workType", "tagline"], ["description", "hook"], ["year", "year"], ["role", "role"], ["link", "url"]],
  entry: [["name", "name"], ["workType", "kind"], ["description", "tagline"], ["role", "role"], ["client", "client"], ["link", "url"]],
}

/** The work an id names, and where its slots are. */
function workAt(id: string): { prefix: string; kind: "project" | "entry"; url?: string } | undefined {
  const project = projects.find((p) => p.id === id)
  if (project) return { prefix: `book.project.${id}`, kind: "project", url: project.site?.url }
  const entry = ENTRIES.find((e) => e.slug === id)
  if (entry) return { prefix: `portfolio.entry.${id}`, kind: "entry", url: entry.site?.url }
  return undefined
}

/**
 * The Site Copy slots the Work rows fill (see above), ready to lay over the
 * Site Copy rows' words (`copy`). A row for work the site doesn't have, or a
 * field with no slot for its kind of work, is passed over.
 */
export function workCopy(words: Record<string, WorkWords>, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [id, row] of Object.entries(words)) {
    const work = workAt(id)
    if (!work) continue
    for (const [field, slot] of SLOTS[work.kind]) {
      const key = `${work.prefix}.${slot}`
      const value = row[field]
      if (!value || !(key in DEFAULT_COPY)) continue
      if (field !== "link") {
        out[key] = value
        continue
      }
      const href = webAddress(value)
      if (!href) continue
      out[key] = href
      // a link somewhere new is named by where it goes, unless its words were written in Notion
      const label = `${work.prefix}.site`
      const written = copy[label]
      const reworded = written !== undefined && written.trim() !== "" && written !== DEFAULT_COPY[label as keyof typeof DEFAULT_COPY]
      if (work.url && hostOf(work.url) !== hostOf(href) && !reworded) out[label] = hostOf(href)
    }
  }
  return out
}

/** Site Copy with the Work rows' words laid over it: what every page reads. */
export function withWorkWords(copy: SiteCopy, words: Record<string, WorkWords>): SiteCopy {
  return { ...copy, ...workCopy(words, copy) }
}

/** A chapter's name, to match a Theme by: no case, no outer spaces. */
const named = (name: string) => name.trim().toLocaleLowerCase("en-GB")

/**
 * Which chapter of the Work page each Work row files its work under, by the
 * work's id: the chapter whose name in the code, or in Notion, is the row's
 * Theme. A Theme that names no chapter is passed over, so the work stays
 * where the code files it.
 */
export function filedUnder(words: Record<string, WorkWords>, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [id, row] of Object.entries(words)) {
    if (!row.theme || !workAt(id)) continue
    const theme = THEMES.find(
      (theme) => named(theme.title) === named(row.theme!) || named(copyText(copy, `portfolio.theme.${theme.id}.title`)) === named(row.theme!),
    )
    if (theme) out[id] = theme.id
  }
  return out
}
