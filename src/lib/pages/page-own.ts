/**
 * What the pages with readers of their own (the CV, About and Links: ./page-cv.ts,
 * ./page-about.ts, ./page-links.ts) share in reading a Page row's body: its
 * parts sorted into the page's by name. Their `Label: value` lines are read
 * and written as every page's are (./field-lines.ts: `fieldSet`, `splitLabel`,
 * `labelLine`), from one table per page, so a line is always written with a
 * label it is read back by. docs/site-copy.md, "A page's own row", says what
 * each body holds.
 *
 * The outline (./page-outline.ts) knows a part by the same names, with the
 * same matcher (`matchByName`, ./page-lines.ts), but sorts a body's headings
 * by other rules, and these pages keep theirs (the matcher's options), since
 * the outline's would change what they show:
 *
 *  - a heading no name matches is left off the page here (on the CV, the
 *    last one is its closing); the outline takes it for the part at its own
 *    place, renamed in place, which here would put a heading she added, such
 *    as the CV's "Get in touch", over one of the page's own parts;
 *  - a part written twice is read here as one, its lines and entries
 *    together; the outline matches the second by its place or leaves it out;
 *  - every part's own name is tried before any part's other names here, so a
 *    heading the page gives one part is never taken for another that lists
 *    it as another name; the outline tries each part's names together, in order;
 *  - a divider's words are the part's they follow here (`foldRules`); on a
 *    page whose outline has a closing they are the closing;
 *  - a field's label is only ever `Label:` here (`labelColon`); the outline
 *    also reads a bold label (`boldLabel`), which here would take a job's
 *    line that opens in bold, "**Client** work for...", for its Client.
 */
import type { SiteCopy, SlotKey } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import type { NewBlock } from "./body-blocks";
import { matchByName, namesOf, type PageBody, type PageSection, type PageWords } from "./page-lines";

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

/**
 * A part of a page a body can tell: the slot the page names it by, and other
 * names for it. A part with no slot is one the page no longer shows, known by
 * its other names alone, so a body written before it went still reads (the
 * About page's Elsewhere, which once held her profiles).
 */
export type OwnPart<P extends string> = { part: P; slot?: SlotKey; also: string[] };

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
  const at = matchByName(
    sections.map((section) => section.name),
    parts.map(({ slot }) => (slot ? namesOf(copy, slot) : [])),
    { also: parts.map(({ also }) => also), byPlace: false, repeats: "merge" },
  ).map((i) => (i === undefined ? undefined : parts[i].part));
  const known: Partial<Record<P, PageSection>> = {};
  sections.forEach((section, i) => {
    const part = at[i];
    if (!part) return;
    const into = (known[part] ??= { name: section.name, lines: [], entries: [], ...(section.edited ? { edited: section.edited } : {}) });
    into.lines.push(...section.lines);
    into.entries.push(...section.entries);
  });
  const last = sections.length - 1;
  const closing = last > 0 && at[last] === undefined && at.slice(0, last).some(Boolean) ? sections[last] : undefined;
  return { known, closing };
}
