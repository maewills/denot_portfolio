/**
 * Links' Page row: its body read as the Links page's buttons, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { BIO_LINKS } from "@/lib/site/links";
import { bioLinksWithWords, linkKey } from "@/lib/copy/profile";
import type { SiteCopy } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import { li, type NewBlock } from "./body-blocks";
import { pageWordsCollector, linesOf, matchByName, namesOf, type PageBody, type PageWords } from "./page-lines";
import { labelLine, splitLabel } from "./field-lines";
import { sortSections, type OwnPage, type OwnPart } from "./page-own";

const LINKS_PARTS: OwnPart<"links">[] = [{ part: "links", slot: "links.ui.nav", also: ["Links", "Buttons"] }];

/**
 * A Links body's slots: each list item a button, "Label: note", in the
 * opening words or under a Links heading. Paragraphs are notes to herself.
 */
function linksWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put } = pageWordsCollector();
  const { known } = sortSections(body, LINKS_PARTS, copy);
  const buttons = [...linesOf(body.opening), ...linesOf(known.links)].filter((line) => line.item);
  const said = buttons.map((line) => splitLabel(line.text));
  matchByName(
    said.map(([name]) => name),
    BIO_LINKS.map((_, i) => namesOf(copy, linkKey(i + 1, "label"))),
  ).forEach((at, j) => {
    if (at === undefined) return;
    put(linkKey(at + 1, "label"), said[j][0], buttons[j]);
    put(linkKey(at + 1, "note"), said[j][1], buttons[j]);
  });
  return words;
}

// ---------------------------------------------------------------- writing

const linksBlocks = (t: T): NewBlock[] => bioLinksWithWords(t).map((link) => li(labelLine(link.label, link.note)));

/** The Links page, as ./page-body.ts reads and writes it. */
export const LINKS_PAGE: OwnPage = { words: linksWords, blocks: linksBlocks, slots: ["links."] };
