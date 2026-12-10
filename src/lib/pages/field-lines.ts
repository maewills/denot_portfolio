/**
 * A Page row's labelled lines: `Label: value`, a bold label and its value,
 * or "Area: detail". Every reader of a Page row's body (the outline's,
 * ./page-outline.ts, and the CV's, About's and Links' own, ./page-own.ts)
 * reads a line's label here, and every writer writes one here, so a line is
 * written as it is read back.
 *
 * A label is known by its `headingKey`: whatever its case, apostrophes or
 * closing colon. How much of a line a label may be differs by what the line
 * is, and each rule has its function:
 *
 *  - `labelColon`: a field's line, `Dates: 2021 to 2026`. Its label ends at
 *    the first colon; the value may hold more (`Time: 10:00`). Every page's
 *    field lines read this way.
 *  - `boldLabel`: a field or a labelled item written with its label in bold,
 *    a colon after it optional. Only the pages read by outline know these:
 *    on the CV a job's line may open with bold words that are not a label.
 *  - `startsWithLabel`: a line that opens with a known label's words, with
 *    no colon needed (a labelled item on the legal pages).
 *  - `splitLabel`: a list item that is a label and its note, "Design: Figma"
 *    (a CV skill, a Links button). Its label ends at the first colon *and
 *    space*, so "Time:10" stays whole, as such an item always has.
 */
import { foldText, headingKey } from "@/lib/text-key";
import { p, type NewBlock } from "./body-blocks";
import type { PageLine } from "./page-outline";

// ---------------------------------------------------------------- reading

/** A line `Label: value` split at its first colon: the label as written and
 *  the value, trimmed. Undefined with no colon, or nothing before it. */
export function labelColon(text: string): { label: string; value: string } | undefined {
  const at = text.indexOf(":");
  return at < 1 ? undefined : { label: text.slice(0, at), value: text.slice(at + 1).trim() };
}

/**
 * A line's bold label and the words after it: its leading bold run(s), and a
 * colon just after them, when more follows. A line bold all through has none.
 */
export function boldLabel(line: PageLine): { label: string; rest: string } | undefined {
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
export function startsWithLabel(text: string, labels: readonly string[]): { name: string; rest: string } | undefined {
  const line = foldText(text);
  let best: { name: string; rest: string } | undefined;
  for (const label of labels) {
    const bare = label.trim().replace(/\s*:\s*$/, "");
    if (!bare || (best && best.name.length >= bare.length) || !line.startsWith(foldText(bare))) continue;
    const after = text.slice(bare.length);
    const colon = /^\s*:/.exec(after);
    if (colon) best = { name: bare, rest: after.slice(colon[0].length).trim() };
    else if (!/:\s*$/.test(label) && (after === "" || /^[\s(,.;]/.test(after))) best = { name: bare, rest: after.trim() };
  }
  return best;
}

/** A line split at its label: the words before and after the first `: `
 *  ("Area: detail"); all of them before, with no `: `. */
export function splitLabel(text: string): [string, string] {
  const at = text.indexOf(": ");
  return at < 0 ? [text.trim(), ""] : [text.slice(0, at).trim(), text.slice(at + 2).trim()];
}

// ---------------------------------------------------------------- writing

/** A label and its words as one line: `Label: value`, read back by
 *  `labelColon`, or by `splitLabel` when the value has words. */
export const labelLine = (label: string, value: string) => `${label}: ${value}`;

/** A `Label: value` line, as a body writes a field. */
export const fieldLine = (label: string, value: string): NewBlock => p(labelLine(label, value));

// ---------------------------------------------------------------- a page's own fields

/** A page's fields, each with the labels a body may give it; the first is
 *  the one it is written with. */
export type FieldLabels<F extends string> = Readonly<Record<F, readonly [string, ...string[]]>>;

/** A page's fields, read and written from one table, so the label a field
 *  is written with is always one it is read by. */
export type FieldSet<F extends string> = {
  /** a `Label: value` line as the field its label names and its value; undefined for any other line */
  read: (text: string) => [F, string] | undefined;
  /** a field's line, written with its first label */
  line: (field: F, value: string) => NewBlock;
};

export function fieldSet<F extends string>(labels: FieldLabels<F>): FieldSet<F> {
  const byKey = new Map<string, F>();
  for (const field of Object.keys(labels) as F[]) for (const label of labels[field]) byKey.set(headingKey(label), field);
  return {
    read: (text) => {
      const split = labelColon(text);
      if (!split) return undefined;
      const field = byKey.get(headingKey(split.label));
      return field ? [field, split.value] : undefined;
    },
    line: (field, value) => fieldLine(labels[field][0], value),
  };
}
