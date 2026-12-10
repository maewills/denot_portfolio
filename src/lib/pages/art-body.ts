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
 * every Notion word on the site is; a link keeps its words and loses its
 * address. The site lays the paragraphs over the chapter's Site Copy slots
 * (./art-words.ts).
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";
import { headingLevel, LINES, type BodyBlock } from "./body-blocks";

/** Words as paragraphs: parted at a blank line, spaces collapsed, no em dashes. */
export function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*\n/)
    .map((paragraph) => calmDashes(paragraph.replace(/\s+/g, " ").trim()))
    .filter(Boolean);
}

/**
 * An Art row's body (its blocks, as src/lib/notion/blocks.ts fetches them)
 * as its chapter's paragraphs. A toggle heading's own children are read, the
 * heading's words are not.
 */
export function readArtBody(blocks: readonly ReadBlock[]): string[] {
  const out: string[] = [];
  const take = (block: BodyBlock) => {
    if (headingLevel(block)) {
      for (const child of block.children ?? []) take(child);
      return;
    }
    if (LINES.has(block.type)) out.push(...paragraphsOf(plainText(richTextOf(block))));
  };
  for (const block of blocks) take(block);
  return out;
}

/** Whether a body says anything the site shows. */
export const artSaysAnything = (body: readonly string[]) => body.length > 0;
