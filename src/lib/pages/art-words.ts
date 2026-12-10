/**
 * What an Art row in Notion says about its chapter, on the site.
 *
 * Each chapter of the Art page (src/lib/site/art.ts) can have a row in
 * Notion: Kind = Art, its Slug the chapter's id. Besides its pictures
 * (src/lib/content/art-pictures.ts), the row holds the chapter's words:
 *
 *   The row                    a chapter's slot              Image-making's slot
 *   Title                      art.section.<id>.title        art.ui.drawings.heading
 *   Description                art.section.<id>.body.1       art.ui.drawings.intro
 *   each paragraph of its page art.section.<id>.body.2…      (not read)
 *
 * The Description is the chapter's opening paragraph and the page carries
 * on from it (./art-body.ts); a page that opens with the Description's own
 * words says them once. Together they are the whole list: more paragraphs
 * than the code has are added, and every one past the last is left blank,
 * so hidden. Image-making's line is its Description alone: its page is
 * not read, since its credit and its drawings' words have slots of their
 * own (`art.credit`, `art.drawing.<n>.`; the row's Text for its pictures).
 *
 * The row is the chapter's one place for its words. What it says wins over
 * the Art page's own row (Kind = Page, `art`), over the slots' Site Copy
 * rows and over the code; what it leaves empty stays as they have it. Only
 * a ticked row that is not Hidden is read (src/lib/notion/rows.ts), and an
 * unticked one takes its chapter off the page, words and all.
 */
import { artSectionKey } from "@/lib/copy/art";
import { blankListPast, type SiteCopy } from "@/lib/copy/slots";
import type { ArtWords } from "@/lib/notion/rows";
import { DRAWINGS_CHAPTER, SECTIONS } from "@/lib/site/art";
import { nameKey } from "@/lib/text-key";

/** Whether a Slug names a chapter whose words are a list of paragraphs: an
 *  Art row with any other (Image-making's, or a chapter the page does not
 *  have) has no body to read (src/lib/content/store.ts). */
export const hasArtBody = (id: string): boolean => SECTIONS.some((section) => section.id === id);

/** A chapter's paragraphs as its row gives them: the Description, then the
 *  page's, without the page's first when it only says the Description again. */
export function chapterParagraphs(words: ArtWords | undefined, body: readonly string[] = []): string[] {
  const opening = words?.description;
  if (!opening) return [...body];
  return [opening, ...(body.length && nameKey(body[0]) === nameKey(opening) ? body.slice(1) : body)];
}

/**
 * The Site Copy slots the Art rows fill (see above), read against Site Copy
 * as it is now (`copy`), ready to lay over it. A row for a chapter the page
 * does not have is passed over.
 */
export function artCopy(words: Record<string, ArtWords>, bodies: Record<string, readonly string[]> = {}, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of new Set([...Object.keys(words), ...Object.keys(bodies)])) {
    const title = words[id]?.title;
    if (id === DRAWINGS_CHAPTER) {
      if (title) out["art.ui.drawings.heading"] = title;
      if (words[id]?.description) out["art.ui.drawings.intro"] = words[id].description;
      continue;
    }
    if (!hasArtBody(id)) continue;
    const paragraphs = chapterParagraphs(words[id], bodies[id]);
    if (title) out[artSectionKey(id, "title")] = title;
    if (!paragraphs.length) continue;
    const list = artSectionKey(id, "body");
    Object.assign(out, blankListPast(list, paragraphs.length, copy));
    paragraphs.forEach((paragraph, i) => (out[`${list}.${i + 1}`] = paragraph));
  }
  return out;
}

/** Site Copy with the Art rows laid over it: what every page reads. */
export function withArtRows(copy: SiteCopy, words: Record<string, ArtWords>, bodies: Record<string, readonly string[]> = {}): SiteCopy {
  return { ...copy, ...artCopy(words, bodies, copy) };
}
