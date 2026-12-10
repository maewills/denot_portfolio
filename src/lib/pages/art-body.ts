/**
 * An Art row's page body, read as its chapter's words, and in a chapter
 * with tracks (Birdie Jung's: src/lib/site/art.ts), as its tracks.
 *
 * Under an Art row (Kind = Art) the page itself carries on from the row's
 * Description: each paragraph, list item, quote or callout is one paragraph
 * of the chapter, in the page's order. A blank line typed inside one block
 * (Shift+Enter twice) parts it into two paragraphs, as it reads in Notion.
 *
 * A heading is hers, to find her way round the page: it is not shown, and
 * neither is anything that is not words (a picture, a divider, an embed).
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts), as
 * every Notion word on the site is; a link keeps its words and loses its
 * address. The site lays the paragraphs over the chapter's Site Copy slots
 * (./art-words.ts).
 *
 * In a chapter with tracks, a line that is nothing but a link to a track on
 * Bandcamp (pasted as a link or as a mention), or a bookmark or embed of
 * one, is a track: it hangs in a frame of its own, in the page's order, its
 * link's words (a bookmark's caption) its caption. It is not a paragraph.
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { payloadOf, richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";
import type { RichRun } from "@/lib/notion/types";
import { bandcampTrackFor } from "@/lib/media/bandcamp";
import { headingLevel, LINES, type BodyBlock } from "./body-blocks";

/** A track an Art row's page hangs: its address on Bandcamp, and the words its link was given ("" for none). */
export type ArtBodyTrack = { url: string; words: string };

/** An Art row's page as its chapter shows it: its paragraphs, and its tracks (none, but in a chapter with tracks). */
export type ArtBody = { paragraphs: string[]; tracks: ArtBodyTrack[] };

/** Words as paragraphs: parted at a blank line, spaces collapsed, no em dashes. */
export function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*\n/)
    .map((paragraph) => calmDashes(paragraph.replace(/\s+/g, " ").trim()))
    .filter(Boolean);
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
 * as its chapter's paragraphs and, with `tracks` (a chapter with tracks),
 * its tracks. A toggle heading's own children are read, the heading's
 * words are not.
 */
export function readArtBody(blocks: readonly ReadBlock[], { tracks = false }: { tracks?: boolean } = {}): ArtBody {
  const out: ArtBody = { paragraphs: [], tracks: [] };
  const take = (block: BodyBlock) => {
    if (headingLevel(block)) {
      for (const child of block.children ?? []) take(child);
      return;
    }
    const track = tracks ? trackOf(block) : undefined;
    if (track) out.tracks.push(track);
    else if (LINES.has(block.type)) out.paragraphs.push(...paragraphsOf(plainText(richTextOf(block))));
  };
  for (const block of blocks) take(block);
  return out;
}

/** Whether a body says anything the site shows: a paragraph, or a track. */
export const artSaysAnything = (body: ArtBody) => body.paragraphs.length > 0 || body.tracks.length > 0;
