/**
 * Putting every Site Copy slot into the Notion database, and checking what is
 * there against the code (`npm run notion:seed-copy`, scripts/notion-seed-copy.ts).
 *
 * Seeding only ever adds: a slot with no row gets one (Kind = Site Copy,
 * Title = the slot's key, Text = the code's words, Published ticked), so the
 * site reads the same the moment it is connected. A row that exists is never
 * touched, whatever it says: those are the editor's words. Run it again after
 * the code gains a slot and only the new slot is added.
 *
 * A slot a Work or Art row fills (`held`: src/lib/pages/held-slots.ts) is never given a row: that
 * row is the one place for those words, and a Site Copy row beside it would
 * say them twice and show nowhere.
 *
 * The report also says what an editor may want to know: rows whose words
 * differ from the code's (edited in Notion), unticked rows (the code's words
 * show, or nothing for a line that can go), rows that name no slot (a typo in a key, or a slot the site no
 * longer has), slots with two rows (the first ticked one wins), and Site
 * Copy rows on a slot a Work or Art row fills (the site shows that row's
 * words, never theirs).
 */
import { createRow, everyRow, queryDataSource, type NotionClient } from "@/lib/notion/client";
import { checkboxOf, filesOf, plainText, rowProperty, rowTitle } from "@/lib/notion/properties";
import { KINDS, PROPS, type Schema } from "@/lib/notion/rows";
import type { NotionRow } from "@/lib/notion/types";

import { DEFAULT_COPY } from "./site-copy";

/** A Site Copy row, as seeding sees it. */
export type CopyRow = { id: string; key: string; text: string; published: boolean; picture: boolean };

export function readCopyRow(row: NotionRow): CopyRow {
  return {
    id: row.id ?? "",
    key: rowTitle(row).trim(),
    text: plainText(rowProperty(row, PROPS.text)?.rich_text).trim(),
    published: checkboxOf(row, PROPS.published),
    picture: filesOf(row, PROPS.image).length > 0,
  };
}

export type SeedPlan = {
  /** slots with no row, in the registry's order, with the words to give them */
  missing: [key: string, words: string][];
  /** ticked rows whose words are not the code's */
  edited: string[];
  /** slots whose only rows are unticked: the code's words show, or for a
   *  line that can go (./site-copy.ts, HIDEABLE), nothing */
  unticked: string[];
  /** rows whose key is no slot */
  unknown: string[];
  /** slots with more than one row */
  duplicates: string[];
  /** share-picture slots (`meta.*.image`) whose row has a picture */
  pictures: string[];
  /** rows on a slot a Work or Art row fills: the site shows that row's words */
  held: string[];
};

/**
 * What seeding would do, and what the database holds against the code.
 * `held` is every slot a Work or Art row fills (src/lib/pages/held-slots.ts): none is given
 * a row, and a row one has is named in `held` and nowhere else.
 */
export function planSeed(rows: CopyRow[], defaults: Partial<Record<string, string>> = DEFAULT_COPY, held: ReadonlySet<string> = new Set()): SeedPlan {
  const byKey = new Map<string, CopyRow[]>();
  for (const row of rows.filter((r) => r.key)) byKey.set(row.key, [...(byKey.get(row.key) ?? []), row]);
  const plan: SeedPlan = { missing: [], edited: [], unticked: [], unknown: [], duplicates: [], pictures: [], held: [] };
  for (const [key, words] of Object.entries(defaults)) {
    if (words === undefined || held.has(key)) continue;
    const found = byKey.get(key);
    if (!found) {
      plan.missing.push([key, words]);
      continue;
    }
    if (found.length > 1) plan.duplicates.push(key);
    const ticked = found.find((r) => r.published);
    if (!ticked) plan.unticked.push(key);
    else if (ticked.text !== words) plan.edited.push(key);
    if (ticked?.picture) plan.pictures.push(key);
  }
  for (const key of byKey.keys()) {
    if (held.has(key)) plan.held.push(key);
    else if (!Object.hasOwn(defaults, key)) plan.unknown.push(key);
  }
  return plan;
}

/** Every Site Copy row, ticked or not. */
export async function readSiteCopyRows(client: NotionClient, dataSourceId: string): Promise<CopyRow[]> {
  const rows = await everyRow(
    (body) => queryDataSource(client, dataSourceId, body),
    (cursor?: string) => ({
      filter: { property: PROPS.kind, select: { equals: KINDS.copy } },
      ...(cursor ? { start_cursor: cursor } : {}),
      page_size: 100,
    }),
  );
  return rows.filter((r) => !r.in_trash && !r.archived).map(readCopyRow);
}

/** Notion holds at most 2000 characters in one rich text run. */
const runs = (text: string) => (text.match(/[^]{1,2000}/g) ?? []).map((content) => ({ type: "text" as const, text: { content } }));

/** The properties of a new Site Copy row. `status` also sets REPO THEM's
 *  Status column ("Published"), which editors read and the site does not. */
export function copyRowProperties(schema: Schema, key: string, words: string, status?: string) {
  return {
    [schema.titleProperty]: { title: [{ type: "text" as const, text: { content: key } }] },
    [PROPS.kind]: { select: { name: KINDS.copy } },
    [PROPS.text]: { rich_text: runs(words) },
    [PROPS.published]: { checkbox: true },
    ...(status ? { Status: { status: { name: status } } } : {}),
  };
}

/** The option to set in a Status property, when the database has REPO THEM's. */
export function publishedStatus(properties: Record<string, { type?: string; status?: { options?: { name?: string }[] } } | undefined> | undefined): string | undefined {
  const status = properties?.Status;
  return status?.type === "status" && status.status?.options?.some((o) => o.name === "Published") ? "Published" : undefined;
}

export type SeedReport = SeedPlan & { created: string[] };

/**
 * Adds a row for every slot that has none and that no Work or Art row
 * fills, unless `dryRun`. Rows are made one
 * after another, in the registry's order, so the table reads in the order of
 * the site; the client retries when Notion asks it to slow down.
 */
export async function seedCopy(
  client: NotionClient,
  {
    dataSourceId,
    schema,
    held,
    status,
    dryRun = false,
    onCreate,
  }: {
    dataSourceId: string;
    schema: Schema;
    /** every slot a Work or Art row fills (src/lib/pages/held-slots.ts): asked
     *  for outright, so no caller seeds a second home for those words unawares */
    held: ReadonlySet<string>;
    status?: string;
    dryRun?: boolean;
    onCreate?: (key: string, done: number, of: number) => void;
  },
): Promise<SeedReport> {
  if (!schema.hasKind) throw new Error(`The database has no "${PROPS.kind}" select property, so it can't hold Site Copy rows (docs/site-copy.md).`);
  const plan = planSeed(await readSiteCopyRows(client, dataSourceId), DEFAULT_COPY, held);
  const created: string[] = [];
  if (!dryRun) {
    for (const [key, words] of plan.missing) {
      await createRow(client, dataSourceId, copyRowProperties(schema, key, words, status));
      created.push(key);
      onCreate?.(key, created.length, plan.missing.length);
    }
  }
  return { ...plan, created };
}
