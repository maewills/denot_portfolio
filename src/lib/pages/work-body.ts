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
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts), as every Notion word on
 * the site is, read from the blocks as a Page row's are (./body-blocks.ts).
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { calmDashes } from "@/lib/notion/dashes";
import { headingKey } from "@/lib/text-key";
import { headingLevel, LINES, plainOf, splitBold, wordsOf } from "./body-blocks";
import { richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";

/** The parts of a work's story a body can tell. */
export const BODY_PARTS = ["problem", "did", "decisions", "proof", "outcomes", "notes", "next", "stack"] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

/** What a Work row's body says: its opening words, and each part it has. */
export type WorkBody = {
  /** the paragraphs before the first heading */
  intro: string[];
  /** each part's lines, a paragraph or list item each; a part with none is left out */
  parts: Partial<Record<BodyPart, string[]>>;
  /** The proof's first line split as the case study shows it: the bold words
   *  that open it (the figure, "234") and the rest (the caption) */
  proof?: { figure?: string; caption: string };
};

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

/** The proof's line as figure and caption: the bold runs it opens with, then the rest. */
function proofOf(block: ReadBlock): WorkBody["proof"] {
  const { bold, rest } = splitBold(richTextOf(block));
  const figure = calmDashes(plainText(bold).trim());
  const caption = plainOf(rest);
  if (!figure) return caption ? { caption } : undefined;
  return { figure, caption };
}

/**
 * A Work row's body (its blocks, as src/lib/notion/blocks.ts fetches them) read as its
 * work's story. A toggle heading's own children are its part's lines.
 */
export function readWorkBody(blocks: ReadBlock[]): WorkBody {
  const body: WorkBody = { intro: [], parts: {} };
  // where lines go: the intro until a heading, then that heading's part (or nowhere)
  let into: string[] | null = body.intro;
  let part: BodyPart | undefined;
  const take = (block: ReadBlock) => {
    if (!LINES.has(block.type) || !into) return;
    const line = wordsOf(block);
    if (!line) return;
    if (part === "proof" && !body.proof) body.proof = proofOf(block);
    into.push(line);
  };
  for (const block of blocks) {
    if (headingLevel(block)) {
      part = HEADINGS[headingKey(plainText(richTextOf(block)))];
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
