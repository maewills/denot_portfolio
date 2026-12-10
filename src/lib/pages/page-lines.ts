/**
 * A Page row's body as the site reads it, and what every reader of one
 * shares, whichever way it matches the body to the page: the outlined pages
 * (./page-outline.ts) and the pages with readers of their own (About, CV and
 * Links, ./page-own.ts). The body's lines, sections and entries; the words a
 * body fills, by slot, with when each was last edited; and the helpers both
 * kinds of reader use to name a part, gather its lines and match its entries.
 */
import { defaultWords } from "@/lib/copy/site-copy";
import { itemKey } from "@/lib/copy/reader";
import type { SiteCopy } from "@/lib/copy/slots";
import { headingKey } from "@/lib/text-key";

/** A line of a body: a paragraph's, a list item's or a quote's words; the
 *  bold words it opens with, if any (`lead`); whether it is a list item or a
 *  quote; and when its block was last edited (`edited`, as Notion gives it),
 *  which decides whether it or a Site Copy row edited since is the newer
 *  word (src/lib/pages/page-words.ts). */
export type PageLine = { text: string; item: boolean; lead?: string; quote?: boolean; edited?: string };

/** An entry: a Heading 3's words, and the lines under it; `edited`, its heading's last edit. */
export type PageEntry = { name: string; lines: PageLine[]; edited?: string };

/** A part of the body: a Heading 1 or 2's words, its lines, then its entries.
 *  A divider starts a part with no name (`rule`): the page's closing words.
 *  `edited`: its heading's (or divider's) last edit. */
export type PageSection = { name: string; lines: PageLine[]; entries: PageEntry[]; rule?: boolean; edited?: string };

/** What a Page row's body says, as written: its opening (the words before
 *  the first heading, with no name) and each part after it, in order. */
export type PageBody = { opening: PageSection; sections: PageSection[] };

/** What a body says, by slot: each slot it fills, and each list it gives
 *  whole (`cv.do`, `cv.job`) with how many items it has. The site blanks the
 *  list's items past those (src/lib/pages/page-words.ts). `edited` is when
 *  each slot's words (and each list's items) were last edited in the body,
 *  by the latest of the blocks they were read from: a Site Copy row edited
 *  since is the newer word. A slot read from blocks with no time has none. */
export type PageWords = { slots: Record<string, string>; lists: Record<string, number>; edited: Record<string, string> };

// ---------------------------------------------------------------- shared

/** The words a slot has now: the code's, and its Site Copy row's. */
export const namesOf = (copy: SiteCopy, key: string): string[] =>
  [defaultWords(key), copy[key]].filter((name): name is string => Boolean(name?.trim()));

/** A section's lines, its entries' included, for a part that has no entries. */
export const linesOf = (section: PageSection | undefined): PageLine[] => (section ? [...section.lines, ...section.entries.flatMap((entry) => entry.lines)] : []);

/** Lines as a paragraph slot holds them: a blank line between each. */
export const paragraphs = (lines: readonly Said[]) => lines.map((line) => line.text).join("\n\n");

/**
 * Which of the site's entries each of the body's is, by its name whatever
 * its case: as the code has it or as its Site Copy row rewords it (`names`,
 * one list for each entry the site has, in its order). An entry no name
 * matches is taken for the site's entry at its own place in the list (renamed
 * in place), unless that one is matched by name; past the site's last entry,
 * or with its place taken, it is left out, its words having nowhere to go.
 * The site's entries the body does not name keep their words.
 *
 * The pages with readers of their own (./page-own.ts) sort a body's parts
 * with the same matcher, by other rules, each an option here:
 *  - `also`: other names for each entry, tried only once no entry's own name
 *    (`names`) matches;
 *  - `byPlace: false`: an entry no name matches is left out, never renamed in place;
 *  - `repeats: "merge"`: an entry written twice is the same entry both times,
 *    where by default the second is matched as if the first had taken its name.
 */
export function matchByName(
  written: readonly string[],
  names: readonly (readonly string[])[],
  { also = [], byPlace = true, repeats = "once" }: { also?: readonly (readonly string[])[]; byPlace?: boolean; repeats?: "once" | "merge" } = {},
): (number | undefined)[] {
  const keys = names.map((list) => new Set(list.map(headingKey)));
  const alsoKeys = also.map((list) => new Set(list.map(headingKey)));
  const taken = new Set<number>();
  const free = (i: number) => repeats === "merge" || !taken.has(i);
  const byName = written.map((name) => {
    const key = headingKey(name);
    if (!key) return undefined;
    let at = keys.findIndex((set, i) => free(i) && set.has(key));
    if (at < 0) at = alsoKeys.findIndex((set, i) => free(i) && set.has(key));
    if (at < 0) return undefined;
    taken.add(at);
    return at;
  });
  if (!byPlace) return byName;
  return byName.map((at, i) => {
    if (at !== undefined || i >= names.length || taken.has(i)) return at;
    taken.add(i);
    return i;
  });
}

/** Words a body gives, and when the block they were written in was last
 *  edited (`edited`, as Notion gives it; a line read in a test has none). */
export type Said = { text: string; edited?: string };

/** What a slot's words were read from: the lines, headings or entries that gave them. */
export type From = { edited?: string } | readonly ({ edited?: string } | undefined)[] | undefined;

/** The latest of `from`'s edits; undefined when none has one. Notion's times
 *  are all one form (`2026-12-04T10:21:00.000Z`), so they compare as words. */
export function newestOf(from: From): string | undefined {
  const list: readonly ({ edited?: string } | undefined)[] = Array.isArray(from) ? from : [from as { edited?: string } | undefined];
  let out: string | undefined;
  for (const each of list) if (each?.edited && (!out || each.edited > out)) out = each.edited;
  return out;
}

/**
 * What a body fills, gathered, with when each slot's words were last edited
 * in it (`words.edited`): a slot is filled only with words, unless `set`.
 */
export function pageWordsCollector() {
  const words: PageWords = { slots: {}, lists: {}, edited: {} };
  const stamp = (key: string, from: From) => {
    const at = newestOf(from);
    if (at) words.edited[key] = at;
    else delete words.edited[key];
  };
  /** A slot's words, read from `from`; nothing when the body gives none. */
  const put = (key: string, value: string | undefined, from?: From) => {
    if (!value) return;
    words.slots[key] = value;
    stamp(key, from);
  };
  /** A slot set as the body has it, even to nothing: a job's client, which
   *  the code may give another job at the same place in the list. */
  const set = (key: string, value: string, from?: From) => {
    words.slots[key] = value;
    stamp(key, from);
  };
  /** How many entries a list the body gives whole has (`cv.job`), when the
   *  body sets each entry's fields itself, read from `from`; none leaves the
   *  list as it was. */
  const count = (key: string, n: number, from?: From) => {
    if (!n) return;
    words.lists[key] = n;
    stamp(key, from);
  };
  /** A list the body gives whole: its items, counted from 1. */
  const list = (key: string, items: readonly Said[]) => {
    const kept = items.filter((item) => item.text);
    kept.forEach((item, i) => put(itemKey(key, i + 1), item.text, item));
    count(key, kept.length, kept);
  };
  return { words, put, set, count, list };
}

/** A collector `pageWordsCollector` makes. */
export type PageWordsCollector = ReturnType<typeof pageWordsCollector>;

/**
 * A body with its dividers taken out, as the pages read before dividers
 * closed a page: the words after a divider are the part's (and the entry's)
 * it sits in. A copy: the body itself is cached as read.
 */
export function foldRules(body: PageBody): PageBody {
  const copy = (section: PageSection): PageSection => ({
    name: section.name,
    lines: [...section.lines],
    entries: section.entries.map((entry) => ({ ...entry, lines: [...entry.lines] })),
    ...(section.edited ? { edited: section.edited } : {}),
  });
  const opening = copy(body.opening);
  const sections: PageSection[] = [];
  for (const section of body.sections) {
    if (!section.rule) {
      sections.push(copy(section));
      continue;
    }
    const into = sections.at(-1) ?? opening;
    const folded = copy(section);
    const last = into.entries.at(-1) ?? into;
    last.lines.push(...folded.lines);
    into.entries.push(...folded.entries);
  }
  return { opening, sections };
}
