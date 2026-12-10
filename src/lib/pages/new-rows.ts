/**
 * A piece of work, or a chapter of the Art page, that is in Notion alone.
 *
 * The code lists the work and the chapters it was written with
 * (src/lib/site/projects.ts, portfolio.ts, art.ts), and a row in Notion
 * whose Slug names one of them fills its Site Copy slots
 * (./work-words.ts, ./art-words.ts). A ticked row with any other Slug is
 * new: it has no slots and no code, so the site shows it from the row
 * itself, as the row says it.
 *
 * A new Work row is a piece of work on the Work page, with a case study at
 * /work/<slug>:
 *
 *   Title, Work Type, Description   its name, its kind and its line
 *   Role, Client                    the facts on its card
 *   Theme                           the chapter it is filed under (the first, with none)
 *   Link, and Text's `Link:` line   its "Visit" link and that link's words
 *   Desktop Image, Mobile Image     its pictures; Text's `Alt:` lines describe them
 *   Text's `Credit:` line           whose pictures they are
 *   the page: its opening, then     the summary, "What I did" and "What came of it"
 *   "What I did" and "Outcomes"     (src/lib/pages/work-body.ts)
 *
 * A new Art row is a chapter of the Art page, after the code's, in the
 * rows' Order:
 *
 *   Title         the chapter's title
 *   Description   its opening paragraph, and its page carries on (./art-body.ts)
 *   Desktop Image, Mobile Image, Text   its pictures and their words
 *   Link          a button under its words, in a new tab (https only)
 *   Text's `Link:` line   that button's words
 *
 * The Slug is the row's address: lower-case letters, digits and hyphens. A
 * row with none takes one from its Title (src/lib/notion/rows.ts). A row
 * with no Title, or a Slug the site cannot use as an address, shows nowhere.
 * Unticked, or Hidden, a new row is a draft and shows nowhere either.
 */
import type { SiteCopy } from "@/lib/copy/slots";
import type { ArtWords, WorkWords } from "@/lib/notion/rows";
import { DRAWINGS_CHAPTER, placeOf, SECTIONS, type ArtSection } from "@/lib/site/art";
import { THEMES, type WorkEntry } from "@/lib/site/portfolio";
import { hostOf, webAddress } from "@/lib/site/web-address";
import { parseUrl } from "@/lib/site-url";
import type { ArtBody } from "./art-body";
import { chapterParagraphs } from "./art-words";
import type { WorkBody } from "./work-body";
import { isWorkId, themeNamed } from "./work-words";

/** Whether a Slug can be an address and an id: lower-case words, hyphens between. */
export const isRowSlug = (slug: string): boolean => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80;

/** Whether a Work row's Slug names new work: none the code has. */
export const isNewWork = (slug: string): boolean => isRowSlug(slug) && !isWorkId(slug);

/** Whether an Art row's Slug names a new chapter: neither the drawings' nor one the code has. */
export const isNewChapter = (slug: string): boolean => isRowSlug(slug) && slug !== DRAWINGS_CHAPTER && !SECTIONS.some((section) => section.id === slug);

/** The drawing a new piece of work shows on its plate until it has a picture. */
export const NEW_WORK_IMAGE = "/drawings/pumpkin-1.png";

/**
 * The new pieces of work (see above), in the rows' order: each Work row
 * with a Title whose Slug the code does not have, with its page's story
 * (`bodies`). `copy` is Site Copy as it is, for a chapter renamed in Notion.
 */
export function newEntries(words: Record<string, WorkWords>, bodies: Record<string, WorkBody> = {}, copy: SiteCopy = {}): WorkEntry[] {
  return Object.entries(words).flatMap(([slug, row]): WorkEntry[] => {
    if (!isNewWork(slug) || !row.name) return [];
    const body = bodies[slug];
    const href = webAddress(row.link);
    const alts = { ...(row.desktopAlt ? { desktop: row.desktopAlt } : {}), ...(row.phoneAlt ? { phone: row.phoneAlt } : {}) };
    return [
      {
        fromNotion: true,
        slug,
        theme: (row.theme && themeNamed(row.theme, copy)) || THEMES[0].id,
        image: NEW_WORK_IMAGE,
        name: row.name,
        tagline: row.description ?? "",
        kind: row.workType ?? "",
        role: row.role ?? "",
        ...(row.client ? { client: row.client } : {}),
        ...(row.credit ? { credit: row.credit } : {}),
        ...(href ? { site: { url: href, label: row.siteLabel ?? hostOf(href) } } : {}),
        ...(Object.keys(alts).length ? { alts } : {}),
        summary: body?.intro.join("\n\n") ?? "",
        did: body?.parts.did ?? [],
        outcomes: body?.parts.outcomes ?? [],
      },
    ];
  });
}

/** An https address, or none. */
function httpsAddress(raw: string | undefined): string | undefined {
  const url = parseUrl((raw ?? "").trim());
  return url?.protocol === "https:" && webAddress(raw) ? url.toString() : undefined;
}

/**
 * The new chapters of the Art page (see above): each Art row with a Title
 * whose Slug the code does not have, in the rows' Order (a row with none
 * after those with one, as the rows came), with its page's paragraphs
 * (`bodies`).
 */
export function newChapters(words: Record<string, ArtWords>, bodies: Record<string, ArtBody> = {}, order: Record<string, number> = {}): ArtSection[] {
  const chapters = Object.entries(words).flatMap(([id, row]): ArtSection[] => {
    if (!isNewChapter(id) || !row.title) return [];
    const url = httpsAddress(row.link);
    const place = url ? placeOf(url) : undefined;
    return [
      {
        fromNotion: true,
        id,
        title: row.title,
        plate: "easel",
        body: chapterParagraphs(row, (bodies[id]?.lines ?? []).map((line) => line.text)),
        pictures: [],
        ...(url ? { visit: { url, ...(place ? { place } : {}), ...(row.linkLabel ? { label: row.linkLabel } : {}) } } : {}),
      },
    ];
  });
  const at = (chapter: ArtSection) => order[chapter.id] ?? Number.POSITIVE_INFINITY;
  // a stable sort: rows with the same Order, or none, stay as they came
  return chapters.sort((a, b) => at(a) - at(b));
}
