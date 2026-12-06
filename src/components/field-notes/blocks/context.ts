/**
 * What a block needs to know about the rest of the site to draw itself.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, components/notion/context.ts),
 * with the renderer's words read from Site Copy slots (blockLabels).
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { collectHeadings, type HeadingRef, type HeadingTag } from "@/lib/notion/headings";

/** The words the renderer adds around what a note's author wrote, by name:
 *  each is a Site Copy slot (`field-notes.blocks.*`, src/lib/copy/site-copy.ts,
 *  which holds the code's words for them), so a page reads them from Notion
 *  and passes them in (blockLabels). `{provider}` stands for YouTube or Vimeo. */
const LABELS = ["contents", "table", "copy", "copied", "copyFailed", "openPdf", "download", "pdf", "file", "downloadVideo", "downloadAudio", "video", "play", "playNote", "watchOn", "done", "notDone"] as const;

export type BlockLabels = Record<(typeof LABELS)[number], string>;

/** The labels as Notion words them (`field-notes.blocks.*`), for a page to pass to makeContext. */
export function blockLabels(t: (key: `field-notes.blocks.${keyof BlockLabels}`) => string): BlockLabels {
  return Object.fromEntries(LABELS.map((key) => [key, t(`field-notes.blocks.${key}`)])) as BlockLabels;
}

export type RenderContext = {
  /** The site address of a Notion page, when it is a live note here. */
  pageUrl: (notionId: string) => string | undefined;
  /** Each heading's anchor, by block ID, unique within the note. */
  anchors: Map<string, string>;
  /** The note's headings in order, for a table of contents block. */
  headings: HeadingRef[];
  /** Each heading's element, by block ID (see collectHeadings). */
  tags: Map<string, HeadingTag>;
  labels: BlockLabels;
};

export function makeContext(blocks: ReadBlock[], pageUrl: RenderContext["pageUrl"], labels: BlockLabels): RenderContext {
  const headings = collectHeadings(blocks, 1);
  return {
    pageUrl,
    headings,
    anchors: new Map(headings.map((h) => [h.id, h.anchor])),
    tags: new Map(headings.map((h) => [h.id, h.tag])),
    labels,
  };
}
