/**
 * Reading final words in a component: the client-safe half of the Site Copy
 * slots (./slots.ts resolves them on the server). Imports only types, so the
 * registry of every slot's default words never reaches the browser.
 */
import type { SlotKey } from "./site-copy"

export type { SlotKey }

/** Final words, by slot, as a page draws them. */
export type Words = Partial<Record<SlotKey, string>>

/** `{name}` in some words, filled in; an unknown blank is left as written. */
export const fillIn = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole))

/** A slot reader over final words: `t("hero.title")`. A slot the component
 *  was not given is a mistake in the code, so tests and development say so;
 *  production shows nothing rather than crash. */
export function makeT(words: Words) {
  const t = function t(key: SlotKey): string {
    const value = words[key]
    if (value === undefined) {
      if (process.env.NODE_ENV !== "production") throw new Error(`[copy] the slot "${key}" was not handed to this component`)
      return ""
    }
    return value
  }
  /** Whether the component was given a slot: a list's items past the code's
   *  last, which Notion may add (./slots.ts, `extendsList`). */
  return Object.assign(t, { has: (key: SlotKey) => words[key] !== undefined })
}

export type T = ReturnType<typeof makeT>

/** A slot's key from its parts: `slotPath("cv", "job", 2, "title")` is `cv.job.2.title`. */
export const slotPath = (...parts: (string | number)[]) => parts.join(".")

/** A slot reader, as `makeT` makes one or a plain function (tests). */
export type Reader<K extends string> = ((key: K) => string) & { has?: (key: K) => boolean }

/**
 * A list's items: `prefix.1` to the last the code has (`count`), then on as
 * long as the reader was given more (a Work row's body can make a list
 * longer). An item left blank drops out.
 */
export function itemsOf<K extends string>(t: Reader<K>, prefix: string, count: number): string[] {
  const out: string[] = []
  for (let i = 1; i <= count || Boolean(t.has?.(`${prefix}.${i}` as K)); i++) out.push(t(`${prefix}.${i}` as K))
  return out.filter(Boolean)
}

/**
 * A whole list's items, however many the reader was given: the `key` of item
 * 1, 2… while it has the next (the code's, and any more a Page row's body or a
 * Site Copy row adds, src/lib/copy/slots.ts `extendsList`). An item left
 * blank drops out. For a page that draws a list from however many items it
 * has: `listOf(t, (n) => \`privacy.use.${n}\`)`.
 */
export function listOf<K extends string>(t: Reader<K>, key: (n: number) => string): string[] {
  const out: string[] = []
  const at = (n: number) => key(n) as K
  // a reader with no `has` (a plain one) is asked for the words themselves
  for (let n = 1; t.has ? t.has(at(n)) : Boolean(t(at(n))); n++) out.push(t(at(n)))
  return out.filter(Boolean)
}
