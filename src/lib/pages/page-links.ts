/**
 * Links' Page row: its body read as the Links page's buttons, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { BIO_LINKS } from "@/lib/site/links";
import { bioLinksWithWords } from "@/lib/copy/pages";
import type { SiteCopy } from "@/lib/copy/slots";
import type { T } from "@/lib/copy/words";
import { gather, li, linesOf, matchByName, namesOf, type NotionBlock, type PageBody, type PageWords } from "./page-outline";
import { sortSections, splitAt, type OwnPage, type OwnPart } from "./page-own";

const LINKS_PARTS: OwnPart<"links">[] = [{ part: "links", slot: "links.ui.nav", also: ["Links", "Buttons"] }];

/**
 * A Links body's slots: each list item a button, "Label: note", in the
 * opening words or under a Links heading. Paragraphs are notes to herself.
 */
function linksWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put } = gather();
  const { known } = sortSections(body, LINKS_PARTS, copy);
  const buttons = [...linesOf(body.opening), ...linesOf(known.links)].filter((line) => line.item).map((line) => splitAt(line.text));
  matchByName(
    buttons.map(([name]) => name),
    BIO_LINKS.map((_, i) => namesOf(copy, `links.item.${i + 1}.label`)),
  ).forEach((at, j) => {
    if (at === undefined) return;
    put(`links.item.${at + 1}.label`, buttons[j][0]);
    put(`links.item.${at + 1}.note`, buttons[j][1]);
  });
  return words;
}

// ---------------------------------------------------------------- writing

const linksBlocks = (t: T): NotionBlock[] => bioLinksWithWords(t).map((link) => li(`${link.label}: ${link.note}`));

/** The Links page, as ./page-body.ts reads and writes it. */
export const LINKS_PAGE: OwnPage = { words: linksWords, blocks: linksBlocks, slots: ["links."] };
