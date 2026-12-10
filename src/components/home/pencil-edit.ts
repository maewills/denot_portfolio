/**
 * The Intro card's lines, set as a pencil edit (Intro.tsx): the set-up line
 * crosses out the words it puts in quotes, and the turn is underlined from the
 * thing it finds. Her lines are plain words in Notion (intro.card.1 and .2),
 * so these find the parts in the words themselves:
 *
 *  - **Crossed out:** the set-up's first phrase in double quotes ("" or the
 *    curly pair), the marks and all: `to "build the thing."`.
 *  - **Underlined:** the turn from its first "the", "a" or "an" to the end,
 *    the thing it lands on: `It's finding the shape of it.` underlines
 *    `the shape of it.`. A turn with none of them is underlined whole.
 *
 * Pure, so it is tested on its own (pencil-edit.test.ts).
 */

/** A line in three: the words before, the part marked, and the words after. */
export type Marked = { before: string; marked: string; after: string };

const QUOTED = /["“][^"“”]+["”]/;
const ARTICLE = /\b(?:the|a|an)\b/i;

/** The set-up's first phrase in double quotes, to be crossed out; null when it quotes nothing. */
export function crossedOut(line: string): Marked | null {
  const found = QUOTED.exec(line);
  if (!found) return null;
  return { before: line.slice(0, found.index), marked: found[0], after: line.slice(found.index + found[0].length) };
}

/** The turn, from the thing it finds to its end, to be underlined; the whole line when it names nothing so. */
export function underlined(line: string): Marked {
  const found = ARTICLE.exec(line);
  const from = found ? found.index : 0;
  return { before: line.slice(0, from), marked: line.slice(from), after: "" };
}
