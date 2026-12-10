/**
 * The Art page as Site Copy slots (`art.*`): its drawings, and each
 * chapter's title, words, pictures and film. The data file is
 * src/lib/site/art.ts.
 */
import { ART_PICTURE_ALT, DRAWINGS, DRAWINGS_CREDIT, SECTIONS, type ArtSection, type Picture } from "@/lib/site/art";
import { slotPath } from "./reader";
import { each, fields, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const PICTURE_FIELDS = fields(["alt", "caption"]);

/* Each entry's slot keys, spelled once (./entry-words.ts). */
export const drawingKey = (n: number, field: FieldOf<typeof PICTURE_FIELDS>) => slotPath("art", "drawing", n, field);
export const artSectionKey = (id: string, field: "title" | "body" | "video") => slotPath("art", "section", id, field);
export const artPictureKey = (id: string, n: number, field: FieldOf<typeof PICTURE_FIELDS>) => slotPath("art", "section", id, "picture", n, field);

/** The Art page (src/lib/site/art.ts), the code's words, into `out`. */
export function writeArtDefaults(out: PageWordsOut): void {
  out["art.credit"] = DRAWINGS_CREDIT;
  out["art.picture.alt"] = ART_PICTURE_ALT;
  DRAWINGS.forEach((drawing, i) => writeWords(out, PICTURE_FIELDS, (field) => drawingKey(i + 1, field), drawing));
  for (const section of SECTIONS) {
    out[artSectionKey(section.id, "title")] = section.title;
    writeList(out, artSectionKey(section.id, "body"), section.body);
    section.pictures.forEach((picture, i) => writeWords(out, PICTURE_FIELDS, (field) => artPictureKey(section.id, i + 1, field), picture));
    // a film in the chapter's frame: its caption (the row's Link can change the film)
    if (section.video) out[artSectionKey(section.id, "video")] = section.video.caption;
  }
}

/** The Art page's drawings and sections, with their words from `t`. */
export function drawingsWithWords(t: Read): Picture[] {
  return DRAWINGS.map((drawing, i) => ({ ...drawing, ...readWords(PICTURE_FIELDS, (field) => t(drawingKey(i + 1, field))) }));
}

/** The chapters with their words from `t`, then those in Notion alone
 *  (`extra`: src/lib/pages/new-rows.ts), whose words are their rows' own. */
export function artSectionsWithWords(t: Read, extra: readonly ArtSection[] = []): ArtSection[] {
  return [...codeSections(t), ...extra];
}

function codeSections(t: Read): ArtSection[] {
  return SECTIONS.map((section) => ({
    ...section,
    title: t(artSectionKey(section.id, "title")),
    body: each(t, artSectionKey(section.id, "body"), section.body),
    pictures: section.pictures.map((picture, i) => ({ ...picture, ...readWords(PICTURE_FIELDS, (field) => t(artPictureKey(section.id, i + 1, field))) })),
    ...(section.video ? { video: { ...section.video, caption: t(artSectionKey(section.id, "video")) } } : {}),
  }));
}
