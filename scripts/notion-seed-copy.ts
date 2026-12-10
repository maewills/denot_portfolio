/**
 * Puts every Site Copy slot into the Notion database, with the code's words,
 * and reports what the database holds against the code (src/lib/copy/seed.ts).
 *
 *   npm run notion:seed-copy -- --dry-run   # say what would be added; change nothing
 *   npm run notion:seed-copy                # add a row for every slot that has none
 *
 * Reads NOTION_DATABASE_ID (its ID or its link) and a token from
 * NOTION_SEED_TOKEN, else NOTION_TOKEN, through the site's own readers
 * (src/lib/notion/config.ts), so they may be pasted as the site's may.
 * Adding rows needs an integration with "Insert content"; the site's own
 * integration only needs "Read content", so a separate token for seeding
 * keeps the site's read-only. Rows that exist are never changed, and a slot
 * a Work or Art row fills is never given a row: that row is its one place.
 * docs/site-copy.md has the whole story.
 */
import { describeDataSource, findDataSource, notionWith } from "@/lib/notion/client";
import { notionDatabaseId, seedToken } from "@/lib/notion/config";
import { schemaOf } from "@/lib/notion/rows";
import { publishedStatus, seedCopy } from "@/lib/copy/seed";
import { heldSlots } from "@/lib/pages/held-slots";

import { fail } from "./run";

function list(title: string, keys: string[], hint: string) {
  if (!keys.length) return;
  console.log(`\n${title} (${keys.length}): ${hint}`);
  for (const key of keys) console.log(`  ${key}`);
}

export async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const token = seedToken();
  const databaseId = notionDatabaseId();
  if (!token || !databaseId) {
    fail("Set NOTION_DATABASE_ID and NOTION_SEED_TOKEN (or NOTION_TOKEN). See docs/site-copy.md.");
  }
  if (!process.env.NOTION_SEED_TOKEN?.trim()) {
    console.warn("NOTION_SEED_TOKEN is not set, so rows are added with the site's own NOTION_TOKEN. Give the seed its own integration to keep the site's read-only.");
  }
  const client = notionWith(token);
  const source = await findDataSource(client, databaseId);
  const { properties } = await describeDataSource(client, source.id);
  const schema = schemaOf(properties);
  const report = await seedCopy(client, {
    dataSourceId: source.id,
    schema,
    held: await heldSlots(client, source.id, schema),
    status: publishedStatus(properties),
    dryRun,
    onCreate: (key, done, of) => console.log(`  + ${key}  (${done}/${of})`),
  });

  if (dryRun) list("Would add", report.missing.map(([key]) => key), "slots with no row yet");
  else console.log(`\nAdded ${report.created.length} row${report.created.length === 1 ? "" : "s"}.`);
  list("Edited in Notion", report.edited, "ticked rows whose words differ from the code's; the site shows Notion's");
  list("Unticked", report.unticked, "the site shows the code's words for these, and leaves out a line that can go");
  list("Share pictures set", report.pictures, "");
  list("Rows that name no slot", report.unknown, "a typo in the Title, or a slot the site no longer has; the site ignores them");
  list("Slots with more than one row", report.duplicates, "the first ticked row wins; delete the others");
  list("Rows a Work or Art row stands over", report.held, "that row holds these words and the site shows its; these rows show nowhere and can be deleted");
  console.log(dryRun ? "\nDry run: nothing changed." : "\nDone.");
}
