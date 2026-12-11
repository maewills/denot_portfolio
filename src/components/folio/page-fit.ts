/**
 * How tall the book must be for every page's words to fit (see Folio.tsx,
 * "A page that holds all its words").
 *
 * The book is drawn at a height set from its width (Folio.module.css, --H),
 * and a page's words sit in a box inset from its edges (.pad). When the
 * words run past that box (a long name or a long paragraph from Notion, a
 * reader's own wider letter and line spacing, a font that comes in larger
 * than its stand-in), the page cut them off. Measured on a copy of each
 * page drawn at the book's own height, the box's overflow says how much
 * taller the book must be; the book takes the most any page needs, so it
 * does not change height as it turns.
 */

/** One page's box of words, as measured: how tall it is, and how tall its words are. */
export type PageBox = {
  /** The page, drawn at the book's own height (px). */
  page: number;
  /** The box the words sit in (its clientHeight, px). */
  box: number;
  /** The words in it (its scrollHeight, px). */
  words: number;
};

/**
 * The height the book needs (px), or 0 when every page's words fit at the
 * height it is drawn. Boxes not laid out (0 tall: a mode not shown) are
 * passed over. Rounded up, so a fraction of a pixel never cuts a line.
 */
export function fitHeight(pages: readonly PageBox[]): number {
  let need = 0;
  for (const { page, box, words } of pages) {
    if (page <= 0 || box <= 0) continue;
    const over = words - box;
    if (over > 0.5) need = Math.max(need, Math.ceil(page + over));
  }
  return need;
}
