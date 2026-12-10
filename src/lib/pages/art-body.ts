/**
 * An Art row's page body, read as its chapter's words and its film, and in
 * a chapter with tracks (Birdie Jung's: src/lib/site/art.ts), as its tracks.
 *
 * Under an Art row (Kind = Art) the page itself carries on from the row's
 * Description: each paragraph, list item, quote or callout is one paragraph
 * of the chapter, in the page's order. A blank line typed inside one block
 * (Shift+Enter twice) parts it into two paragraphs, as it reads in Notion.
 *
 * A YouTube or Vimeo film pasted onto the page as a video (Notion's Embed)
 * or a bookmark is the film in the chapter's frame, its caption the words
 * under it. The first one counts; a chapter whose frame holds no film
 * (src/lib/site/art.ts, `video`) passes over it. A film's address typed as a
 * line is words, as any link is.
 *
 * A heading is hers, to find her way round the page: it is not shown, and
 * neither is anything else that is not words (a picture, a divider).
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts), as
 * every Notion word on the site is. A paragraph that is one link from end
 * to end keeps its address (`href`) and is a link on the page; a link
 * inside a longer line keeps its words and loses its address. The site lays
 * the paragraphs and the film over the chapter's Site Copy slots
 * (./art-words.ts). A link pasted as a mention says the linked page's
 * title, as Notion shows it, not the bare address the API gives as its text.
 *
 * In a chapter with tracks, a line that is nothing but a link to a track on
 * Bandcamp (pasted as a link or as a mention), or a bookmark or embed of
 * one, is a track: it hangs in a frame of its own, in the page's order, its
 * link's words (a bookmark's caption) its caption. It is not a paragraph.
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { safeHref } from "@/lib/notion/href";
import { payloadOf, richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";
import type { RichRun } from "@/lib/notion/types";
import { bandcampTrackFor } from "@/lib/media/bandcamp";
import { videoFor } from "@/lib/media/embeds";
import { headingLevel, LINES, plainOf, type BodyBlock } from "./body-blocks";

/** Words as paragraphs: parted at a blank line, spaces collapsed, no em dashes. */
export function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*\n/)
    .map((paragraph) => calmDashes(paragraph.replace(/\s+/g, " ").trim()))
    .filter(Boolean);
}

/** One paragraph of a chapter: its words, and where they go when the whole
 *  paragraph is one link. */
export type ArtLine = { text: string; href?: string };

/** A track an Art row's page hangs: its address on Bandcamp, and the words its link was given ("" for none). */
export type ArtBodyTrack = { url: string; words: string };

/** A film on an Art row's page: its address, and its caption when it has one. */
export type ArtFilm = { url: string; caption?: string };

/** An Art row's page as its chapter shows it: its paragraphs, its tracks
 *  (none, but in a chapter with tracks) and its film (`readArtFilm`). */
export type ArtBody = { lines: ArtLine[]; tracks: ArtBodyTrack[]; film?: ArtFilm };

/** Where a block's words go when every one of them is the same link to the
 *  web (https only): a line with any words outside the link has none. */
function wholeLink(runs: readonly RichRun[]): string | undefined {
  const said = runs.filter((run) => wordsOfRun(run).trim());
  const first = said[0]?.href ?? said[0]?.text?.link?.url;
  if (!first || !said.every((run) => (run.href ?? run.text?.link?.url) === first)) return undefined;
  const href = safeHref(first);
  return href && /^https:\/\//i.test(href) ? href : undefined;
}

/** Where a run of words links to: its link, or the page a mention of a link names. */
function linkOf(run: RichRun): string | undefined {
  if (run.type === "mention") {
    const mention = run.mention ?? {};
    const said = mention[mention.type ?? ""] as { href?: string; url?: string } | undefined;
    return said?.href ?? said?.url ?? run.href ?? undefined;
  }
  return run.href ?? run.text?.link?.url ?? undefined;
}

/** A run's words: a mention of a link says the title of the page it names, else its own words. */
function wordsOfRun(run: RichRun): string {
  const mention = run.mention ?? {};
  const title = (mention[mention.type ?? ""] as { title?: string } | undefined)?.title;
  return run.type === "mention" && title ? title : (run.plain_text ?? run.text?.content ?? "");
}

/** The words a track's link was given, "" when they are only its address again. */
function captionOf(words: string): string {
  const caption = calmDashes(words.replace(/\s+/g, " ").trim());
  return /^https?:\/\//i.test(caption) ? "" : caption;
}

/**
 * The track a block is, when it is one: a line whose every word links to
 * one track on Bandcamp, or a bookmark, embed or link preview of one.
 */
export function trackOf(block: BodyBlock): ArtBodyTrack | undefined {
  if (block.type === "bookmark" || block.type === "embed" || block.type === "link_preview") {
    const link = payloadOf(block) as { url?: string; caption?: RichRun[] };
    const track = bandcampTrackFor(link.url);
    return track ? { url: track.url, words: captionOf(plainText(link.caption)) } : undefined;
  }
  if (!LINES.has(block.type)) return undefined;
  const runs = richTextOf(block).filter((run) => wordsOfRun(run).trim() || linkOf(run));
  const tracks = new Set(runs.map((run) => bandcampTrackFor(linkOf(run))?.url));
  const [url] = tracks;
  if (!runs.length || tracks.size !== 1 || !url) return undefined;
  return { url, words: captionOf(runs.map(wordsOfRun).join("")) };
}

/**
 * An Art row's body (its blocks, as src/lib/notion/blocks.ts fetches them)
 * as its chapter's paragraphs, each with its address when it is one link,
 * and, with `tracks` (a chapter with tracks), its tracks, and its film. A
 * toggle heading's own children are read, the heading's words are not. A
 * block parted into paragraphs by a blank line is words alone.
 */
export function readArtPage(blocks: readonly ReadBlock[], { tracks = false }: { tracks?: boolean } = {}): ArtBody {
  const out: ArtBody = { lines: [], tracks: [] };
  const take = (block: BodyBlock) => {
    if (headingLevel(block)) {
      for (const child of block.children ?? []) take(child);
      return;
    }
    const track = tracks ? trackOf(block) : undefined;
    if (track) {
      out.tracks.push(track);
      return;
    }
    if (!LINES.has(block.type)) return;
    const runs = richTextOf(block);
    const paragraphs = paragraphsOf(runs.map(wordsOfRun).join(""));
    const href = paragraphs.length === 1 ? wholeLink(runs) : undefined;
    out.lines.push(...paragraphs.map((text) => ({ text, ...(href ? { href } : {}) })));
  };
  for (const block of blocks) take(block);
  const film = readArtFilm(blocks);
  return film ? { ...out, film } : out;
}

/** Blocks that hold an address: a bookmark, an embed, a link's preview. */
const LINKED = new Set(["bookmark", "embed", "link_preview"]);

/**
 * The film a block is, if it is one: a video block playing from YouTube or
 * Vimeo, or a bookmark, embed or preview of a film. A video uploaded to
 * Notion is not one: the frame plays from YouTube or Vimeo only.
 */
export function filmOf(block: BodyBlock): ArtFilm | undefined {
  const film = (url: string | null | undefined, caption: string): ArtFilm | undefined =>
    url && videoFor(url.trim()) ? { url: url.trim(), ...(caption ? { caption } : {}) } : undefined;
  const video = payloadOf(block, "video");
  if (video) return video.source === "external" ? film(video.external, plainOf(video.caption ?? [])) : undefined;
  if (!LINKED.has(block.type)) return undefined;
  const linked = payloadOf(block);
  return film(linked.url, plainOf(linked.caption ?? []));
}

/** The first film on an Art row's page, a toggle heading's included. */
export function readArtFilm(blocks: readonly BodyBlock[]): ArtFilm | undefined {
  for (const block of blocks) {
    const found = headingLevel(block) ? readArtFilm(block.children ?? []) : filmOf(block);
    if (found) return found;
  }
  return undefined;
}

/** An Art row's body as its chapter's paragraphs, each with its address when it is one link. */
export const readArtLines = (blocks: readonly ReadBlock[]): ArtLine[] => readArtPage(blocks).lines;

/** An Art row's body as its chapter's paragraphs, words alone. */
export const readArtBody = (blocks: readonly ReadBlock[]): string[] => readArtLines(blocks).map((line) => line.text);

/** Whether a body says anything the site shows: a paragraph, a track, or a film. */
export const artSaysAnything = (body: ArtBody) => body.lines.length > 0 || body.tracks.length > 0 || body.film !== undefined;
