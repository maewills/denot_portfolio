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
import { headingKey } from "@/lib/text-key";
import { block, divider, h2, h3, li, p, type NewBlock } from "./body-blocks";
import { boldLabel, fieldLine, labelColon, startsWithLabel } from "./field-lines";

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
export const paragraphs = (lines: readonly Said[]) => lines.map((line) => line.text).join("\n\n");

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
export function gather() {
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

type Gathered = ReturnType<typeof gather>;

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

// ---------------------------------------------------------------- reading

/** The names a part goes by: its title's or its names' words, as the code
 *  and Site Copy have them, and its other names. */
const partNames = (part: Part, copy: SiteCopy): string[] => [
  ...(part.title ? namesOf(copy, part.title) : []),
  ...(part.names ?? []).flatMap((key) => namesOf(copy, key)),
  ...(part.also ?? []),
];

/** A field's value on a line: after its bold label, or after `Label:`
 *  (./field-lines.ts reads both). */
function fieldValue(line: PageLine, labels: ReadonlySet<string>): string | undefined {
  const bold = boldLabel(line);
  if (bold && labels.has(headingKey(bold.label))) return bold.rest;
  const split = labelColon(line.text);
  return split && labels.has(headingKey(split.label)) ? split.value : undefined;
}


/** A line a structured piece takes (`at`, the piece's place in the part):
 *  its value, for a labelled item the item and the label as written, and
 *  the line's last edit (`edited`). */
type Claim = { at: number; value: string; item?: LabelledItem; label?: string; edited?: string };

/** Each line's claim, or undefined for a line no structured piece takes. */
type Claims = readonly (Claim | undefined)[];

/** The first of `places` at or after `pointer`, else the last before it. */
function pick(places: readonly number[], pointer: number): number | undefined {
  return places.find((at) => at >= pointer) ?? places.filter((at) => at < pointer).at(-1);
}

/**
 * The lines a quote or a field takes, first: a quote block is the part's
 * quote; a line `Label: value` (or a bold label) a field names is that field.
 */
function claimNamed(pieces: readonly Piece[], lines: readonly PageLine[], copy: SiteCopy): Claims {
  const quoteAt = pieces.findIndex((piece) => piece.kind === "quote");
  const fields = pieces.flatMap((piece, at) =>
    piece.kind === "field" ? [{ at, labels: new Set([...(piece.label ? namesOf(copy, piece.label) : []), ...piece.also].map(headingKey)) }] : [],
  );
  return lines.map((line): Claim | undefined => {
    if (line.quote && quoteAt >= 0) return { at: quoteAt, value: line.text, edited: line.edited };
    for (const { at, labels } of fields) {
      const value = fieldValue(line, labels);
      if (value !== undefined) return { at, value, edited: line.edited };
    }
    return undefined;
  });
}

/**
 * The lines labelled items take, of those `claims` leaves: a line that opens
 * with an item's label, bold or as the page words it, matched to an item by
 * the label's name, an unknown bold label by its place. `claims` with these added.
 */
function claimLabelled(pieces: readonly Piece[], lines: readonly PageLine[], copy: SiteCopy, claims: Claims): Claims {
  const items = pieces.flatMap((piece, at) => (piece.kind === "labelled" ? piece.items.map((item) => ({ at, item, names: namesOf(copy, item.label) })) : []));
  if (!items.length) return claims;
  const known = items.flatMap((item) => item.names);
  const candidates = lines.flatMap((line, i) => {
    if (claims[i]) return [];
    const bold = boldLabel(line);
    if (bold) return [{ i, name: bold.label, label: bold.label as string | undefined, rest: bold.rest }];
    const plain = startsWithLabel(line.text, known);
    return plain ? [{ i, name: plain.name, label: undefined, rest: plain.rest }] : [];
  });
  const out = [...claims];
  matchByName(
    candidates.map((candidate) => candidate.name),
    items.map((item) => item.names),
  ).forEach((k, j) => {
    if (k === undefined) return;
    const { i, label, rest } = candidates[j];
    out[i] = { at: items[k].at, value: rest, item: items[k].item, label, edited: lines[i].edited };
  });
  return out;
}

/**
 * Every line placed in a piece, by where the lines before it went
 * (`pointer`): a claimed line in its claim's piece; a bullet in the part's
 * list of bullets, if it has one; any other line is text, and goes to the
 * first text piece (text, seq, or a list of paragraphs) at or after the last
 * piece a line went to, or with none left, the last before it. The words each
 * piece holds, by its place: a claimed line's value, an unclaimed line's
 * text, each with its line's last edit. A labelled item holds none: its
 * claim is all it says.
 */
function placeLines(pieces: readonly Piece[], lines: readonly PageLine[], claims: Claims): Said[][] {
  const textual = pieces.flatMap((piece, at) => (piece.kind === "text" || piece.kind === "seq" || (piece.kind === "list" && piece.from === "paragraphs") ? [at] : []));
  const bullets = pieces.flatMap((piece, at) => (piece.kind === "list" && piece.from === "items" ? [at] : []));
  const held: Said[][] = pieces.map(() => []);
  let pointer = 0;
  lines.forEach((line, i) => {
    const claim = claims[i];
    if (claim) {
      pointer = claim.at;
      if (pieces[claim.at].kind !== "labelled") held[claim.at].push({ text: claim.value, edited: claim.edited });
      return;
    }
    const at = pick(line.item && bullets.length ? bullets : textual, pointer);
    if (at === undefined) return;
    held[at].push(line);
    pointer = at;
  });
  return held;
}

/** Each piece's words into its slots: what it holds (`held`), and each
 *  labelled item's label as written and its value (`claims`). */
function fillPieces(pieces: readonly Piece[], held: readonly Said[][], claims: Claims, out: Gathered) {
  for (const claim of claims) {
    if (!claim?.item) continue;
    out.put(claim.item.label, claim.label, claim);
    out.put(claim.item.value, claim.value, claim);
  }
  pieces.forEach((piece, at) => {
    const words = held[at];
    // the first line that gives a field is the field's
    if (piece.kind === "field") out.put(piece.slot, words[0]?.text, words[0]);
    else if (piece.kind === "text" || piece.kind === "quote") out.put(piece.slot, paragraphs(words), words);
    else if (piece.kind === "seq") words.slice(0, piece.count).forEach((line, n) => out.put(itemKey(piece.prefix, n + 1), line.text, line));
    else if (piece.kind === "list") out.list(piece.prefix, piece.max ? words.slice(0, piece.max) : words);
  });
}

/**
 * A part's lines, read into its pieces' slots, in four steps: the lines a
 * quote or a field takes (`claimNamed`), then those a labelled item takes
 * (`claimLabelled`), then every line placed in a piece (`placeLines`), then
 * each piece's words into its slots (`fillPieces`). Text before a list is
 * its intro, text after it the line under it.
 */
function readPieces(pieces: readonly Piece[], lines: readonly PageLine[], copy: SiteCopy, out: Gathered) {
  const claims = claimLabelled(pieces, lines, copy, claimNamed(pieces, lines, copy));
  fillPieces(pieces, placeLines(pieces, lines, claims), claims, out);
}

/** A part as the body tells it: its heading (its title, if it has one), its
 *  own lines, and its entries, each matched to the part's by name. */
function readPart(part: Part, section: PageSection, copy: SiteCopy, out: Gathered) {
  if (part.title) out.put(part.title, section.name, section);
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
      if (value) push(piece.slot, fieldLine(fieldLabel(piece, t), value));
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
