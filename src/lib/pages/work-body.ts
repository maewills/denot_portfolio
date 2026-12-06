/**
 * A Work row's page body, read as its work's story.
 *
 * Under a Work row (Kind = Work) the page itself can tell the work, written
 * as a case study reads: the words before the first heading, then a heading
 * for each part. The site knows these headings, whatever their level or case:
 *
 *   The problem        What I did          Decisions          The proof
 *   What came of it    Field notes         What's next        Built with
 *
 * (and the case study's own names for them: "What I'd do next", "Outcomes").
 * Each paragraph or list item under a heading is one line of that part. The
 * site lays the lines over the work's Site Copy slots (src/lib/pages/work-words.ts,
 * `bodyCopy`), so the body wins over a slot's Site Copy row and over the code.
 *
 * A part with no heading, or a heading with nothing under it, leaves that part
 * as it was. Words under a heading the site does not know are not shown.
 * Lines are plain text with no em dashes (./dashes.ts), as every Notion word on
 * the site is.
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { plainText } from "@/lib/notion/properties";
import type { RichRun } from "@/lib/notion/types";

/** The parts of a work's story a body can tell. */
export const BODY_PARTS = ["problem", "did", "decisions", "proof", "outcomes", "notes", "next", "stack"] as const;
export type BodyPart = (typeof BODY_PARTS)[number]

/** What a Work row's body says: its opening words, and each part it has. */
export type WorkBody = {
  /** the paragraphs before the first heading */
  intro: string[]
  /** each part's lines, a paragraph or list item each; a part with none is left out */
  parts: Partial<Record<BodyPart, string[]>>
  /** The proof's first line split as the case study shows it: the bold words
   *  that open it (the figure, "234") and the rest (the caption) */
  proof?: { figure?: string; caption: string }
}

/** A heading's words, to match by: no case, plain apostrophes, no closing colon.
 *  A Page row's body names its parts the same way (./page-body.ts). */
export const headingKey = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .trim()
    .replace(/[:.]\s*$/, "")
    .toLocaleLowerCase("en-GB");

/** Each part's headings, as a body may write them. */
const HEADINGS: Record<string, BodyPart> = {
  "the problem": "problem",
  problem: "problem",
  "what i did": "did",
  approach: "did",
  "the approach": "did",
  decisions: "decisions",
  "key decisions": "decisions",
  "the proof": "proof",
  proof: "proof",
  "what came of it": "outcomes",
  outcomes: "outcomes",
  "field notes": "notes",
  "what's next": "next",
  "what i'd do next": "next",
  next: "next",
  "built with": "stack",
  stack: "stack",
};

const HEADING = /^heading_[123]$/;
/** Blocks whose words are a line of the part they sit in. */
const LINES = new Set(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout"]);

const runsOf = (block: ReadBlock): RichRun[] => ((block[block.type] as { rich_text?: RichRun[] } | undefined)?.rich_text ?? []);
const lineOf = (block: ReadBlock) => calmDashes(plainText(runsOf(block)).replace(/\s+/g, " ").trim());

/** The proof's line as figure and caption: the bold runs it opens with, then the rest. */
function proofOf(block: ReadBlock): WorkBody["proof"] {
  const runs = runsOf(block);
  const lead: RichRun[] = [];
  for (const run of runs) {
    if (!run.annotations?.bold) break;
    lead.push(run);
  }
  const figure = calmDashes(plainText(lead).trim());
  const caption = calmDashes(plainText(runs.slice(lead.length)).replace(/\s+/g, " ").trim());
  if (!figure) return caption ? { caption } : undefined;
  return { figure, caption };
}

/**
 * A Work row's body (its blocks, as ./blocks.ts fetches them) read as its
 * work's story. A toggle heading's own children are its part's lines.
 */
export function readWorkBody(blocks: ReadBlock[]): WorkBody {
  const body: WorkBody = { intro: [], parts: {} };
  // where lines go: the intro until a heading, then that heading's part (or nowhere)
  let into: string[] | null = body.intro;
  let part: BodyPart | undefined;
  const take = (block: ReadBlock) => {
    if (!LINES.has(block.type) || !into) return;
    const line = lineOf(block);
    if (!line) return;
    if (part === "proof" && !body.proof) body.proof = proofOf(block);
    into.push(line);
  };
  for (const block of blocks) {
    if (HEADING.test(block.type)) {
      part = HEADINGS[headingKey(plainText(runsOf(block)))];
      into = part ? (body.parts[part] ??= []) : null;
      for (const child of block.children ?? []) take(child);
      continue;
    }
    take(block);
  }
  for (const key of BODY_PARTS) if (!body.parts[key]?.length) delete body.parts[key];
  return body;
}

/** Whether a body says anything the site shows. */
export const workSaysAnything = (body: WorkBody) => body.intro.length > 0 || Object.keys(body.parts).length > 0;
