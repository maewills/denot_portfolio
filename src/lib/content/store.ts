/**
 * Package `content`, step 4 of the words' path (docs/architecture.md): the one cached read of Notion.
 *
 * Everything the site reads from Notion (the notes, their authors, every
 * Site Copy slot's words, the share pictures, the support links, the Work
 * and Art rows' order, pictures and words, the Work and Art rows' bodies and the Page
 * rows' bodies) in one query and a read of each Work, Art and Page row's body, cached so
 * Notion is asked at most once a minute per deployment whatever the traffic,
 * with a last-good answer behind it.
 *
 * Every page, feed and route asks this module rather than Notion.
 */
import { cache } from "react";
import { unstable_cache } from "next/cache";

import type { Filing } from "@/lib/copy/portfolio";
import { isHideable, type SiteCopy } from "@/lib/copy/slots";
import { fetchBlockTree, type ReadBlock } from "@/lib/notion/blocks";
import { listChildren, queryRows, retrieveDataSource } from "@/lib/notion/client";
import { notionConfigured, notionErrorText, notionSetupProblem, undashedId } from "@/lib/notion/config";
import { rethrowNextSignal } from "@/lib/notion/next-signal";
import { isPageSlug, pageSaysAnything, readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { contentQuery, readContent, schemaOf, type ArtPicture, type FieldNote, type Person, type RowPage, type WorkPictures } from "@/lib/notion/rows";
import type { MediaRef } from "@/lib/notion/types";
import { readWorkBody, workSaysAnything, type WorkBody } from "@/lib/pages/work-body";
import { artSaysAnything, readArtPage, type ArtBody } from "@/lib/pages/art-body";
import { artLinks, artTrackSlots, hasArtTracks, withArtRows } from "@/lib/pages/art-words";
import { isNewChapter, isNewWork, newChapters, newEntries } from "@/lib/pages/new-rows";
import { SECTIONS, type ArtSection } from "@/lib/site/art";
import type { WorkEntry } from "@/lib/site/portfolio";
import { withPageBodies } from "@/lib/pages/page-words";
import { filedUnder, isWorkId, withWorkRows } from "@/lib/pages/work-words";
import { logFor } from "@/lib/log/log";

const log = logFor("notion");

/** The cache tag the rows carry (notes, people, copy); the webhook routes clear it. */
export const SITE_TAG = "notion";

/** The tag every note's body carries, to clear them all at once. */
export const BODIES_TAG = "field-notes-bodies";

/** The tag one note's body carries, so a webhook about it clears it alone. */
export const noteTag = (id: string): string => `field-note:${undashedId(id)}`;

export type SiteContent = {
  /** every ticked note, scheduled ones included: `liveNotes` picks what shows */
  notes: FieldNote[];
  /** the authors notes can name */
  people: Person[];
  /** Site Copy as Notion has it: ticked rows' words by slot (src/lib/copy/slots.ts),
   *  "" for a line that can go whose rows are unticked (src/lib/notion/rows.ts),
   *  with the Work rows' words laid over their work's slots (src/lib/pages/work-words.ts),
   *  the Page rows' bodies over their page's, line by line, the newest edit
   *  winning (src/lib/pages/page-words.ts), and the Art rows' words over their
   *  chapter's, last, so they win (src/lib/pages/art-words.ts) */
  copy: SiteCopy;
  /** Site Copy rows' pictures by slot: the share pictures */
  pictures: Record<string, MediaRef>;
  /** Site Copy rows' Link by slot: the tipping pages' addresses (src/lib/site/sponsor.ts),
   *  with the Art rows' Links and the tracks an Art row's page links to laid
   *  over their chapter's (src/lib/pages/art-words.ts) */
  links: Record<string, string>;
  /** Work rows' Order by the work's id: the book's order (src/lib/site/book.ts) */
  workOrder: Record<string, number>;
  /** Work rows' Desktop Image and Mobile Image by the work's id: the pictures
   *  in its computer and phone frames (src/lib/content/work-pictures.ts) */
  workPictures: Record<string, WorkPictures>;
  /** The chapter of the Work page each Work row's Theme files its work under,
   *  by the work's id (src/lib/pages/work-words.ts, filedUnder): worked out
   *  here once, against `copy`, for every page and route that files work.
   *  The rows' other words are already in `copy`. */
  filed: Filing;
  /** Art rows' pictures by the chapter's id (src/lib/content/art-pictures.ts) */
  artPictures: Record<string, ArtPicture[]>;
  /** The Art page's chapters an unticked Art row takes off it, by id (src/lib/site/art.ts) */
  artOff: string[];
  /** Work that is in Notion alone: a ticked Work row whose Slug the code
   *  does not have, on the Work page with a case study of its own
   *  (src/lib/pages/new-rows.ts) */
  newWork?: WorkEntry[];
  /** Chapters of the Art page that are in Notion alone, after the code's */
  newArt?: ArtSection[];
  /** Notion could not be read and this instance has no earlier answer: what
   *  is here is the code's alone, so a note that seems missing may only be
   *  unread (./missing.ts) */
  unread?: true;
};

/** No Notion: no notes, and every slot shows the words in the code. */
export const EMPTY: SiteContent = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };

/** Notion is there but gave no answer, and none was kept. */
const UNREAD: SiteContent = { ...EMPTY, unread: true };

/**
 * What this server instance remembers between requests: the last answer
 * Notion gave it, and whether it has said Notion is not connected. In one
 * object, so the tests can start each from a fresh instance (`resetForTests`).
 */
const instance: { lastGood: SiteContent | null; warnedUnconfigured: boolean } = { lastGood: null, warnedUnconfigured: false };

/** Tests only: forgets the last good answer and the warning, as a fresh server instance would. */
export function resetForTests(): void {
  instance.lastGood = null;
  instance.warnedUnconfigured = false;
}

/**
 * A Work row's body, read as its work's story, cached by the row's last edit
 * as a note's body is (`getNoteBody`): an unedited row is fetched once.
 */
function getWorkBody(page: RowPage): Promise<WorkBody> {
  return unstable_cache(async () => readWorkBody(await fetchBlockTree(page.id, listChildren)), ["work-body-v1", page.id, page.lastEdited], {
    revalidate: 600,
    tags: [SITE_TAG],
  })();
}

/** Each row's bodies by key, and the keys of those that could not be read. */
type Bodies<B> = { read: Record<string, B>; unread: string[] };

/**
 * Each row's body by its key, read side by side. One body that cannot be
 * read is said in the log and named in `unread`; the rows, and every other
 * body, are kept (`fetchSiteContent` decides what to show instead).
 */
async function bodiesOf<P, B>(rows: [string, P][], read: (row: P) => Promise<B>, says: (body: B) => boolean): Promise<Bodies<B>> {
  const settled = await Promise.allSettled(rows.map(([, row]) => read(row)));
  const out: Bodies<B> = { read: {}, unread: [] };
  settled.forEach((result, i) => {
    const key = rows[i][0];
    if (result.status === "rejected") {
      rethrowNextSignal(result.reason);
      log.error(`The page body of "${key}" could not be read: ${notionErrorText(result.reason, "page")}`);
      out.unread.push(key);
    } else if (says(result.value)) out.read[key] = result.value;
  });
  return out;
}

/** Every Work row's body that says something, by the work's id: the code's
 *  work, and work that is in Notion alone (src/lib/pages/new-rows.ts); a row
 *  whose Slug is no address is never read, so costs Notion nothing. */
const workBodies = (pages: Record<string, RowPage>) =>
  bodiesOf(
    Object.entries(pages).filter(([id]) => isWorkId(id) || isNewWork(id)),
    getWorkBody,
    workSaysAnything,
  );

/** An Art row's body, read as its chapter's paragraphs (each with its
 *  address when it is one link) and, in a chapter with tracks, its tracks,
 *  cached as a Work row's is. */
function getArtBody([id, page]: [string, RowPage]): Promise<ArtBody> {
  const tracks = hasArtTracks(id);
  return unstable_cache(async () => readArtPage(await fetchBlockTree(page.id, listChildren), { tracks }), ["art-body-v3", page.id, page.lastEdited, tracks ? "tracks" : ""], {
    revalidate: 600,
    tags: [SITE_TAG],
  })();
}

/** Every Art row's body that says something, by the chapter's id: the
 *  code's chapters, and a chapter that is in Notion alone; Image-making's
 *  row, or one whose Slug is no address, is never read. */
const artBodies = (pages: Record<string, RowPage>) =>
  bodiesOf(
    Object.entries(pages)
      .filter(([id]) => SECTIONS.some((section) => section.id === id) || isNewChapter(id))
      .map(([id, page]) => [id, [id, page]] as [string, [string, RowPage]]),
    getArtBody,
    artSaysAnything,
  );

const mapValues = <A, B>(record: Record<string, A>, map: (value: A) => B): Record<string, B> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, map(value)]));

/**
 * A Page row's body, as written, with each line's last edit, cached by the
 * row's last edit as a Work row's is: it is read as the page's slots against
 * Site Copy as it is now, each time the rows are (src/lib/pages/page-words.ts).
 */
function getPageBody(page: RowPage): Promise<PageBody> {
  return unstable_cache(async () => readPageBody(await fetchBlockTree(page.id, listChildren)), ["page-body-v3", page.id, page.lastEdited], {
    revalidate: 600,
    tags: [SITE_TAG],
  })();
}

/** Every Page row's body that says something, by the page's Slug; a row for
 *  a page the site does not have is never read. */
const pageBodies = (rows: Record<string, RowPage>) =>
  bodiesOf(
    Object.entries(rows).filter(([slug]) => isPageSlug(slug)),
    getPageBody,
    pageSaysAnything,
  );

/**
 * The rows were read but a row's body was not (a throttle, a timeout).
 * Thrown rather than returned, so the half answer is never cached; it rides
 * along in `content`, for when there is no earlier whole one to show.
 */
class BodiesUnread extends Error {
  constructor(readonly content: SiteContent) {
    super("a page body could not be read");
  }
}

async function fetchSiteContent(): Promise<SiteContent> {
  const source = await retrieveDataSource();
  const schema = schemaOf(source.properties);
  const { workPages, pageRows, workWords, copyEdited, artWords, artPages, artOrder, ...content } = readContent(await queryRows(contentQuery(schema)), {
    hasKind: schema.hasKind,
    description: source.description,
    hideable: isHideable,
  });
  const [works, pages, arts] = await Promise.all([workBodies(workPages), pageBodies(pageRows), artBodies(artPages)]);
  // a Work row's words, and its body, fill its work's slots, over their Site Copy rows';
  // a Page row's body fills its page's, line by line, unless the line's Site
  // Copy row was edited since: the newest edit wins; an Art row's words fill
  // its chapter's over them all, the Art page's own row included
  const artLines = mapValues(arts.read, (body) => body.lines);
  const artParagraphs = mapValues(artLines, (lines) => lines.map((line) => line.text));
  const worded = withArtRows(withPageBodies(withWorkRows(content.copy, workWords, works.read), pages.read, copyEdited), artWords, artParagraphs);
  // and the tracks its page links to, in a chapter with tracks: each one's caption and its address
  const tracks = artTrackSlots(
    mapValues(arts.read, (body) => body.tracks),
    { copy: worded, links: content.links },
  );
  const copy = { ...worded, ...tracks.copy };
  // an Art row's Link, and a paragraph of its page that is one link, over the slots' Site Copy rows' Links
  const links = { ...content.links, ...artLinks(artWords, artLines), ...tracks.links };
  // its Theme names a chapter as the page now words it, a Page row's renaming included
  const read: SiteContent = {
    ...content,
    copy,
    links,
    filed: filedUnder(workWords, copy),
    // a row whose Slug the code does not have: new work, or a new chapter, shown as the row says it
    newWork: newEntries(workWords, works.read, copy),
    newArt: newChapters(artWords, artLines, artOrder),
  };
  if (works.unread.length || pages.unread.length || arts.unread.length) throw new BodiesUnread(read);
  return read;
}

/**
 * The rows, fetched at most once a minute for the whole deployment. Errors
 * escape the cached function on purpose, so a throttle is never stored as
 * "there are no notes", nor a body that could not be read as one that says
 * nothing: the previous answer is served instead and the next request tries
 * again.
 */
const getSiteContentCached = unstable_cache(fetchSiteContent, ["site-content-v13"], {
  revalidate: 60,
  tags: [SITE_TAG],
});

/**
 * The site's content, with a fallback behind it: Notion → this instance's last
 * good answer → none (every slot then shows the code's words, and the
 * content is marked `unread`). A page of the site's own still draws then; a
 * page for one of Notion's notes cannot tell a missing note from an unread
 * one, and fails as `getNoteBody` does (./missing.ts). Shared by everything
 * that renders in one request.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!notionConfigured()) {
    if (process.env.NODE_ENV === "production" && !instance.warnedUnconfigured) {
      instance.warnedUnconfigured = true;
      log.warn(`${notionSetupProblem()} Until then the site shows its own words and Field Notes is empty (docs/field-notes.md).`);
    }
    return EMPTY;
  }
  try {
    const live = await getSiteContentCached();
    instance.lastGood = live;
    return live;
  } catch (error) {
    rethrowNextSignal(error);
    if (error instanceof BodiesUnread) {
      // each body that failed is already in the log; an earlier whole answer,
      // her bodies in it, is better than this one with a body missing, and
      // this one is better than none
      instance.lastGood ??= error.content;
      return instance.lastGood;
    }
    log.error(`Notion could not be read: ${notionErrorText(error, "database")} Showing the last good content until then.`);
    return instance.lastGood ?? UNREAD;
  }
});


/**
 * A note's body, cached by its last edit. The key carries the row's
 * `last_edited_time`, which Notion moves whenever anything on the page
 * changes, so an unedited note is fetched once and an edited one the next
 * time it is asked for. Notion keeps that time to the minute, so a second
 * edit inside the same minute would share the key; the ten-minute expiry,
 * and the webhook's clearing of the note's own tag, catch it.
 *
 * A failure throws on purpose: inside an incremental render that keeps the
 * last good page being served.
 */
export function getNoteBody(note: Pick<FieldNote, "id" | "lastEdited">): Promise<ReadBlock[]> {
  if (!notionConfigured()) return Promise.resolve([]);
  return unstable_cache(() => fetchBlockTree(note.id, listChildren), ["field-note-body-v3", note.id, note.lastEdited], {
    revalidate: 600,
    tags: [BODIES_TAG, noteTag(note.id)],
  })();
}
