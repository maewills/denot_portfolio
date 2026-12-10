/**
 * Every slot of the pages about Megan made from their data files, with the
 * code's words: the fallback under Notion's (./site-copy.ts). Each family of
 * slots writes its own (./entry-words.ts lists them).
 */
import { writeArtDefaults } from "./art";
import { writeCvDefaults } from "./cv";
import type { PageWordsOut } from "./entry-words";
import { writeLinksDefaults } from "./links";
import { writePortfolioDefaults } from "./portfolio";
import { writeProfileDefaults } from "./profile";

/** Every slot made from the pages' data files, with their words. */
export function pagesCopyDefaults(): PageWordsOut {
  const out: PageWordsOut = {};
  writeProfileDefaults(out);
  writeCvDefaults(out);
  writePortfolioDefaults(out);
  writeArtDefaults(out);
  writeLinksDefaults(out);
  return out;
}
