/**
 * The Site Copy slots that have a home already: those a Work or Art row
 * fills. Seeding (src/lib/copy/seed.ts, scripts/notion-seed-copy.ts) gives
 * none of them a Site Copy row, and names the rows already on one.
 */
import { isHideable } from "@/lib/copy/slots";
import { fetchBlockTree, type ReadBlock } from "@/lib/notion/blocks";
import { childrenOf, everyRow, queryDataSource, type NotionClient } from "@/lib/notion/client";
import { checkboxOf, rowProperty } from "@/lib/notion/properties";
import { contentQuery, KINDS, PROPS, readContent, type RowPage, type Schema } from "@/lib/notion/rows";
import type { NotionRow } from "@/lib/notion/types";

import { readArtPage, type ArtBody } from "./art-body";
import { artCopy, artHeld, artTrackSlots, hasArtBody, hasArtTracks } from "./art-words";
import { readWorkBody } from "./work-body";
import { bodyCopy, isWorkId, workCopy } from "./work-words";

/** Whether a row is an Art row with Published unticked: a chapter kept as a draft. */
const draftArt = (row: NotionRow) => rowProperty(row, PROPS.kind)?.select?.name === KINDS.art && !checkboxOf(row, PROPS.published);

/**
 * The rows as seeding reads them: an unticked Art row counts as its
 * chapter's row, after every ticked one, so a chapter kept as a draft holds
 * its slots too. Its words are in its row all the same, and its chapter is
 * off the page, so a Site Copy row for them would show nowhere.
 */
function withDrafts(rows: NotionRow[]): NotionRow[] {
  const ticked = (row: NotionRow): NotionRow => ({ ...row, properties: { ...row.properties, [PROPS.published]: { type: "checkbox", checkbox: true } } });
  return [...rows.filter((row) => !draftArt(row)), ...rows.filter(draftArt).map(ticked)];
}

/**
 * Every slot a Work or Art row fills, as the site itself works it out
 * (src/lib/content/store.ts): the rows' fields and their page bodies, read
 * through the site's own readers, so seeding and the site never disagree on
 * which words have a home already; a chapter whose Art row is unticked
 * counts too (`withDrafts`). A button or a film counts once the Art row
 * gives its address as well as its words (`artHeld`): until then its Site
 * Copy row still holds the address. A body that cannot be read stops the
 * seed: guessing would put a second copy of her words in the table.
 */
export async function heldSlots(client: NotionClient, dataSourceId: string, schema: Schema): Promise<Set<string>> {
  const rows = await everyRow((body) => queryDataSource(client, dataSourceId, body), contentQuery(schema));
  const { copy, workWords, workPages, artWords, artPages } = readContent(withDrafts(rows), { hasKind: schema.hasKind, hideable: isHideable });
  // one body after another: Notion allows about three requests a second
  const bodies = async <B>(pages: Record<string, RowPage>, mine: (id: string) => boolean, read: (blocks: ReadBlock[], id: string) => B) => {
    const out: Record<string, B> = {};
    for (const [id, page] of Object.entries(pages)) {
      if (mine(id)) out[id] = read(await fetchBlockTree(page.id, (blockId, cursor) => childrenOf(client, blockId, cursor)), id);
    }
    return out;
  };
  const works = await bodies(workPages, isWorkId, readWorkBody);
  const arts = await bodies(artPages, hasArtBody, (blocks, id): ArtBody => readArtPage(blocks, { tracks: hasArtTracks(id) }));
  const tracks = Object.fromEntries(Object.entries(arts).map(([id, body]) => [id, body.tracks]));
  const chapters = artCopy(artWords, arts, copy);
  const held = [...Object.keys({ ...workCopy(workWords, copy), ...bodyCopy(works, copy) }), ...artHeld(artWords, arts, copy)];
  return new Set([...held, ...Object.keys(artTrackSlots(tracks, { copy: { ...copy, ...chapters } }).copy)]);
}
