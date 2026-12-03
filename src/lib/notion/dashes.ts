/**
 * No em dashes on the site. The code holds none (src/lib/no-em-dash.test.ts
 * says so), and what comes from Notion has them taken out as it is read
 * (./client.ts), so a dash typed into a row, a note or a caption never shows.
 *
 * A dash between words becomes a comma: "work <dash> and play" reads "work,
 * and play". Where a comma would sit badly the dash goes quietly:
 *
 *  - at the start or end of a line ("<dash> Doctor Who" reads "Doctor Who");
 *  - after punctuation, or an opening bracket or quote;
 *  - before punctuation, or a closing bracket or quote.
 *
 * The em dash (U+2014), the horizontal bar (U+2015) and an en dash with space
 * on both sides (standing in for an em dash) all count. An en dash between
 * numbers, as in a range of years, is kept.
 *
 * Code and equations are kept as written: a code block, an inline code run,
 * an equation run or block.
 */
import type { NotionRow, Property, RichRun } from "./types"

/** A dash and the spaces around it. Spaces only, not line breaks: the break
 *  is what says the dash began or ended a line. */
const DASH = /[ \t\u00a0]*[\u2014\u2015]+[ \t\u00a0]*|[ \t\u00a0]+\u2013[ \t\u00a0]+/g

/** Characters a comma never follows, and the dash goes without one. */
const NO_COMMA_AFTER = /[,;:.!?…([{"'“‘«\-\u2013]/
/** Characters a comma never comes before. */
const NO_COMMA_BEFORE = /[,;:.!?…)\]}"'”’»\-\u2013]/

/** Stands in for text the dashes are never taken out of (code, an equation):
 *  a dash beside it still becomes a comma, as beside any word. */
const KEPT = "\ufffc"

/**
 * The edits that take the dashes out of `text`: the span of each dash with
 * its spaces, where the dash itself is, and what it becomes.
 */
function dashEdits(text: string) {
  const edits: { from: number; to: number; dash: number; with: string }[] = []
  for (const match of text.matchAll(DASH)) {
    const from = match.index
    const to = from + match[0].length
    const before = text[from - 1]
    const after = text[to]
    const startsLine = before === undefined || before === "\n"
    const endsLine = after === undefined || after === "\n"
    let replacement = ", "
    if (startsLine || endsLine) replacement = ""
    else if (NO_COMMA_BEFORE.test(after)) replacement = ""
    else if (NO_COMMA_AFTER.test(before)) replacement = /[([{"'“‘«]/.test(before) ? "" : " "
    edits.push({ from, to, dash: from + match[0].search(/[\u2013\u2014\u2015]/), with: replacement })
  }
  return edits
}

/** `text` with its em dashes taken out. */
export function calmDashes(text: string): string {
  if (!/[\u2013\u2014\u2015]/.test(text)) return text
  let out = ""
  let at = 0
  for (const edit of dashEdits(text)) {
    out += text.slice(at, edit.from) + edit.with
    at = edit.to
  }
  return out + text.slice(at)
}

/** Whether a run is code or an equation: kept as written. */
const keptRun = (run: RichRun) => run.type === "equation" || run.annotations?.code === true

/** A copy of `run` holding `text`, in both the places Notion keeps it. */
const withText = (run: RichRun, text: string): RichRun => ({
  ...run,
  plain_text: text,
  ...(run.text ? { text: { ...run.text, content: text } } : {}),
})

/**
 * Rich text with its em dashes taken out. The runs are read as one text, so a
 * dash at the edge of a run sees the words in the runs beside it, and the
 * comma it becomes goes in the run that held the dash. A run left empty is
 * dropped; code and equation runs are kept as they are.
 */
export function calmRuns(runs: RichRun[]): RichRun[] {
  if (!runs.some((run) => !keptRun(run) && /[\u2013\u2014\u2015]/.test(run.plain_text ?? ""))) return runs

  // the runs as one text, code and equations standing as KEPT
  const texts = runs.map((run) => (keptRun(run) ? KEPT.repeat(Math.max(1, (run.plain_text ?? "").length)) : (run.plain_text ?? "")))
  const owner = texts.flatMap((text, i) => Array.from({ length: text.length }, () => i))
  const joined = texts.join("")
  const cut = new Set<number>()
  const put = new Map<number, string>()
  for (const edit of dashEdits(joined)) {
    for (let at = edit.from; at < edit.to; at++) cut.add(at)
    put.set(edit.dash, edit.with)
  }

  // each run: its own characters, less the cut ones, with each dash's
  // replacement where the dash was
  const out: (string | null)[] = runs.map((run) => (keptRun(run) ? null : ""))
  for (let at = 0; at < joined.length; at++) {
    const i = owner[at]
    if (out[i] === null) continue
    if (!cut.has(at)) out[i] += joined[at]
    else if (put.has(at)) out[i] += put.get(at)
  }

  return runs.flatMap((run, i) => {
    const text = out[i]
    if (text === null || text === run.plain_text) return [run]
    return text ? [withText(run, text)] : []
  })
}

const calmRunsIn = (runs: unknown): unknown => (Array.isArray(runs) ? calmRuns(runs as RichRun[]) : runs)

/** A property with its em dashes taken out: title and rich text, and the
 *  names of select, multi-select and status options. Dates, numbers, links
 *  and files are kept. */
export function calmProperty(property: Property): Property {
  switch (property.type) {
    case "title":
      return property.title ? { ...property, title: calmRuns(property.title) } : property
    case "rich_text":
      return property.rich_text ? { ...property, rich_text: calmRuns(property.rich_text) } : property
    case "select":
    case "status": {
      const option = property[property.type]
      return option?.name ? { ...property, [property.type]: { ...option, name: calmDashes(option.name) } } : property
    }
    case "multi_select":
      return property.multi_select
        ? { ...property, multi_select: property.multi_select.map((option) => (option.name ? { ...option, name: calmDashes(option.name) } : option)) }
        : property
    default:
      return property
  }
}

/** A row with its em dashes taken out of every property. */
export function calmRow(row: NotionRow): NotionRow {
  if (!row.properties) return row
  const properties = Object.fromEntries(Object.entries(row.properties).map(([name, property]) => [name, property && calmProperty(property)]))
  return { ...row, properties }
}

/** Blocks whose text is kept as written. Their caption is still calmed. */
const KEPT_BLOCKS = new Set(["code", "equation"])

/**
 * A block, as Notion's API lists it, with its em dashes taken out: its text
 * (`rich_text`), caption, table cells and a child page's title. A code block
 * keeps its code; an equation block its expression.
 */
export function calmBlock<T>(raw: T): T {
  const block = raw as Record<string, unknown> & { type?: string }
  const type = block.type
  if (!type) return raw
  const payload = block[type] as Record<string, unknown> | undefined
  if (!payload || typeof payload !== "object") return raw

  const next: Record<string, unknown> = { ...payload }
  if (!KEPT_BLOCKS.has(type) && "rich_text" in payload) next.rich_text = calmRunsIn(payload.rich_text)
  if ("caption" in payload) next.caption = calmRunsIn(payload.caption)
  if (type === "table_row" && Array.isArray(payload.cells)) next.cells = payload.cells.map(calmRunsIn)
  if (type === "child_page" && typeof payload.title === "string") next.title = calmDashes(payload.title)
  return { ...block, [type]: next } as T
}
