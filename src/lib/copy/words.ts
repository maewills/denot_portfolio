/**
 * Reading final words in a component: the client-safe half of the Site Copy
 * slots (./slots.ts resolves them on the server). Imports only types, so the
 * registry of every slot's default words never reaches the browser. The
 * helpers that work on any reader are in ./reader.ts.
 */
import type { SlotKey } from "./site-copy";

export type { SlotKey };

/** Final words, by slot, as a page draws them. */
export type Words = Partial<Record<SlotKey, string>>;

/** A slot reader over final words: `t("hero.title")`. A slot the component
 *  was not given is a mistake in the code, so tests and development say so;
 *  production shows nothing rather than crash. */
export function makeT(words: Words) {
  const t = function t(key: SlotKey): string {
    const value = words[key];
    if (value === undefined) {
      if (process.env.NODE_ENV !== "production") throw new Error(`[copy] the slot "${key}" was not handed to this component`);
      return "";
    }
    return value;
  };
  /** Whether the component was given a slot: a list's items past the code's
   *  last, which Notion may add (./slots.ts, `extendsList`). */
  return Object.assign(t, { has: (key: SlotKey) => words[key] !== undefined });
}

export type T = ReturnType<typeof makeT>;
