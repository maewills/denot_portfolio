/**
 * Puts every Site Copy slot into the Notion database, with the code's words,
 * and reports what the database holds against the code (src/lib/copy/seed.ts).
 *
 *   npm run notion:seed-copy -- --dry-run   # say what would be added; change nothing
 *   npm run notion:seed-copy                # add a row for every slot that has none
 *
 * Reads NOTION_DATABASE_ID and a token from NOTION_SEED_TOKEN, else
 * NOTION_TOKEN. Adding rows needs an integration with "Insert content"; the
 * site's own integration only needs "Read content", so a separate token for
 * seeding keeps the site's read-only. Rows that exist are never changed.
 * docs/site-copy.md has the whole story.
 */
import { findDataSource, notionWith } from "@/lib/notion/client"
import { schemaOf } from "@/lib/notion/posts"
import { publishedStatus, seedCopy } from "@/lib/copy/seed"

const dryRun = process.argv.includes("--dry-run")
const token = process.env.NOTION_SEED_TOKEN?.trim() || process.env.NOTION_TOKEN?.trim()
const databaseId = process.env.NOTION_DATABASE_ID?.trim()

function list(title: string, keys: string[], hint: string) {
  if (!keys.length) return
  console.log(`\n${title} (${keys.length}): ${hint}`)
  for (const key of keys) console.log(`  ${key}`)
}

async function main() {
  if (!token || !databaseId) {
    console.error("Set NOTION_DATABASE_ID and NOTION_SEED_TOKEN (or NOTION_TOKEN). See docs/site-copy.md.")
    process.exit(1)
  }
  const client = notionWith(token)
  const source = await findDataSource(client, databaseId)
  const { properties } = (await client.dataSources.retrieve({ data_source_id: source.id })) as { properties?: Parameters<typeof publishedStatus>[0] }
  const schema = schemaOf(properties)
  const report = await seedCopy(client, {
    dataSourceId: source.id,
    schema,
    status: publishedStatus(properties),
    dryRun,
    onCreate: (key, done, of) => console.log(`  + ${key}  (${done}/${of})`),
  })

  if (dryRun) list("Would add", report.missing.map(([key]) => key), "slots with no row yet")
  else console.log(`\nAdded ${report.created.length} row${report.created.length === 1 ? "" : "s"}.`)
  list("Edited in Notion", report.edited, "ticked rows whose words differ from the code's; the site shows Notion's")
  list("Unticked", report.unticked, "the site shows the code's words for these, and leaves out a line that can go")
  list("Share pictures set", report.pictures, "")
  list("Rows that name no slot", report.unknown, "a typo in the Title, or a slot the site no longer has; the site ignores them")
  list("Slots with more than one row", report.duplicates, "the first ticked row wins; delete the others")
  console.log(dryRun ? "\nDry run: nothing changed." : "\nDone.")
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
