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
  return function t(key: SlotKey): string {
    const value = words[key]
    if (value === undefined) {
      if (process.env.NODE_ENV !== "production") throw new Error(`[copy] the slot "${key}" was not handed to this component`)
      return ""
    }
    return value
  }
}

export type T = ReturnType<typeof makeT>
