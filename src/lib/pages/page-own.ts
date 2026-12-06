/**
 * What the pages with readers of their own (the CV, About and Links: ./page-cv.ts,
 * ./page-about.ts, ./page-links.ts) share in reading a Page row's body: its
 * parts sorted into the page's by name, and its `Label: value` lines.
 * docs/site-copy.md, "A page's own row", says what each body holds.
 */
import type { SiteCopy, SlotKey } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import { p, type NewBlock } from "./body-blocks";
import { namesOf, type PageBody, type PageSection, type PageWords } from "./page-outline";
import { headingKey } from "@/lib/text-key";

/**
 * A page read by a reader of its own: what its body says, by slot
 * (`words`, the body's dividers folded into the part they follow); its words
 * written back as a body (`blocks`); and the slots, a key or a prefix, those
 * are written from (`slots`).
 */
export type OwnPage = {
  words: (body: PageBody, copy: SiteCopy) => PageWords;
  blocks: (t: T) => NewBlock[];
  slots: readonly string[];
};


/** A part of a page a body can tell: the slot the page names it by, and other names for it. */
export type OwnPart<P extends string> = { part: P; slot: SlotKey; also: string[] };

/**
 * The body's parts, sorted into the page's by name: first by the name the
 * page gives a part (as the code or Site Copy words it), then by its other
 * names. A part written twice is read as one. `closing` is the last named
 * part when the page does not know it and it comes after one the page does: a
 * divider's words are never a closing here (`pageWords` folds them into the
 * part they follow, as these pages always read them).
 */
export function sortSections<P extends string>(body: PageBody, parts: OwnPart<P>[], copy: SiteCopy) {
  const sections = body.sections.filter((section) => !section.rule);
  const which = (section: PageSection): P | undefined => {
    const name = headingKey(section.name);
    if (!name) return undefined;
    const own = parts.find(({ slot }) => namesOf(copy, slot).map(headingKey).includes(name));
    return (own ?? parts.find(({ also }) => also.map(headingKey).includes(name)))?.part;
  };
  const at = sections.map(which);
  const known: Partial<Record<P, PageSection>> = {};
  sections.forEach((section, i) => {
    const part = at[i];
    if (!part) return;
    const into = (known[part] ??= { name: section.name, lines: [], entries: [] });
    into.lines.push(...section.lines);
    into.entries.push(...section.entries);
  });
  const last = sections.length - 1;
  const closing = last > 0 && at[last] === undefined && at.slice(0, last).some(Boolean) ? sections[last] : undefined;
  return { known, closing };
}

/** A line `Label: value` as the field its label names (`labels`, keyed by
 *  `headingKey` words) and its value; undefined for any other line. */
export function fieldOf<F extends string>(text: string, labels: Readonly<Record<string, F>>): [F, string] | undefined {
  const at = text.indexOf(":");
  if (at < 1) return undefined;
  const field = labels[headingKey(text.slice(0, at))];
  return field ? [field, text.slice(at + 1).trim()] : undefined;
}

/** A line split at its label: the words before and after the first `: `
 *  ("Area: detail"); all of them before, with no `: `. */
export function splitLabel(text: string): [string, string] {
  const at = text.indexOf(": ");
  return at < 0 ? [text.trim(), ""] : [text.slice(0, at).trim(), text.slice(at + 2).trim()];
}

/** A label's names, `headingKey` as a line's label is, for `fieldOf`. */
export const labels = <F extends string>(pairs: [string, F][]): Readonly<Record<string, F>> => Object.fromEntries(pairs.map(([label, field]) => [headingKey(label), field]));

/** A `Label: value` line, as a body writes one. */
export const fieldLine = (label: string, value: string) => p(`${label}: ${value}`);
