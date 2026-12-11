/**
 * The link-in-bio page's buttons as Site Copy slots (`links.*`). The data
 * file is src/lib/site/links.ts.
 */
import { BIO_LINKS, type BioLink } from "@/lib/site/links";
import { slotPath } from "./reader";
import { fields, readWords, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const LINK_FIELDS = fields(["label", "note"]);

/* Each entry's slot keys, spelled once (./entry-words.ts). */
export const linkKey = (n: number, field: FieldOf<typeof LINK_FIELDS>) => slotPath("links", "item", n, field);

/** The link-in-bio page (src/lib/site/links.ts), the code's words, into `out`. */
export function writeLinksDefaults(out: PageWordsOut): void {
  BIO_LINKS.forEach((link, i) => writeWords(out, LINK_FIELDS, (field) => linkKey(i + 1, field), link));
}

/** The link-in-bio page's buttons, with their words from `t`. */
export function bioLinksWithWords(t: Read): BioLink[] {
  return BIO_LINKS.map((link, i) => ({ ...link, ...readWords(LINK_FIELDS, (field) => t(linkKey(i + 1, field))) }));
}
