/**
 * What an Art row in Notion says about its chapter, on the site.
 *
 * Each chapter of the Art page (src/lib/site/art.ts) can have a row in
 * Notion: Kind = Art, its Slug the chapter's id. Besides its pictures
 * (src/lib/content/art-pictures.ts), the row holds the rest of the chapter:
 *
 *   The row                    a chapter's slot              Image-making's slot
 *   Title                      art.section.<id>.title        art.ui.drawings.heading
 *   Description                art.section.<id>.body.1       art.ui.drawings.intro
 *   each paragraph of its page art.section.<id>.body.2…      (not read)
 *   Link                       the Link of art.link.<place>  (not read)
 *   Text's `Link:` line        art.link.<place>              (not read)
 *   a film on its page         the Link of                   (not read)
 *                              art.section.<id>.video, its
 *                              caption the slot's words
 *
 * The Description is the chapter's opening paragraph and the page carries
 * on from it (./art-body.ts); a page that opens with the Description's own
 * words says them once. Together they are the whole list: more paragraphs
 * than the code has are added, and every one past the last is left blank,
 * so hidden. Image-making's line is its Description alone: its page is
 * not read, since its credit and its drawings' words have slots of their
 * own (`art.credit`, `art.drawing.<n>.`; the row's Text for its pictures).
 *
 * The row's Link is where the chapter's button goes, and its Text's
 * `Link:` line the button's words, for a chapter whose art is elsewhere
 * (`place`: ELSEWHERE in src/lib/site/art.ts). The address counts on that
 * place's own site only (`placeUrl`): any other is left out, so the Site
 * Copy row's, or the code's, stands. A film on its page plays in a chapter
 * whose frame holds one (`video`: Midori Note's); a chapter with no frame
 * passes it over. A paragraph of its page that is one link from end to end
 * (./art-body.ts) is a link on the page: its address is the Link of its
 * slot (`artLinks`).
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
import { DRAWINGS_CHAPTER, ELSEWHERE, placeUrl, SECTIONS, type Elsewhere } from "@/lib/site/art";
import { nameKey } from "@/lib/text-key";
import type { ArtBody } from "./art-body";

/** Whether a Slug names a chapter whose words are a list of paragraphs: an
 *  Art row with any other (Image-making's, or a chapter the page does not
 *  have) has no body to read (src/lib/content/store.ts). */
export const hasArtBody = (id: string): boolean => SECTIONS.some((section) => section.id === id);

/** Whether a chapter's frame holds a film, so a film on its row's page plays there. */
const holdsFilm = (id: string): boolean => SECTIONS.some((section) => section.id === id && section.video);

/** The place a chapter of the code's sends its button to, if it has one. */
const chapterPlace = (id: string): Elsewhere | undefined => SECTIONS.find((section) => section.id === id)?.place;

/** The slot of a place's button: its words, and its address. */
const buttonKey = (place: Elsewhere) => `art.link.${place}`;

/** The slots whose Site Copy row carries an address as well as words: each
 *  button's, and each film's. */
const ADDRESSED: ReadonlySet<string> = new Set([
  ...ELSEWHERE.map((place) => buttonKey(place.id)),
  ...SECTIONS.filter((section) => section.video).map((section) => artSectionKey(section.id, "video")),
]);

/** A chapter's paragraphs as its row gives them: the Description, then the
 *  page's, without the page's first when it only says the Description again. */
export function chapterParagraphs(words: ArtWords | undefined, body: readonly string[] = []): string[] {
  const opening = words?.description;
  if (!opening) return [...body];
  return [opening, ...(body.length && nameKey(body[0]) === nameKey(opening) ? body.slice(1) : body)];
}

/** A body's paragraphs, words alone. */
const textOf = (body: ArtBody | undefined): string[] => body?.lines.map((line) => line.text) ?? [];

/**
 * The Site Copy slots the Art rows fill with words (see above), read against
 * Site Copy as it is now (`copy`), ready to lay over it. A row for a chapter
 * the page does not have is passed over.
 */
export function artCopy(words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of new Set([...Object.keys(words), ...Object.keys(bodies)])) {
    const title = words[id]?.title;
    if (id === DRAWINGS_CHAPTER) {
      if (title) out["art.ui.drawings.heading"] = title;
      if (words[id]?.description) out["art.ui.drawings.intro"] = words[id].description;
      continue;
    }
    if (!hasArtBody(id)) continue;
    if (title) out[artSectionKey(id, "title")] = title;
    const place = chapterPlace(id);
    const label = words[id]?.linkLabel;
    if (label && place) out[buttonKey(place)] = label;
    const caption = bodies[id]?.film?.caption;
    if (caption && holdsFilm(id)) out[artSectionKey(id, "video")] = caption;
    const paragraphs = chapterParagraphs(words[id], textOf(bodies[id]));
    if (!paragraphs.length) continue;
    const list = artSectionKey(id, "body");
    Object.assign(out, blankListPast(list, paragraphs.length, copy));
    paragraphs.forEach((paragraph, i) => (out[`${list}.${i + 1}`] = paragraph));
  }
  return out;
}

/**
 * The addresses the Art rows give, by the slot each belongs to, as Site Copy
 * rows' Links are kept: a row's Link under its chapter's button
 * (`art.link.<place>`) when it is on that place's own site (`placeUrl`), a
 * film's under its chapter's frame (`art.section.<id>.video`) when the
 * frame holds one, and a paragraph of its page that is one link under that
 * paragraph's slot, counted as `chapterParagraphs` lays them out.
 */
export function artLinks(words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  // the code's chapters, then any chapter that is in Notion alone (./new-rows.ts): its paragraphs' links
  for (const id of new Set([...SECTIONS.map((section) => section.id), ...Object.keys(bodies)])) {
    if (id === DRAWINGS_CHAPTER) continue;
    const row = words[id];
    const place = chapterPlace(id);
    const button = place && placeUrl(place, row?.link);
    if (place && button) out[buttonKey(place)] = button;
    const film = bodies[id]?.film;
    if (film && holdsFilm(id)) out[artSectionKey(id, "video")] = film.url;
    const lines = bodies[id]?.lines ?? [];
    const paragraphs = chapterParagraphs(row, textOf(bodies[id]));
    // the Description is the first when the row has one; the page's lines are the last of them
    const before = paragraphs.length - lines.length;
    lines.forEach((line, i) => {
      const at = before + i;
      if (line.href && at >= 0) out[`${artSectionKey(id, "body")}.${at + 1}`] = line.href;
    });
  }
  return out;
}

/**
 * The slots an Art row holds whole, so their Site Copy rows have nothing
 * left to say: every slot it fills with words, but a button or a film only
 * once the row gives its address too. A button whose words are in the row
 * and its address in the Site Copy row still needs that row.
 */
export function artHeld(words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}, copy: SiteCopy = {}): string[] {
  const addresses = artLinks(words, bodies);
  return Object.keys(artCopy(words, bodies, copy)).filter((key) => !ADDRESSED.has(key) || Object.hasOwn(addresses, key));
}

/** Site Copy with the Art rows laid over it: what every page reads. */
export function withArtRows(copy: SiteCopy, words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}): SiteCopy {
  return { ...copy, ...artCopy(words, bodies, copy) };
}

/** The Site Copy rows' Links with the Art rows' laid over them: where every
 *  page sends her buttons, which film plays, and where a linked paragraph goes. */
export function withArtLinks(links: Record<string, string>, words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}): Record<string, string> {
  return { ...links, ...artLinks(words, bodies) };
}
