/**
 * Helpers over a slot reader and its words that need no registry: filling
 * blanks, joining a key, reading a list. Imports nothing, so the registry's
 * own builders (./entry-words.ts and its families, ./projects.ts) and the browser both use them.
 */

/** `{name}` in some words, filled in; an unknown blank is left as written. */
export const fillIn = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));

/** A list's `n`th item's key: `itemKey("privacy.use", 2)` is `privacy.use.2`. */
export const itemKey = <P extends string>(list: P, n: number): `${P}.${number}` => `${list}.${n}`;

/** A slot's key from its parts: `slotPath("cv", "job", 2, "title")` is `cv.job.2.title`. */
export function slotPath<P extends string>(prefix: P, ...parts: (string | number)[]): `${P}.${string}` {
  return `${prefix}.${parts.join(".")}`;
}

/** A slot reader, as `makeT` makes one, or a plain function over Site Copy
 *  (structured data, the share card, tests). */
export type Reader<K extends string> = ((key: K) => string) & { has?: (key: K) => boolean };

/** Whether a reader was given a slot: as `makeT`'s reader says, or for a
 *  plain one, whether it has words for it. A list past the code's last item
 *  reads on while this holds, whichever reader it is. */
export const given = <K extends string>(t: Reader<K>, key: K): boolean => (t.has ? t.has(key) : Boolean(t(key)));

/**
 * A list's items: `prefix.1` to the last the code has (`count`), then on as
 * long as the reader was given the next (a Work or Page row's body, or a Site
 * Copy row, can make a list longer: src/lib/copy/slots.ts, `extendsList`).
 * An item the code has, left blank, drops out; past the code's last, the
 * first item not given ends the list. A page that draws a list from however
 * many items it has asks with a `count` of 0: `itemsOf(t, "privacy.use", 0)`.
 */
export function itemsOf<P extends string>(t: Reader<NoInfer<`${P}.${number}`>>, prefix: P, count: number): string[] {
  const out: string[] = [];
  for (let i = 1; i <= count || given(t, itemKey(prefix, i)); i++) out.push(t(itemKey(prefix, i)));
  return out.filter(Boolean);
}
