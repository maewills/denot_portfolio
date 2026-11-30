/**
 * What a block needs to know about the rest of the site to draw itself.
 * Ported from REPO THEM (github.com/guttermoon/repo-them-cms, components/notion/context.ts),
 * with the renderer's words read from Site Copy slots (blockLabels).
 */
import type { NBlock } from "@/lib/notion/blocks"
import { collectHeadings, type HeadingRef, type HeadingTag } from "@/lib/notion/headings"

/** The words the renderer adds around what a note's author wrote, as the code
 *  words them; pages pass Notion's (`field-notes.blocks.*`, blockLabels).
 *  `{provider}` stands for YouTube or Vimeo. */
export const BLOCK_LABELS = {
  contents: "Contents",
  table: "Table (scrolls sideways on a small screen)",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Select and copy",
  openPdf: "Open PDF",
  download: "Download",
  pdf: "PDF",
  file: "File",
  downloadVideo: "Download the video",
  downloadAudio: "Download the audio",
  video: "{provider} video",
  play: "Play video",
  playNote: "Plays from {provider}. Nothing loads from {provider} until you press play.",
  watchOn: "Watch on {provider}",
  done: "Done",
  notDone: "Not done",
}

export type BlockLabels = typeof BLOCK_LABELS

/** The labels as Notion words them (`field-notes.blocks.*`), for a page to pass to makeContext. */
export function blockLabels(t: (key: `field-notes.blocks.${keyof BlockLabels}`) => string): BlockLabels {
  const out = { ...BLOCK_LABELS }
  for (const key of Object.keys(out) as (keyof BlockLabels)[]) out[key] = t(`field-notes.blocks.${key}`)
  return out
}

export type RenderContext = {
  /** The site address of a Notion page, when it is a live note here. */
  pageUrl: (notionId: string) => string | undefined
  /** Each heading's anchor, by block ID, unique within the note. */
  anchors: Map<string, string>
  /** The note's headings in order, for a table of contents block. */
  headings: HeadingRef[]
  /** Each heading's element, by block ID (see collectHeadings). */
  tags: Map<string, HeadingTag>
  labels: BlockLabels
}

export function makeContext(blocks: NBlock[], pageUrl: RenderContext["pageUrl"], labels: BlockLabels = BLOCK_LABELS): RenderContext {
  const headings = collectHeadings(blocks, 1)
  return {
    pageUrl,
    headings,
    anchors: new Map(headings.map((h) => [h.id, h.anchor])),
    tags: new Map(headings.map((h) => [h.id, h.tag])),
    labels,
  }
}

/** `{name}` in a label, filled in. */
export const fillIn = (text: string, values: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)
