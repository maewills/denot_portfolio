/**
 * The pages about Megan (About, CV, Work, Art, Links) as Site Copy slots,
 * one module for each family of slots:
 *
 *   profile.*    who she is: bio, roles, the four facets, the questions, her profiles (./profile.ts)
 *   cv.*         the CV (./cv.ts)
 *   portfolio.*  the Work page: its themes, and the work outside Selected Work (./portfolio.ts)
 *   art.*        the Art page (./art.ts)
 *   links.*      the link-in-bio page's buttons (./links.ts)
 *
 * Their data files (src/lib/site) keep each page's shape, addresses and
 * pictures; every word a reader sees comes from Notion, with the data files'
 * words as the fallback. The same arrangement as the book's projects
 * (./projects.ts). A Page row's body laid over these slots is src/lib/pages.
 *
 * This module is what the five share: an entry's fields that are words, how
 * the code's are written into slots (the defaults, ./pages-copy.ts) and how
 * a reader's are read back. Lists count from 1. Imports nothing that reaches
 * the server alone.
 */
import { given, itemKey, itemsOf, type Reader } from "./reader";

export type PageKey = `profile.${string}` | `cv.${string}` | `portfolio.${string}` | `art.${string}` | `links.${string}`;

/** A reader of the pages' slots. */
export type Read = Reader<PageKey>;

/** Every slot made from the pages' data files, with their words, as they are written. */
export type PageWordsOut = Record<PageKey, string>;

/**
 * An entry's fields that are words, one slot each, in the order they are
 * written: every field the defaults write and the readers read, listed once.
 * `optional` are the ones only some entries have (a job's client): the
 * defaults write one only where the code's entry has it.
 */
export type Fields<W extends string, O extends W = never> = { words: readonly W[]; optional: readonly O[] };
export const fields = <W extends string, O extends W = never>(words: readonly W[], optional: readonly O[] = []): Fields<W, O> => ({ words, optional });

/** An entry's words, by field: an optional field only when it has some. */
export type WordsOf<W extends string, O extends W> = Record<Exclude<W, O>, string> & Partial<Record<O, string>>;

/** The code's words for an entry's fields, each into its slot. */
export function writeWords<W extends string, O extends W>(out: PageWordsOut, spec: Fields<W, O>, key: (field: W) => PageKey, source: WordsOf<W, O>) {
  const optional: readonly W[] = spec.optional;
  for (const field of spec.words) {
    const words = (source as Partial<Record<W, string>>)[field];
    if (words === undefined) continue;
    // an optional field left empty has no slot; a required one keeps even ""
    if (optional.includes(field) && !words) continue;
    out[key(field)] = words;
  }
}

/**
 * An entry's words, each field read with `get`. An optional field is read
 * only where `has` allows (by default every one) and kept only when it has
 * words, unless `has` decided it.
 */
export function readWords<W extends string, O extends W>(spec: Fields<W, O>, get: (field: W) => string, has?: (field: O) => boolean): WordsOf<W, O> {
  const optional: readonly W[] = spec.optional;
  const out: Partial<Record<W, string>> = {};
  for (const field of spec.words) {
    if (!optional.includes(field)) out[field] = get(field);
    else if (has ? has(field as O) : true) {
      const words = get(field);
      if (has || words) out[field] = words;
    }
  }
  return out as WordsOf<W, O>;
}

/** The words of a field set. */
export type FieldOf<S> = S extends { words: readonly (infer W)[] } ? W : never;

/** A list's items (`prefix.1`, `prefix.2`, ...), each into its slot. */
export function writeList(out: PageWordsOut, prefix: PageKey, items: readonly string[]): void {
  items.forEach((item, i) => (out[itemKey(prefix, i + 1)] = item));
}

/** A list's words; a line a ticked row leaves blank drops out. */
export const each = (t: Read, prefix: PageKey, items: readonly unknown[]) => itemsOf(t, prefix, items.length);

/** A slot's words, or "" when the reader was not given it: a field only some
 *  entries have (a job's client), or one of an entry past the code's last. */
export const read = (t: Read, key: PageKey): string => (t.has && !t.has(key) ? "" : (t(key) ?? ""));

/**
 * The numbers of a list of entries (`cv.job.<n>`): the code's, then on as long
 * as the reader was given the next one's `first` field, so a Page row's body
 * can add a job (src/lib/pages/page-words.ts), as `itemsOf` reads a list on
 * (./reader.ts, `given`).
 */
export function entries(t: Read, codeCount: number, first: (n: number) => PageKey): number[] {
  let count = codeCount;
  while (given(t, first(count + 1))) count++;
  return Array.from({ length: count }, (_, i) => i + 1);
}
