/**
 * Site Copy slots: every word on denot.app is a row in the Notion database
 * (Kind = Site Copy, Title = the slot's key, Text = its words), the system
 * REPO THEM uses (github.com/guttermoon/repo-them-cms, lib/slots.ts), with a
 * softer rule for a missing row:
 *
 * - a **ticked** row with words: those words;
 * - an **unticked** row, or **no row**: the words in the code (DEFAULT_COPY,
 *   ./site-copy.ts), which are what the site said before Notion was connected,
 *   so the site can never go blank;
 * - a **ticked row left blank**: hidden, for the slots that can go without
 *   breaking the page (HIDEABLE); every other slot shows the code's words.
 *
 * The server resolves the words (`resolveCopy`) and hands each client
 * component only the slots it draws, already final. Client components read
 * them with ./words.ts, which carries no registry, so the browser never
 * downloads the defaults of slots it doesn't draw.
 */
import { DEFAULT_COPY, HIDEABLE } from "./site-copy"
import type { SlotKey, Words } from "./words"

export type { SlotKey, Words }

/** What Notion says, by slot: a ticked row's words ("" when left blank). An
 *  unticked row, or none, is absent. */
export type SiteCopy = Partial<Record<string, string>>

/** Whether a slot may be hidden by a ticked row left blank. */
export const isHideable = (key: string): boolean => HIDEABLE.some((pattern: string) => (pattern.endsWith(".") ? key.startsWith(pattern) : key === pattern))

/** A slot's words: Notion's, else the code's. */
export function copyText(copy: SiteCopy, key: SlotKey): string {
  const fallback = DEFAULT_COPY[key] ?? ""
  const value = copy[key]
  if (value === undefined) return fallback
  if (value.trim() === "") return isHideable(key) ? "" : fallback
  return value
}

/** The final words of every slot whose key starts with one of `prefixes`
 *  (or is one of them), for a component to draw. */
export function resolveCopy(copy: SiteCopy, prefixes: readonly string[]): Words {
  const out: Words = {}
  for (const key of Object.keys(DEFAULT_COPY) as SlotKey[]) {
    if (prefixes.some((p) => (p.endsWith(".") ? key.startsWith(p) : key === p))) out[key] = copyText(copy, key)
  }
  return out
}

export { fillIn, makeT, type T } from "./words"
