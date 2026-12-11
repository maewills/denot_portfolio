/**
 * What a block holds under its own type's name (a paragraph's `paragraph`, a
 * callout's `callout`), typed per block type, and the one accessor that reads
 * it. Every reader of a block's payload goes through `payloadOf`, so the
 * shape of each payload is written once, here.
 *
 * The payloads are those of a block as the site reads it (./blocks.ts's
 * ReadBlock): a file block's payload is the trimmed one, without Notion's
 * expiring address. A block as Notion holds it (a retrieved block, a raw
 * child) carries Notion's own file payload: `filePayloadOf` reads that.
 * Every field may be missing, as Notion may leave it out.
 *
 * Imports only types, so client components and tests load it as it is.
 */
import type { FileValue, IconValue, MediaRef, RichRun } from "./types";

/** Any block, read or as Notion holds it: its type, and its payload under
 *  that type's name. */
export type BlockLike = { type?: string; [payload: string]: unknown };

type Text = { rich_text?: RichRun[]; color?: string };

/** A file block's payload once read (./blocks.ts trims Notion's to this). */
export type MediaPayload = {
  caption?: RichRun[];
  source?: "file" | "external";
  external?: string | null;
  name?: string | null;
  media?: MediaRef;
  /** a picture's size in pixels, read from its file when the page is drawn
   *  (src/lib/content/note-pictures.ts); Notion's API gives none */
  size?: { width: number; height: number };
};

type Link = { url?: string; caption?: RichRun[] };

/** Each block type the site reads, and what it holds. */
export type BlockPayloads = {
  paragraph: Text;
  heading_1: Text & { is_toggleable?: boolean };
  heading_2: Text & { is_toggleable?: boolean };
  heading_3: Text & { is_toggleable?: boolean };
  heading_4: Text & { is_toggleable?: boolean };
  bulleted_list_item: Text;
  numbered_list_item: Text & { list_start_index?: number };
  to_do: Text & { checked?: boolean };
  toggle: Text;
  quote: Text;
  callout: Text & { icon?: IconValue | null };
  code: { rich_text?: RichRun[]; caption?: RichRun[]; language?: string };
  equation: { expression?: string };
  image: MediaPayload;
  video: MediaPayload;
  file: MediaPayload;
  pdf: MediaPayload;
  audio: MediaPayload;
  bookmark: Link;
  embed: Link;
  link_preview: Link;
  table: { has_column_header?: boolean; has_row_header?: boolean; table_width?: number };
  table_row: { cells?: RichRun[][] };
  column: { width_ratio?: number };
  synced_block: { synced_from?: { block_id?: string } | null };
  child_page: { title?: string };
  child_database: { title?: string };
  link_to_page: { type?: string; page_id?: string; database_id?: string };
};

export type BlockType = keyof BlockPayloads;

type Merged<U> = (U extends unknown ? (u: U) => void : never) extends (m: infer M) => void ? M : never;

/** The payload of a block whose type is not narrowed: every field any block
 *  type holds, each possibly missing. */
export type AnyPayload = Partial<Merged<BlockPayloads[BlockType]>>;

/**
 * A block's payload. With a type, that type's payload, or undefined when the
 * block is of another type or holds none; without one, the payload under the
 * block's own type, or an empty one.
 */
export function payloadOf<K extends BlockType>(block: BlockLike, type: K): BlockPayloads[K] | undefined;
export function payloadOf(block: BlockLike): AnyPayload;
export function payloadOf(block: BlockLike, type?: BlockType): object | undefined {
  const own = block.type;
  if (type) return own === type ? ((block[type] ?? undefined) as object | undefined) : undefined;
  return ((own ? block[own] : undefined) ?? {}) as AnyPayload;
}

/** The runs of text a block holds, whatever its type: none for a block
 *  without words of its own (a divider, a picture). */
export const richTextOf = (block: BlockLike): RichRun[] => payloadOf(block).rich_text ?? [];

/** A file block's payload as Notion holds it (before ./blocks.ts trims it):
 *  where the file is, its caption and name, and a callout's icon. */
export type NotionFilePayload = FileValue & { caption?: RichRun[]; icon?: FileValue | null; custom_emoji?: { url?: string } };

/** The payload of a block as Notion holds it, read as a file's. */
export const filePayloadOf = (block: BlockLike): NotionFilePayload | undefined =>
  // Notion may send null: normalised first, then cast, as payloadOf does
  ((block.type ? block[block.type] : undefined) ?? undefined) as NotionFilePayload | undefined;
