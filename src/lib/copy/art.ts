/**
 * The Art page as Site Copy slots (`art.*`): its drawings, and each
 * chapter's title, words, pictures, film and tracks. The data file is
 * src/lib/site/art.ts.
 */
import { ART_PICTURE_ALT, DRAWINGS, DRAWINGS_CREDIT, SECTIONS, type ArtSection, type Picture } from "@/lib/site/art";
import { given, slotPath } from "./reader";
import { each, fields, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const PICTURE_FIELDS = fields(["alt", "caption"]);

/* Each entry's slot keys, spelled once (./entry-words.ts). */
export const drawingKey = (n: number, field: FieldOf<typeof PICTURE_FIELDS>) => slotPath("art", "drawing", n, field);
export const artSectionKey = (id: string, field: "title" | "body" | "video" | "track") => slotPath("art", "section", id, field);
/** A chapter's track `n`: its caption, and in its Link the track's address. */
export const artTrackKey = (id: string, n: number) => slotPath("art", "section", id, "track", n);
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
    // its tracks, each in a frame: their captions (each row's Link can change its track)
    section.tracks?.forEach((track, i) => (out[artTrackKey(section.id, i + 1)] = track.caption));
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
    ...(section.tracks ? { tracks: tracksWithWords(t, section.id, section.tracks) } : {}),
  }));
}

/**
 * A chapter's tracks with their captions from `t`: the code's, then on as
 * long as `t` was given the next one's (an Art row's page can hang more
 * tracks than the code has: src/lib/pages/art-words.ts). One past the code's
 * last has no address of its own: its slot's Link gives it
 * (src/lib/site/art.ts, chapterTracks). A caption left blank stays blank
 * here, as its Link may still name a track.
 */
function tracksWithWords(t: Read, id: string, tracks: readonly { url: string; caption: string }[]) {
  const out: { url: string; caption: string }[] = [];
  for (let n = 1; n <= tracks.length || given(t, artTrackKey(id, n)); n++) out.push({ url: tracks[n - 1]?.url ?? "", caption: t(artTrackKey(id, n)) ?? "" });
  return out;
}
