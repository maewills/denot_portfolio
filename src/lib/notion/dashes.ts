/**
 * No em dashes in the site's own words. The code holds none
 * (src/lib/no-em-dash.test.ts says so), and a Site Copy row's words have
 * them taken out as they are read (./rows.ts, readContent), so a dash typed
 * into a slot never shows. The Field Notes intro, when it is the database's
 * description, is read the same way (./client.ts).
 *
 * Writing is not site copy: a note, its title and caption, and an author's
 * bio keep every dash as written (a quotation's attribution, an aside).
 *
 * A dash between words becomes a comma: "work <dash> and play" reads "work,
 * and play". Where a comma would sit badly the dash goes quietly:
 *
 *  - at the start or end of a line ("<dash> Doctor Who" reads "Doctor Who");
 *  - after punctuation, or an opening bracket or quote;
 *  - before punctuation, or a closing bracket or quote.
 *
 * The em dash (U+2014), the horizontal bar (U+2015) and an en dash with space
 * on both sides (standing in for an em dash) all count. An en dash between
 * numbers, as in a range of years, is kept.
 */

/** A dash and the spaces around it. Spaces only, not line breaks: the break
 *  is what says the dash began or ended a line. */
const DASH = /[ \t\u00a0]*[\u2014\u2015]+[ \t\u00a0]*|[ \t\u00a0]+\u2013[ \t\u00a0]+/g;

/** Characters a comma never follows, and the dash goes without one. */
const NO_COMMA_AFTER = /[,;:.!?…([{"'“‘«\-\u2013]/;
/** Characters a comma never comes before. */
const NO_COMMA_BEFORE = /[,;:.!?…)\]}"'”’»\-\u2013]/;
/** Opening brackets and quotes: the dash goes with no space at all. */
const OPENING = /[([{"'“‘«]/;

/** `text` with its em dashes taken out. */
export function calmDashes(text: string): string {
  if (!/[\u2013\u2014\u2015]/.test(text)) return text;
  return text.replace(DASH, (dash: string, at: number) => {
    const before = text[at - 1];
    const after = text[at + dash.length];
    if (before === undefined || before === "\n" || after === undefined || after === "\n") return "";
    if (NO_COMMA_BEFORE.test(after)) return "";
    if (NO_COMMA_AFTER.test(before)) return OPENING.test(before) ? "" : " ";
    return ", ";
  });
}
