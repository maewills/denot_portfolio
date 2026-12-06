/**
 * Package `pages`, step 3 of the words' path (docs/architecture.md): Page and Work rows' bodies, not routes.
 *
 * A Page row's page body, read as that page's words.
 *
 * Each of the pages with words of their own can have a row of its own in the
 * database: Kind = Page, its Slug the page's (`PAGE_SLUGS`: `cv`, `about`,
 * `links`, `sponsor`, `privacy`, `terms`, `art`, `work`, `home`). The page
 * itself holds the page's words, written as a document that reads as the
 * page does: the words before the first heading, then a heading for each part
 * of the page. The site lays them over the page's Site Copy slots
 * (src/lib/pages/page-words.ts), so the body wins over a slot's Site Copy row,
 * which wins over the code, as a Work row's body does for its work
 * (./work-body.ts). docs/site-copy.md, "A page's own row", says what each
 * page's body holds.
 *
 * On every page:
 *
 *  - a Heading 1 or 2 starts a part of the page, known by its name whatever
 *    its case, closing colon or apostrophes (`headingKey`): the name the page gives
 *    that part (its `cv.ui.heading.*` or `profile.ui.*` slot, its title, as
 *    the code words it or as its Site Copy row rewords it), or one of a few
 *    other names for it. On the CV, About and the home page the heading only
 *    names the part; on the others a section's heading is its title;
 *  - a Heading 3 starts an entry in that part: a job, a question, a facet;
 *  - a line `Label: value` gives one of an entry's fields (`Dates: 2021 to 2026`);
 *  - a divider closes the page: the words after it are its closing words;
 *  - every other paragraph, list item or quote is a line.
 *
 * A part or a field the body leaves out leaves its slots as they were, so a
 * body never blanks a page by leaving something out. Words under a heading the
 * page does not know are not shown, but for the CV's closing (`cvWords`).
 * Lines are plain text with no em dashes (src/lib/notion/dashes.ts); a line keeps the bold
 * words it opens with (`lead`), a label on the pages read by outline.
 *
 * Entries the site links somewhere (a piece of work's case study, a button's
 * address, a facet's page, a profile) are matched to the site's by name
 * (`matchByName`), so moving or removing one in Notion never sends its words
 * to another's link. Lists of words alone (what she does, a job's lines) are
 * the body's whole: the site blanks the code's items past the body's last.
 *
 * The CV, About and Links have readers of their own (./page-cv.ts,
 * ./page-about.ts, ./page-links.ts, sharing ./page-own.ts). The other pages
 * are read by outline: their parts declared as data (./outlined-pages.ts),
 * with one reader and one writer for all of them (./page-outline.ts). Both
 * kinds are looked up by slug in one place (`OWN_PAGES`, `OUTLINES`), and
 * both stay: a page keeps a reader of its own where its body needs more than
 * the outline's pieces (the CV's dates and closing, About's opening fields).
 * A divider closes only a page whose outline has a closing; on the others,
 * the three with readers of their own included, its words are the part's
 * above it (`foldRules`). docs/site-copy.md says the same for an editor.
 *
 * `readPageBody` keeps what the body says as written, so it can be cached by
 * the row's last edit; `pageWords` reads it as slots against Site Copy as it
 * is now. `pageBodyBlocks` writes a page's words back as such a body, in
 * Notion's blocks, to start a row with.
 */
import { calmDashes } from "@/lib/notion/dashes";
import { richTextOf } from "@/lib/notion/payloads";
import type { RichRun } from "@/lib/notion/types";
import type { SiteCopy } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import { foldRules, outlineSlots, readOutline, writeOutline, type NewBlock, type PageBody, type PageEntry, type PageSection, type PageWords } from "./page-outline";
import { OUTLINED_SLUGS, OUTLINES } from "./outlined-pages";
import { ABOUT_PAGE } from "./page-about";
import { CV_PAGE } from "./page-cv";
import { LINKS_PAGE } from "./page-links";
import type { OwnPage } from "./page-own";

/** The pages with readers of their own, by Slug. */
const OWN_PAGES = { cv: CV_PAGE, about: ABOUT_PAGE, links: LINKS_PAGE } as const satisfies Record<string, OwnPage>;
type OwnSlug = keyof typeof OWN_PAGES;

/** A page's reader of its own, if it has one; else its outline (`outlineOf`). */
const ownPage = (slug: PageSlug): OwnPage | undefined => (Object.hasOwn(OWN_PAGES, slug) ? OWN_PAGES[slug as OwnSlug] : undefined);
const outlineOf = (slug: PageSlug) => OUTLINES[slug as (typeof OUTLINED_SLUGS)[number]];

/** The pages that have a row of their own, by its Slug: three with readers
 *  of their own, then those read by outline. */
export const PAGE_SLUGS = [...(Object.keys(OWN_PAGES) as OwnSlug[]), ...OUTLINED_SLUGS] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];
export const isPageSlug = (slug: string): slug is PageSlug => (PAGE_SLUGS as readonly string[]).includes(slug);

/** A block as the body reads it: Notion's, as src/lib/notion/blocks.ts fetches them, or
 *  one `pageBodyBlocks` writes. */
export type BodyBlock = { type: string; children?: readonly BodyBlock[]; [payload: string]: unknown };

const LEVELS: Record<string, 1 | 2 | 3> = { heading_1: 1, heading_2: 2, heading_3: 3 };
/** Blocks whose words are a line. */
const LINES = new Set(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout"]);
/** Lines that are list items. */
const ITEMS = new Set(["bulleted_list_item", "numbered_list_item", "to_do"]);

/** Runs' words: plain, spaces collapsed, no em dashes. Notion gives a
 *  run's `plain_text`; a block written to be sent has only its `text`. */
const plainOf = (runs: readonly RichRun[]) =>
  calmDashes(
    runs
      .map((run) => run.plain_text ?? run.text?.content ?? "")
      .join("")
      .replace(/\s+/g, " ")
      .trim(),
  );

const runsOf = (block: BodyBlock): RichRun[] => richTextOf(block);

/** A block's words. */
const wordsOf = (block: BodyBlock) => plainOf(runsOf(block));

/** The bold words a block's text opens with: its leading bold runs. */
function leadOf(block: BodyBlock): string {
  const runs = runsOf(block);
  const bold = runs.findIndex((run) => !run.annotations?.bold);
  return plainOf(bold < 0 ? runs : runs.slice(0, bold));
}

/**
 * A Page row's body (its blocks, as src/lib/notion/blocks.ts fetches them) as written:
 * its parts, entries and lines. A toggle heading's own children are what it
 * holds. A divider starts a part with no name, the page's closing words
 * (`rule`), when anything follows it. Other blocks (pictures, code) are not
 * words of the page.
 */
export function readPageBody(blocks: readonly BodyBlock[]): PageBody {
  const opening: PageSection = { name: "", lines: [], entries: [] };
  const body: PageBody = { opening, sections: [] };
  let section = opening;
  let entry: PageEntry | undefined;
  const walk = (list: readonly BodyBlock[]) => {
    for (const block of list) {
      const level = LEVELS[block.type];
      if (level) {
        if (level < 3) {
          section = { name: wordsOf(block), lines: [], entries: [] };
          body.sections.push(section);
          entry = undefined;
        } else {
          entry = { name: wordsOf(block), lines: [] };
          section.entries.push(entry);
        }
        walk(block.children ?? []);
        continue;
      }
      if (block.type === "divider") {
        section = { name: "", lines: [], entries: [], rule: true };
        body.sections.push(section);
        entry = undefined;
        continue;
      }
      if (!LINES.has(block.type)) continue;
      const text = wordsOf(block);
      if (!text) continue;
      const lead = leadOf(block)
      ;(entry ?? section).lines.push({ text, item: ITEMS.has(block.type), ...(lead ? { lead } : {}), ...(block.type === "quote" ? { quote: true } : {}) });
    }
  };
  walk(blocks);
  // a divider with nothing after it says nothing
  body.sections = body.sections.filter((part) => !part.rule || part.lines.length > 0 || part.entries.length > 0);
  return body;
}

/** Whether a body says anything a page could show: a line, an entry, or a
 *  heading with words (a closing's heading may be all there is of it). */
export const pageSaysAnything = (body: PageBody) =>
  [body.opening, ...body.sections].some((section) => section.name !== "" || section.lines.length > 0 || section.entries.length > 0);

/**
 * What a Page row's body says about its page, by slot, read against Site
 * Copy as it is now (`copy`: the slots' rows, by which the body's parts and
 * entries are known as well as by the code's words).
 */
export function pageWords(slug: PageSlug, body: PageBody, copy: SiteCopy = {}): PageWords {
  const own = ownPage(slug);
  // the CV, About and Links read a divider as they always have: as nothing
  return own ? own.words(foldRules(body), copy) : readOutline(outlineOf(slug), body, copy);
}

/**
 * A page's words as they are now (`t`, over the resolved slots of
 * `pageSlots(slug)`), written as the body a Page row holds: Notion's blocks,
 * ready to add to the row's page, which `readPageBody` and `pageWords` read
 * back to the same words. For starting a row whose page is empty: a body
 * already written is hers, and never written over.
 */
export function pageBodyBlocks(slug: PageSlug, t: T): NewBlock[] {
  return ownPage(slug)?.blocks(t) ?? writeOutline(outlineOf(slug), t);
}

/** The slots a page's body is written from (a key, or a prefix), to resolve for `pageBodyBlocks`. */
export function pageSlots(slug: PageSlug): string[] {
  const own = ownPage(slug);
  return own ? [...own.slots] : outlineSlots(outlineOf(slug));
}
