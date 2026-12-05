/**
 * Prints each page's body as a Page row holds it (src/lib/notion/page-body.ts,
 * `pageBodyBlocks`): Notion's blocks, as JSON, written from the page's words,
 * which the site reads back to the same words. It talks to nothing, Notion
 * included.
 *
 *   npm run notion:page-body                         # every page, in the code's words
 *   npm run notion:page-body -- cv                   # one page
 *   npm run notion:page-body -- --copy copy.json     # Site Copy's words (slot → words) over the code's
 *
 * Prints `{ "cv": [blocks…], … }`. The blocks are for starting a Page row
 * whose page is empty: a body already written is hers, and is never written
 * over (CLAUDE.md). docs/site-copy.md, "A page's own row", has the whole story.
 */
import { readFileSync } from "node:fs"

import { resolveCopy, type SiteCopy } from "@/lib/copy/slots"
import { makeT } from "@/lib/copy/words"
import { calmDashes } from "@/lib/notion/dashes"
import { PAGE_SLUGS, isPageSlug, pageBodyBlocks, pageSlots } from "@/lib/notion/page-body"

const args = process.argv.slice(2)
const at = args.indexOf("--copy")
const copyFile = at >= 0 ? args[at + 1] : undefined
const asked = args.filter((arg, i) => !arg.startsWith("--") && !(at >= 0 && i === at + 1))

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

/** Site Copy from a file, as the site reads its rows: words by slot, no em dashes. */
function readCopy(file: string): SiteCopy {
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"))
  } catch (error) {
    fail(`Could not read ${file} as JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) fail(`${file} should hold an object of slot → words.`)
  const copy: SiteCopy = {}
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof value !== "string") fail(`${file}: the words of "${key}" should be text.`)
    copy[key] = calmDashes(value.trim())
  }
  return copy
}

if (at >= 0 && !copyFile) fail("--copy needs a file: npm run notion:page-body -- --copy copy.json")
const unknown = asked.filter((slug) => !isPageSlug(slug))
if (unknown.length) fail(`No page has a row of its own called ${unknown.join(", ")}. The pages are: ${PAGE_SLUGS.join(", ")}.`)

const copy = copyFile ? readCopy(copyFile) : {}
const slugs = asked.length ? asked.filter(isPageSlug) : [...PAGE_SLUGS]
const out = Object.fromEntries(slugs.map((slug) => [slug, pageBodyBlocks(slug, makeT(resolveCopy(copy, pageSlots(slug))))]))
console.log(JSON.stringify(out, null, 2))
