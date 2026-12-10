/**
 * An Art row's page body, read as its chapter's words and its film.
 *
 * Under an Art row (Kind = Art) the page itself carries on from the row's
 * Description: each paragraph, list item, quote or callout is one paragraph
 * of the chapter, in the page's order. A blank line typed inside one block
 * (Shift+Enter twice) parts it into two paragraphs, as it reads in Notion.
 *
 * A film on the page is the film in the chapter's frame, its caption the
 * words under it: a YouTube or Vimeo address pasted as a video, an embed or
 * a bookmark, or left as a line of its own. The first one counts; a chapter
 * whose frame holds no film (src/lib/site/art.ts, `video`) passes over it.
 *
 * A heading is hers, to find her way round the page: it is not shown, and
 * neither is anything else that is not words (a picture, a divider).
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts), as
 * every Notion word on the site is; a link keeps its words and loses its
 * address. The site lays the paragraphs and the film over the chapter's Site
 * Copy slots (./art-words.ts).
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { payloadOf, richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";
import { videoFor } from "@/lib/media/embeds";
import { headingLevel, LINES, plainOf, type BodyBlock } from "./body-blocks";

/** A film on an Art row's page: its address, and its caption when it has one. */
export type ArtFilm = { url: string; caption?: string };

/** An Art row's page as its chapter has it: its paragraphs, and its film. */
export type ArtBody = { paragraphs: string[]; film?: ArtFilm };

/** Words as paragraphs: parted at a blank line, spaces collapsed, no em dashes. */
export function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*\n/)
    .map((paragraph) => calmDashes(paragraph.replace(/\s+/g, " ").trim()))
    .filter(Boolean);
}

/** Blocks that hold an address: a bookmark, an embed, a link's preview. */
const LINKED = new Set(["bookmark", "embed", "link_preview"]);

/**
 * The film a block is, if it is one: a video block playing from YouTube or
 * Vimeo, a bookmark, embed or preview of a film, or a line that is nothing
 * but a film's address. A video uploaded to Notion is not one: the frame
 * plays from YouTube or Vimeo only.
 */
export function filmOf(block: BodyBlock): ArtFilm | undefined {
  const film = (url: string | null | undefined, caption?: string): ArtFilm | undefined =>
    url && videoFor(url.trim()) ? { url: url.trim(), ...(caption ? { caption } : {}) } : undefined;
  const video = payloadOf(block, "video");
  if (video) return video.source === "external" ? film(video.external, plainOf(video.caption ?? [])) : undefined;
  if (LINKED.has(block.type)) {
    const linked = payloadOf(block);
    return film(linked.url, plainOf(linked.caption ?? []));
  }
  if (!LINES.has(block.type)) return undefined;
  const words = plainText(richTextOf(block)).trim();
  return /^\S+$/.test(words) ? film(words) : undefined;
}

/**
 * An Art row's body (its blocks, as src/lib/notion/blocks.ts fetches them)
 * as its chapter's paragraphs and film. A toggle heading's own children are
 * read, the heading's words are not.
 */
export function readArtBody(blocks: readonly ReadBlock[]): ArtBody {
  const paragraphs: string[] = [];
  let film: ArtFilm | undefined;
  const take = (block: BodyBlock) => {
    if (headingLevel(block)) {
      for (const child of block.children ?? []) take(child);
      return;
    }
    const found = filmOf(block);
    if (found) {
      film ??= found;
      return;
    }
    if (LINES.has(block.type)) paragraphs.push(...paragraphsOf(plainText(richTextOf(block))));
  };
  for (const block of blocks) take(block);
  return { paragraphs, ...(film ? { film } : {}) };
}

/** Whether a body says anything the site shows. */
export const artSaysAnything = (body: ArtBody) => body.paragraphs.length > 0 || body.film !== undefined;
