/**
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/alt-text.ts).
 *
 * Alt text, which Notion's API does not give: Notion's editor has an alt text
 * setting for a picture, but the API returns only the file and its caption.
 * So an editor writes it where the site can read it: a line of an image
 * block's caption
 *   that starts with "Alt:" (or "Alt text:") is what a screen reader reads,
 *   and is not shown. The rest of the caption is shown under the picture. A
 *   bare "Alt:" marks the picture as decoration.
 */
import type { RichRun } from "./types";

/** A line that starts with "Alt:" or "Alt text:", in any case. */
const ALT_LINE = /(^|\n)[ \t]*alt(?:[ \t]+text)?[ \t]*:[ \t]*([^\n]*)/i;

export type SplitCaption = {
  /** what is shown under the picture: the caption without its alt line */
  caption: RichRun[];
  /** what a screen reader reads: the alt line's words, "" for a picture
   *  marked as decoration, or null when the caption has no alt line */
  alt: string | null;
};

/** A copy of a text run holding only `text`. */
const sliceRun = (run: RichRun, text: string): RichRun => ({
  ...run,
  plain_text: text,
  ...(run.text ? { text: { ...run.text, content: text } } : {}),
});

/** The runs with the characters from `from` to `to` (of their joined text)
 *  taken out. A mention or an equation is kept whole unless all of it is
 *  inside the cut: only a text run can be split. */
function cut(runs: RichRun[], from: number, to: number): RichRun[] {
  const out: RichRun[] = [];
  let at = 0;
  for (const run of runs) {
    const text = run.plain_text ?? "";
    const start = at;
    const end = at + text.length;
    at = end;
    if (end <= from || start >= to) {
      out.push(run);
      continue;
    }
    if (start >= from && end <= to) continue;
    if ((run.type ?? "text") !== "text") {
      out.push(run);
      continue;
    }
    const before = text.slice(0, Math.max(0, from - start));
    const after = text.slice(Math.max(0, to - start));
    if (before) out.push(sliceRun(run, before));
    if (after) out.push(sliceRun(run, after));
  }
  return out;
}

/** A picture's caption, split into what is shown and what is read. */
export function splitCaption(runs: RichRun[] | undefined): SplitCaption {
  const all = runs ?? [];
  const text = all.map((r) => r.plain_text ?? "").join("");
  const match = ALT_LINE.exec(text);
  if (!match) return { caption: all, alt: null };
  // the line goes, and with it the line break that joined it to the rest
  const from = match.index;
  let to = match.index + match[0].length;
  if (!match[1] && text[to] === "\n") to += 1;
  const caption = cut(all, from, to);
  const shown = caption.map((r) => r.plain_text ?? "").join("");
  return { caption: shown.trim() ? caption : [], alt: match[2].trim() };
}
