/**
 * A row's page body as blocks: what a Work row's reader (./work-body.ts) and
 * a Page row's (./page-body.ts) both read in Notion's blocks, and the blocks
 * a page's words are written back as (./page-outline.ts, ./page-own.ts).
 *
 * Both readers know the same kinds of block: a heading at its level, a line
 * (a paragraph, list item, to-do, quote or callout), and a line's words, its
 * rich text's runs read as plain text with no em dashes
 * (src/lib/notion/dashes.ts). What each makes of them is its own.
 */
import { calmDashes } from "@/lib/notion/dashes";
import type { RichRun } from "@/lib/notion/types";

// ---------------------------------------------------------------- reading

/** A block as a body reads it: Notion's, as src/lib/notion/blocks.ts fetches
 *  them (a `ReadBlock`), or one written here to be sent (a `NewBlock`). */
export type BodyBlock = { type: string; children?: readonly BodyBlock[]; [payload: string]: unknown };

/** A heading block's level. */
const LEVELS: Readonly<Record<string, 1 | 2 | 3>> = { heading_1: 1, heading_2: 2, heading_3: 3 };

/** A block's heading level, or undefined for a block that is not a heading. */
export const headingLevel = (block: BodyBlock): 1 | 2 | 3 | undefined => LEVELS[block.type];

/** Blocks whose words are a line. */
export const LINES: ReadonlySet<string> = new Set(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout"]);

/** Lines that are list items. */
export const ITEMS: ReadonlySet<string> = new Set(["bulleted_list_item", "numbered_list_item", "to_do"]);

/** A block's rich text: the runs under its own type's payload. */
export const runsOf = (block: BodyBlock): RichRun[] => (block[block.type] as { rich_text?: RichRun[] } | undefined)?.rich_text ?? [];

/** Runs' text as written, joined. Notion gives a run's `plain_text`; a block
 *  written to be sent has only its `text`. */
export const textOf = (runs: readonly RichRun[]) => runs.map((run) => run.plain_text ?? run.text?.content ?? "").join("");

/** Runs' words: plain, spaces collapsed, no em dashes. */
export const plainOf = (runs: readonly RichRun[]) => calmDashes(textOf(runs).replace(/\s+/g, " ").trim());

/** A block's words, as `plainOf` reads its runs. */
export const wordsOf = (block: BodyBlock) => plainOf(runsOf(block));

/** Runs split where their opening bold ends: the bold runs a line opens with
 *  (all of them, on a line bold all through), and the rest. */
export function splitBold(runs: readonly RichRun[]): { bold: RichRun[]; rest: RichRun[] } {
  const at = runs.findIndex((run) => !run.annotations?.bold);
  return at < 0 ? { bold: [...runs], rest: [] } : { bold: runs.slice(0, at), rest: runs.slice(at) };
}

// ---------------------------------------------------------------- writing

/** Notion's longest run of text. */
const RUN = 2000;

/** A block to write: as Notion's API takes it, to be added to a page (a
 *  block read from a page is a `ReadBlock`, src/lib/notion/blocks.ts). */
export type NewBlock = { object: "block"; type: string; [payload: string]: unknown };

/** Words to write, bold or not. */
export type Run = { text: string; bold?: boolean };

/** A block of rich text: plain words, or runs (a bold label, then the rest). */
export function block(type: string, words: string | readonly Run[]): NewBlock {
  const runs = typeof words === "string" ? [{ text: words }] : words;
  const rich = runs.flatMap(({ text, bold }) => {
    const out = [];
    for (let at = 0; at < text.length; at += RUN) out.push({ type: "text", text: { content: text.slice(at, at + RUN) }, ...(bold ? { annotations: { bold: true } } : {}) });
    return out;
  });
  return { object: "block", type, [type]: { rich_text: rich } };
}

export const h2 = (text: string) => block("heading_2", text);
export const h3 = (text: string) => block("heading_3", text);
export const p = (words: string | readonly Run[]) => block("paragraph", words);
export const li = (words: string | readonly Run[]) => block("bulleted_list_item", words);
export const divider = (): NewBlock => ({ object: "block", type: "divider", divider: {} });
