/**
 * Words as the site compares them: one normalizer for every name and heading
 * it matches by, written however she likes in Notion. A Person row's name
 * (src/lib/notion/rows.ts), a Work row's Theme (src/lib/pages/work-words.ts),
 * a heading in a Page or Work row's body and a line's label
 * (src/lib/pages/page-body.ts, src/lib/pages/work-body.ts) are all compared
 * by these keys, so two of them can never disagree on what "the same words" is.
 */

/** Plain apostrophes and no case, keeping the words' length, so a match
 *  found in the folded words is at the same place in the words as written. */
export const foldText = (text: string) => text.replace(/[‘’]/g, "'").toLocaleLowerCase("en-GB");

/** A name, to match by: no outer spaces, one space between words, plain apostrophes, no case. */
export const nameKey = (name: string) => foldText(name.trim().replace(/\s+/g, " "));

/** A heading or a label, to match by: its name's key, without a closing colon or full stop. */
export const headingKey = (text: string) => nameKey(text).replace(/[:.]\s*$/, "");
