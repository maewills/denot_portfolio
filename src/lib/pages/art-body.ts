/**
 * An Art row's page body, read as its chapter's words.
 *
 * Under an Art row (Kind = Art) the page itself carries on from the row's
 * Description: each paragraph, list item, quote or callout is one paragraph
 * of the chapter, in the page's order. A blank line typed inside one block
 * (Shift+Enter twice) parts it into two paragraphs, as it reads in Notion.
 *
 * A heading is hers, to find her way round the page: it is not shown, and
 * neither is anything that is not words (a picture, a divider, an embed).
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts), as
 * every Notion word on the site is. A paragraph that is one link from end
 * to end, as a track's name linked to the track, keeps its address (`href`)
 * and is a link on the page; a link inside a longer line keeps its words
 * and loses its address. A link pasted as a mention (Notion's "Mention"
 * choice, which shows the linked page's title) says that title, as Notion
 * shows it, not the bare address the API gives as its text. The site lays the paragraphs over the chapter's
 * Site Copy slots (./art-words.ts).
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { safeHref } from "@/lib/notion/href";
import { richTextOf } from "@/lib/notion/payloads";
import type { RichRun } from "@/lib/notion/types";
import { headingLevel, LINES, type BodyBlock } from "./body-blocks";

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

/** A run's words: a link pasted as a mention says the linked page's title,
 *  as Notion shows it; any other run its plain text. */
function wordsOfRun(run: RichRun): string {
  const mention = run.mention?.type === "link_mention" ? (run.mention.link_mention as { title?: unknown } | undefined) : undefined;
  const title = typeof mention?.title === "string" ? mention.title.trim() : "";
  return title || (run.plain_text ?? run.text?.content ?? "");
}

/** Where a block's words go when every one of them is the same link to the
 *  web (https only): a line with any words outside the link has none. */
function wholeLink(runs: readonly RichRun[]): string | undefined {
  const said = runs.filter((run) => wordsOfRun(run).trim());
  const first = said[0]?.href ?? said[0]?.text?.link?.url;
  if (!first || !said.every((run) => (run.href ?? run.text?.link?.url) === first)) return undefined;
  const href = safeHref(first);
  return href && /^https:\/\//i.test(href) ? href : undefined;
}

/**
 * An Art row's body (its blocks, as src/lib/notion/blocks.ts fetches them)
 * as its chapter's paragraphs, each with its address when it is one link. A
 * toggle heading's own children are read, the heading's words are not. A
 * block parted into paragraphs by a blank line is words alone.
 */
export function readArtLines(blocks: readonly ReadBlock[]): ArtLine[] {
  const out: ArtLine[] = [];
  const take = (block: BodyBlock) => {
    if (headingLevel(block)) {
      for (const child of block.children ?? []) take(child);
      return;
    }
    if (!LINES.has(block.type)) return;
    const runs = richTextOf(block);
    const paragraphs = paragraphsOf(runs.map(wordsOfRun).join(""));
    const href = paragraphs.length === 1 ? wholeLink(runs) : undefined;
    out.push(...paragraphs.map((text) => ({ text, ...(href ? { href } : {}) })));
  };
  for (const block of blocks) take(block);
  return out;
}

/** An Art row's body as its chapter's paragraphs, words alone. */
export const readArtBody = (blocks: readonly ReadBlock[]): string[] => readArtLines(blocks).map((line) => line.text);

/** Whether a body says anything the site shows. */
export const artSaysAnything = (body: readonly unknown[]) => body.length > 0;
