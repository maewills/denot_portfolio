/**
 * A page's outline: what a Page row's body (./page-body.ts) holds for that
 * page, declared as data (./outlined-pages.ts), with one reader and one writer
 * for every page declared this way.
 *
 * An outline is the page's parts in order: its opening (the words before the
 * first heading), a part for each of its headings, and its closing (the words
 * after a divider, or under a heading the closing is also called). A part may
 * have entries of its own, each under a Heading 3. Each part holds pieces, the
 * page's slots in the order the page shows them:
 *
 *   text      paragraphs, a blank line between each, in one slot
 *   field     a line `Label: value` (or a bold label), its value in one slot
 *   labelled  lines that open with an item's label: a bold label sets the
 *             label slot as written, the rest sets the value slot
 *   list      bullets (or paragraphs) as a whole list, `prefix.1`… the site
 *             blanks the items past the body's last (src/lib/pages/page-words.ts)
 *   seq       paragraphs in order, into a designed component's fixed places
 *   quote     a quote block, in one slot
 *
 * A part's heading is known by its name, whatever its case or closing colon
 * (`headingKey`): the words the code and Site Copy give the part's `title` slot
 * (or its `names` slots), or one of its other names (`also`). A heading no
 * name matches is taken for the part at its own place in the page (renamed in
 * place), unless that one is named elsewhere (`matchByName`). With a `title`,
 * the heading's words are that slot's: a section's heading is its title. With
 * `names` alone, the heading only names the part.
 *
 * Leaving a part, a piece or a field out leaves its slots as they were.
 */
import { defaultWords, type ListName } from "@/lib/copy/site-copy";
import { itemKey, itemsOf } from "@/lib/copy/reader";
import { type T } from "@/lib/copy/words";
import type { SiteCopy, SlotKey } from "@/lib/copy/slots";
import { headingKey } from "./heading";

/** A line of a body: a paragraph's, a list item's or a quote's words; the
 *  bold words it opens with, if any (`lead`); whether it is a list item or a quote. */
export type PageLine = { text: string; item: boolean; lead?: string; quote?: boolean };

/** An entry: a Heading 3's words, and the lines under it. */
export type PageEntry = { name: string; lines: PageLine[] };

/** A part of the body: a Heading 1 or 2's words, its lines, then its entries.
 *  A divider starts a part with no name (`rule`): the page's closing words. */
export type PageSection = { name: string; lines: PageLine[]; entries: PageEntry[]; rule?: boolean };

/** What a Page row's body says, as written: its opening (the words before
 *  the first heading, with no name) and each part after it, in order. */
export type PageBody = { opening: PageSection; sections: PageSection[] };

/** What a body says, by slot: each slot it fills, and each list it gives
 *  whole (`cv.do`, `cv.job`) with how many items it has. The site blanks the
 *  list's items past those (src/lib/pages/page-words.ts). */
export type PageWords = { slots: Record<string, string>; lists: Record<string, number> };

// ---------------------------------------------------------------- outlines

/** Paragraphs not claimed by another piece, a blank line between each. */
export type TextPiece = { kind: "text"; slot: SlotKey };
/** A line `Label: value`, or a bold label and its value: the value. The
 *  label is one of the `label` slot's words (as the code or Site Copy has
 *  them) or one of `also`. */
export type FieldPiece = { kind: "field"; slot: SlotKey; label?: SlotKey; also: readonly string[] };
/** An item of a labelled piece: its label's slot and its value's. */
export type LabelledItem = { label: SlotKey; value: SlotKey };
/** Lines that open with an item's label. `as` is how the writer writes them:
 *  a bullet each, or a paragraph each. */
export type LabelledPiece = { kind: "labelled"; as: "item" | "paragraph"; items: readonly LabelledItem[] };
/** A whole list, `prefix.1`…: the part's bullets, or its paragraphs. Past
 *  `max` (the places a designed component has), items are not read. */
export type ListPiece = { kind: "list"; prefix: ListName; from: "items" | "paragraphs"; max?: number };
/** Paragraphs in order into `prefix.1` to `prefix.<count>`: fewer leave the rest as they were. */
export type SeqPiece = { kind: "seq"; prefix: ListName; count: number };
/** A quote block. The writer puts it after the block of slot `after`, where
 *  the page shows it. */
export type QuotePiece = { kind: "quote"; slot: SlotKey; after?: SlotKey };

export type Piece = TextPiece | FieldPiece | LabelledPiece | ListPiece | SeqPiece | QuotePiece;

/** A part of the page under a heading, or an entry under a Heading 3 in one. */
export type Part = {
  /** the slot the heading's words are: a section's title */
  title?: SlotKey;
  /** slots whose words name the part, without the heading setting them: an eyebrow label */
  names?: readonly SlotKey[];
  /** other names the part goes by; the first is the heading the writer gives a part with no title */
  also?: readonly string[];
  pieces: readonly Piece[];
  /** the part's entries, each under a Heading 3 */
  entries?: readonly Part[];
};

export type Outline = {
  /** the words before the first heading */
  opening: readonly Piece[];
  /** the page's parts, in its order */
  sections: readonly Part[];
  /** the words after a divider, or under a heading called one of `also` */
  closing?: { also: readonly string[]; pieces: readonly Piece[] };
};

export const text = (slot: SlotKey): TextPiece => ({ kind: "text", slot });
/** A field: its slot, its other names, and the slot of the label the page shows it with, if any. */
export const field = (slot: SlotKey, also: readonly string[] = [], label?: SlotKey): FieldPiece => ({ kind: "field", slot, also, ...(label ? { label } : {}) });
export const labelled = (as: LabelledPiece["as"], items: readonly (readonly [SlotKey, SlotKey])[]): LabelledPiece => ({
  kind: "labelled",
  as,
  items: items.map(([label, value]) => ({ label, value })),
});
export const list = (prefix: ListName, { from = "items", max }: { from?: ListPiece["from"]; max?: number } = {}): ListPiece => ({ kind: "list", prefix, from, ...(max ? { max } : {}) });
export const seq = (prefix: ListName, count: number): SeqPiece => ({ kind: "seq", prefix, count });
export const quote = (slot: SlotKey, { after }: { after?: SlotKey } = {}): QuotePiece => ({ kind: "quote", slot, ...(after ? { after } : {}) });

// ---------------------------------------------------------------- shared

/** The words a slot has now: the code's, and its Site Copy row's. */
export const namesOf = (copy: SiteCopy, key: string): string[] =>
  [defaultWords(key), copy[key]].filter((name): name is string => Boolean(name?.trim()));

/** A section's lines, its entries' included, for a part that has no entries. */
export const linesOf = (section: PageSection | undefined): PageLine[] => (section ? [...section.lines, ...section.entries.flatMap((entry) => entry.lines)] : []);

/** Lines as a paragraph slot holds them: a blank line between each. */
export const paragraphs = (lines: readonly PageLine[]) => lines.map((line) => line.text).join("\n\n");

/**
 * Which of the site's entries each of the body's is, by its name whatever
 * its case: as the code has it or as its Site Copy row rewords it (`names`,
 * one list for each entry the site has, in its order). An entry no name
 * matches is taken for the site's entry at its own place in the list (renamed
 * in place), unless that one is matched by name; past the site's last entry,
 * or with its place taken, it is left out, its words having nowhere to go.
 * The site's entries the body does not name keep their words.
 */
export function matchByName(written: readonly string[], names: readonly (readonly string[])[]): (number | undefined)[] {
  const keys = names.map((list) => new Set(list.map(headingKey)));
  const taken = new Set<number>();
  const byName = written.map((name) => {
    const key = headingKey(name);
    const at = key ? keys.findIndex((set, i) => !taken.has(i) && set.has(key)) : -1;
    if (at < 0) return undefined;
    taken.add(at);
    return at;
  });
  return byName.map((at, i) => {
    if (at !== undefined || i >= names.length || taken.has(i)) return at;
    taken.add(i);
    return i;
  });
}

/** What a body fills, gathered: a slot is filled only with words. */
export function gather() {
  const words: PageWords = { slots: {}, lists: {} };
  const put = (key: string, value: string | undefined) => {
    if (value) words.slots[key] = value;
  };
  /** A slot set as the body has it, even to nothing: a job's client, which
   *  the code may give another job at the same place in the list. */
  const set = (key: string, value: string) => {
    words.slots[key] = value;
  };
  /** How many entries a list the body gives whole has (`cv.job`), when the
   *  body sets each entry's fields itself; none leaves the list as it was. */
  const count = (key: string, n: number) => {
    if (n) words.lists[key] = n;
  };
  /** A list the body gives whole: its items, counted from 1. */
  const list = (key: string, items: readonly string[]) => {
    const kept = items.filter(Boolean);
    kept.forEach((item, i) => (words.slots[itemKey(key, i + 1)] = item));
    count(key, kept.length);
  };
  return { words, put, set, count, list };
}

type Gathered = ReturnType<typeof gather>;

/**
 * A body with its dividers taken out, as the pages read before dividers
 * closed a page: the words after a divider are the part's (and the entry's)
 * it sits in. A copy: the body itself is cached as read.
 */
export function foldRules(body: PageBody): PageBody {
  const copy = (section: PageSection): PageSection => ({ name: section.name, lines: [...section.lines], entries: section.entries.map((entry) => ({ name: entry.name, lines: [...entry.lines] })) });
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

// ---------------------------------------------------------------- reading

/** The names a part goes by: its title's or its names' words, as the code
 *  and Site Copy have them, and its other names. */
const partNames = (part: Part, copy: SiteCopy): string[] => [
  ...(part.title ? namesOf(copy, part.title) : []),
  ...(part.names ?? []).flatMap((key) => namesOf(copy, key)),
  ...(part.also ?? []),
];

/** Plain apostrophes and no case, keeping the words' length, to compare a line's start by. */
const fold = (text: string) => text.replace(/[‘’]/g, "'").toLocaleLowerCase("en-GB");

/**
 * A line's bold label and the words after it: its leading bold run(s), and a
 * colon just after them, when more follows. A line bold all through has none.
 */
function boldLabel(line: PageLine): { label: string; rest: string } | undefined {
  const { lead, text } = line;
  if (!lead || lead.length >= text.length || !text.startsWith(lead)) return undefined;
  const after = text.slice(lead.length);
  const colon = /^\s*:/.exec(after);
  const label = colon ? `${lead}:` : lead;
  const rest = (colon ? after.slice(colon[0].length) : after).trim();
  return rest ? { label, rest } : undefined;
}

/** A line that opens with one of `labels` (a known label's words, a colon
 *  after it optional unless the words end with one): the label as matched,
 *  and the rest. The longest label wins: "Analytics Cookies" over "Analytics". */
function startsWithLabel(text: string, labels: readonly string[]): { name: string; rest: string } | undefined {
  const line = fold(text);
  let best: { name: string; rest: string } | undefined;
  for (const label of labels) {
    const bare = label.trim().replace(/\s*:\s*$/, "");
    if (!bare || (best && best.name.length >= bare.length) || !line.startsWith(fold(bare))) continue;
    const after = text.slice(bare.length);
    const colon = /^\s*:/.exec(after);
    if (colon) best = { name: bare, rest: after.slice(colon[0].length).trim() };
    else if (!/:\s*$/.test(label) && (after === "" || /^[\s(,.;]/.test(after))) best = { name: bare, rest: after.trim() };
  }
  return best;
}

/** A field's value on a line: after its bold label, or after `Label:`. */
function fieldValue(line: PageLine, labels: ReadonlySet<string>): string | undefined {
  const bold = boldLabel(line);
  if (bold && labels.has(headingKey(bold.label))) return bold.rest;
  const at = line.text.indexOf(":");
  if (at >= 1 && labels.has(headingKey(line.text.slice(0, at)))) return line.text.slice(at + 1).trim();
  return undefined;
}

/** What a structured piece takes from a line. */
type Claim = { at: number; value: string; item?: LabelledItem; label?: string };

/** The first of `places` at or after `pointer`, else the last before it. */
function pick(places: readonly number[], pointer: number): number | undefined {
  return places.find((at) => at >= pointer) ?? places.filter((at) => at < pointer).at(-1);
}

/**
 * A part's lines, read into its pieces' slots:
 *
 *  - a quote block is the part's quote; a line `Label: value` (or a bold
 *    label) a field names is that field; a line that opens with a labelled
 *    item's label, bold or as the page words it, is that item (matched by the
 *    label's name, an unknown bold label by its place);
 *  - a bullet is the part's list of bullets, if it has one;
 *  - every other line is text, and a run of text goes to the first text
 *    piece (text, seq, or a list of paragraphs) at or after the last piece a
 *    line went to, or with none left, the last before it: text before a list
 *    is its intro, text after it the line under it.
 */
function readPieces(pieces: readonly Piece[], lines: readonly PageLine[], copy: SiteCopy, out: Gathered) {
  const claims: (Claim | undefined)[] = lines.map(() => undefined);
  const quoteAt = pieces.findIndex((piece) => piece.kind === "quote");
  const fields = pieces.flatMap((piece, at) =>
    piece.kind === "field" ? [{ at, labels: new Set([...(piece.label ? namesOf(copy, piece.label) : []), ...piece.also].map(headingKey)) }] : [],
  );
  lines.forEach((line, i) => {
    if (line.quote && quoteAt >= 0) {
      claims[i] = { at: quoteAt, value: line.text };
      return;
    }
    for (const { at, labels } of fields) {
      const value = fieldValue(line, labels);
      if (value === undefined) continue;
      claims[i] = { at, value };
      return;
    }
  });

  // labelled lines, each matched to an item by its label's name, else by its place
  const items = pieces.flatMap((piece, at) => (piece.kind === "labelled" ? piece.items.map((item) => ({ at, item, names: namesOf(copy, item.label) })) : []));
  if (items.length) {
    const known = items.flatMap((item) => item.names);
    const candidates = lines.flatMap((line, i) => {
      if (claims[i]) return [];
      const bold = boldLabel(line);
      if (bold) return [{ i, name: bold.label, label: bold.label as string | undefined, rest: bold.rest }];
      const plain = startsWithLabel(line.text, known);
      return plain ? [{ i, name: plain.name, label: undefined, rest: plain.rest }] : [];
    });
    matchByName(
      candidates.map((candidate) => candidate.name),
      items.map((item) => item.names),
    ).forEach((k, j) => {
      if (k === undefined) return;
      const { i, label, rest } = candidates[j];
      claims[i] = { at: items[k].at, value: rest, item: items[k].item, label };
    });
  }

  const textual = pieces.flatMap((piece, at) => (piece.kind === "text" || piece.kind === "seq" || (piece.kind === "list" && piece.from === "paragraphs") ? [at] : []));
  const bullets = pieces.flatMap((piece, at) => (piece.kind === "list" && piece.from === "items" ? [at] : []));
  const held: string[][] = pieces.map(() => []);
  let pointer = 0;
  lines.forEach((line, i) => {
    const claim = claims[i];
    if (claim) {
      pointer = claim.at;
      const piece = pieces[claim.at];
      if (piece.kind === "labelled" && claim.item) {
        out.put(claim.item.label, claim.label);
        out.put(claim.item.value, claim.value);
      } else if (piece.kind === "field") {
        // the first line that gives a field is the field's
        if (!held[claim.at].length) out.put(piece.slot, claim.value);
        held[claim.at].push(claim.value);
      } else held[claim.at].push(claim.value);
      return;
    }
    const at = pick(line.item && bullets.length ? bullets : textual, pointer);
    if (at === undefined) return;
    held[at].push(line.text);
    pointer = at;
  });

  pieces.forEach((piece, at) => {
    const words = held[at];
    if (piece.kind === "text" || piece.kind === "quote") out.put(piece.slot, words.join("\n\n"));
    else if (piece.kind === "seq") words.slice(0, piece.count).forEach((line, n) => out.put(itemKey(piece.prefix, n + 1), line));
    else if (piece.kind === "list") out.list(piece.prefix, piece.max ? words.slice(0, piece.max) : words);
  });
}

/** A part as the body tells it: its heading (its title, if it has one), its
 *  own lines, and its entries, each matched to the part's by name. */
function readPart(part: Part, section: PageSection, copy: SiteCopy, out: Gathered) {
  if (part.title) out.put(part.title, section.name);
  const entries = part.entries ?? [];
  if (!entries.length) return readPieces(part.pieces, linesOf(section), copy, out);
  readPieces(part.pieces, section.lines, copy, out);
  matchByName(
    section.entries.map((entry) => entry.name),
    entries.map((entry) => partNames(entry, copy)),
  ).forEach((at, j) => {
    if (at !== undefined) readPart(entries[at], { ...section.entries[j], entries: [] }, copy, out);
  });
}

/**
 * What a body says by slot, read by a page's outline against Site Copy as it
 * is now (`copy`, by whose words the parts are known as well as by the code's).
 */
export function readOutline(outline: Outline, body: PageBody, copy: SiteCopy = {}): PageWords {
  const out = gather();
  const { closing } = outline;
  // with no closing, a divider is only a line across the page
  const { opening, sections } = closing ? body : foldRules(body);
  const names = outline.sections.map((part) => partNames(part, copy));
  const known = new Set(names.flat().map(headingKey));
  const closingNames = new Set((closing?.also ?? []).map(headingKey));
  const closed: PageLine[] = [];
  const headed: PageSection[] = [];
  for (const section of sections) {
    if (section.rule || (!known.has(headingKey(section.name)) && closingNames.has(headingKey(section.name)))) closed.push(...linesOf(section));
    else headed.push(section);
  }
  readPieces(outline.opening, linesOf(opening), copy, out);
  matchByName(
    headed.map((section) => section.name),
    names,
  ).forEach((at, j) => {
    if (at !== undefined) readPart(outline.sections[at], headed[j], copy, out);
  });
  if (closing) readPieces(closing.pieces, closed, copy, out);
  return out.words;
}

// ---------------------------------------------------------------- writing

/** Notion's longest run of text. */
const RUN = 2000;

/** A block to write: as Notion's API takes it, to be added to a page (a
 *  block read from a page is a `ReadBlock`, src/lib/notion/blocks.ts). */
export type NewBlock = { object: "block"; type: string; [payload: string]: unknown };

/** Words to write, bold or not. */
export type Run = { text: string; bold?: boolean };

/** A block of rich text: plain words, or runs (a bold label, then the rest). */
export function block(type: string, words: string | readonly Run[]): NewBlock {
  const runs = typeof words === "string" ? [{ text: words }] : words;
  const rich = runs.flatMap(({ text, bold }) => {
    const out = [];
    for (let at = 0; at < text.length; at += RUN) out.push({ type: "text", text: { content: text.slice(at, at + RUN) }, ...(bold ? { annotations: { bold: true } } : {}) });
    return out;
  });
  return { object: "block", type, [type]: { rich_text: rich } };
}

export const h2 = (text: string) => block("heading_2", text);
export const h3 = (text: string) => block("heading_3", text);
export const p = (words: string | readonly Run[]) => block("paragraph", words);
export const li = (words: string | readonly Run[]) => block("bulleted_list_item", words);
export const divider = (): NewBlock => ({ object: "block", type: "divider", divider: {} });

/** The label a field is written with: its label slot's words without their colon, else its first other name. */
const fieldLabel = (piece: FieldPiece, t: T) => (piece.label ? t(piece.label).trim().replace(/\s*:\s*$/, "") : "") || piece.also[0] || "";

/** A slot's words as the paragraphs a body writes them in. */
const paragraphsOf = (words: string) => words.split(/\n\s*\n/).map((line) => line.trim()).filter(Boolean);

/** A part's pieces as blocks, in the page's order; a quote after its `after` slot's block. */
function writePieces(pieces: readonly Piece[], t: T): NewBlock[] {
  const out: { key: string; block: NewBlock }[] = [];
  const later: { after: string; block: NewBlock }[] = [];
  const push = (key: string, block: NewBlock) => out.push({ key, block });
  for (const piece of pieces) {
    if (piece.kind === "text") paragraphsOf(t(piece.slot)).forEach((line) => push(piece.slot, p(line)));
    else if (piece.kind === "field") {
      const value = t(piece.slot);
      if (value) push(piece.slot, p(`${fieldLabel(piece, t)}: ${value}`));
    } else if (piece.kind === "labelled") {
      for (const item of piece.items) {
        const runs = [{ text: t(item.label), bold: true }, { text: ` ${t(item.value)}` }];
        push(item.value, piece.as === "item" ? li(runs) : p(runs));
      }
    } else if (piece.kind === "list") {
      const items = itemsOf(t, piece.prefix, 0);
      const shown = piece.max ? items.slice(0, piece.max) : items;
      shown.forEach((item, i) => push(itemKey(piece.prefix, i + 1), piece.from === "items" ? li(item) : p(item)));
    } else if (piece.kind === "seq") {
      for (let n = 1; n <= piece.count; n++) {
        const line = t(itemKey(piece.prefix, n));
        if (line) push(itemKey(piece.prefix, n), p(line));
      }
    } else {
      const words = t(piece.slot);
      if (!words) continue;
      const written = block("quote", words);
      if (piece.after) later.push({ after: piece.after, block: written });
      else push(piece.slot, written);
    }
  }
  for (const { after, block: written } of later) {
    const at = out.findLastIndex((entry) => entry.key === after);
    out.splice(at < 0 ? out.length : at + 1, 0, { key: "", block: written });
  }
  return out.map((entry) => entry.block);
}

/** A part's heading: its title's words, else its first other name, else its first name's words. */
const headingOf = (part: Part, t: T) => (part.title ? t(part.title) : (part.also?.[0] ?? (part.names?.[0] ? t(part.names[0]) : "")));

function writePart(part: Part, t: T, heading: (text: string) => NewBlock): NewBlock[] {
  return [heading(headingOf(part, t)), ...writePieces(part.pieces, t), ...(part.entries ?? []).flatMap((entry) => writePart(entry, t, h3))];
}

/**
 * A page's words as they are now (`t`, over the resolved slots of
 * `outlineSlots`), written as its outline reads them: the opening, a Heading 2
 * for each part (a Heading 3 for each entry), then a divider and the closing.
 * `readOutline` reads them back to the same words.
 */
export function writeOutline(outline: Outline, t: T): NewBlock[] {
  const out = [...writePieces(outline.opening, t), ...outline.sections.flatMap((part) => writePart(part, t, h2))];
  const closing = outline.closing ? writePieces(outline.closing.pieces, t) : [];
  return closing.length ? [...out, divider(), ...closing] : out;
}

/** Every slot an outline reads or writes, a list's by its prefix, to resolve for `writeOutline`. */
export function outlineSlots(outline: Outline): string[] {
  const keys = new Set<string>();
  const pieces = (list: readonly Piece[]) => {
    for (const piece of list) {
      if (piece.kind === "list" || piece.kind === "seq") keys.add(`${piece.prefix}.`);
      else if (piece.kind === "labelled") piece.items.forEach((item) => keys.add(item.label).add(item.value));
      else {
        keys.add(piece.slot);
        if (piece.kind === "field" && piece.label) keys.add(piece.label);
      }
    }
  };
  const part = (each: Part) => {
    if (each.title) keys.add(each.title);
    each.names?.forEach((key) => keys.add(key));
    pieces(each.pieces);
    each.entries?.forEach(part);
  };
  pieces(outline.opening);
  outline.sections.forEach(part);
  if (outline.closing) pieces(outline.closing.pieces);
  return [...keys];
}
