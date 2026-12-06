/**
 * The one way the site talks to Notion. Every request goes through the
 * limiter below (three at a time across the server instance), and the
 * official client retries a 429 after the delay Notion asks for. Every read
 * is asked again after a timeout or a passing server failure (./retry.ts). Rows and
 * blocks come back as Notion holds them: a note keeps its author's dashes.
 * Only the site's own words lose theirs (./dashes.ts).
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/client.ts).
 *
 * No Next imports, so tests load it with a fake client.
 */
import * as sdk from "@notionhq/client"

import { notionApiBaseUrl, notionDatabaseId, notionToken } from "./config"
import { limiter } from "./limit"
import { again, SERVER } from "./retry"
import { everyRow } from "./properties"
import { calmDashes } from "./dashes"
import { contentQuery, schemaOf, type Schema } from "./posts"
import type { ChildrenPage } from "./blocks"
import type { NotionRow, RichRun, RowsPage } from "./types"

/**
 * The SDK's `Client`. The package is CommonJS and defines its exports through
 * getters Node's ES module loader cannot see, so under plain Node the class is
 * on the module object, `default`; Next's bundler hands over the exports
 * directly. Either way, one class.
 */
const { Client } = ((sdk as unknown as { default?: typeof sdk }).default ?? sdk) as typeof sdk
export type NotionClient = InstanceType<typeof Client>

/** The API version the site is written against: data sources, not databases.query. */
export const NOTION_VERSION = "2025-09-03"

const limit = limiter(3)

/** A read, through the limiter, asked again after a timeout or a passing
 *  failure (`also`: statuses the client retries for a GET but not a query),
 *  giving its place in the limiter back while it waits. */
const run = <T>(request: () => Promise<T>, also: readonly number[] = []): Promise<T> => again(() => limit(request), { also })

let client: NotionClient | null = null
let clientKey = ""

/** A client for a token. */
export function notionWith(token: string | undefined): NotionClient {
  const baseUrl = notionApiBaseUrl()
  return new Client({
    auth: token,
    notionVersion: NOTION_VERSION,
    timeoutMs: 15_000,
    retry: { maxRetries: 4, initialRetryDelayMs: 400, maxRetryDelayMs: 10_000 },
    ...(baseUrl ? { baseUrl } : {}),
  })
}

/** One client per token and address, made on first use. */
export function notion(): NotionClient {
  const key = `${notionToken() ?? ""}|${notionApiBaseUrl() ?? ""}`
  if (!client || key !== clientKey) {
    client = notionWith(notionToken())
    clientKey = key
  }
  return client
}

/** Notion's answer for an ID that names something else, or nothing it shares. */
const notThis = (error: unknown) => [400, 404].includes(Number((error as { status?: number }).status))

type Call = <T>(request: () => Promise<T>) => Promise<T>

/**
 * The data source behind NOTION_DATABASE_ID. Since Notion's 2025-09-03 API a
 * database holds one or more data sources and rows are queried from those;
 * the site reads the first. The ID may also be:
 *
 *  - a data source's own, taken as it is;
 *  - a page's, when the database sits in it: the first database among the
 *    page's blocks, so the link to the page the database lives on works too.
 *
 * When none of those fits, the first answer (the database's) is thrown, so
 * the error says what Notion said about the database. `call` wraps each
 * request (the site's limiter).
 */
export async function findDataSource(
  notionClient: NotionClient,
  databaseId: string,
  call: Call = (request) => request(),
): Promise<{ id: string; name?: string; count: number; via?: "data source" | "page" }> {
  const fromDatabase = async (id: string) => {
    const database = (await call(() => notionClient.databases.retrieve({ database_id: id }))) as {
      data_sources?: { id: string; name?: string }[]
    }
    const sources = database.data_sources ?? []
    if (!sources.length) throw new Error("the database has no data source")
    return { id: sources[0].id, name: sources[0].name, count: sources.length }
  }

  let first: unknown
  try {
    return await fromDatabase(databaseId)
  } catch (error) {
    if (!notThis(error)) throw error
    first = error
  }
  try {
    await call(() => notionClient.dataSources.retrieve({ data_source_id: databaseId }))
    return { id: databaseId, count: 1, via: "data source" }
  } catch (error) {
    if (!notThis(error)) throw error
  }
  const inside = await databaseOnPage(notionClient, databaseId, call).catch((error) => {
    if (!notThis(error)) throw error
    return undefined
  })
  if (!inside) throw first
  return { ...(await fromDatabase(inside)), via: "page" }
}

/** The first database among a page's own blocks, if it has one. */
async function databaseOnPage(notionClient: NotionClient, pageId: string, call: Call): Promise<string | undefined> {
  let cursor: string | undefined
  do {
    const page = (await call(() =>
      notionClient.blocks.children.list({ block_id: pageId, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }),
    )) as unknown as ChildrenPage
    const database = (page.results as { id: string; type?: string }[]).find((block) => block.type === "child_database")
    if (database) return database.id
    cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined
  } while (cursor)
  return undefined
}

let dataSource: { databaseId: string; id: string } | null = null

/** The data source behind NOTION_DATABASE_ID (findDataSource), looked up
 *  once per database. */
export async function dataSourceId(): Promise<string> {
  const databaseId = notionDatabaseId()
  if (!databaseId) throw new Error("NOTION_DATABASE_ID is not set")
  if (dataSource?.databaseId === databaseId) return dataSource.id
  const found = await findDataSource(notion(), databaseId, run)
  if (found.count > 1) console.warn(`[notion] the database has ${found.count} data sources; the site reads the first, "${found.name ?? found.id}"`)
  if (found.via === "page") console.info("[notion] NOTION_DATABASE_ID is a page; the site reads the database on it")
  dataSource = { databaseId, id: found.id }
  return found.id
}

/**
 * What the query needs to know about the database (its Kind and title
 * property, `schemaOf`) and its description: one request to the data source.
 * The description is the Field Notes intro in a notes-only database, where
 * there is no Site Copy row to hold it.
 */
export async function describeDatabase(): Promise<{ schema: Schema; description: string }> {
  const id = await dataSourceId()
  const source = (await run(() => notion().dataSources.retrieve({ data_source_id: id }))) as {
    properties?: Record<string, { type?: string } | undefined>
    description?: RichRun[]
  }
  // the Field Notes intro: site copy, so no em dashes
  const description = calmDashes((source.description ?? []).map((r) => r.plain_text ?? "").join("").trim())
  return { schema: schemaOf(source.properties), description }
}

/** Every row Field Notes reads (contentQuery), a hundred to a request, in
 *  order. */
export async function queryContent(schema: Schema): Promise<NotionRow[]> {
  const id = await dataSourceId()
  const rows = await everyRow(
    // a query is a POST, so the client never retries its 500 or 503: asked again here
    (body) => run(() => notion().dataSources.query({ data_source_id: id, ...body } as never), SERVER) as unknown as Promise<RowsPage>,
    contentQuery(schema),
  )
  return rows
}

/** One page of a block's children, as written. */
export function listChildren(blockId: string, cursor?: string): Promise<ChildrenPage> {
  return run(
    () =>
      notion().blocks.children.list({
        block_id: blockId,
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      }) as unknown as Promise<ChildrenPage>,
  )
}

export function retrieveBlock(blockId: string): Promise<Record<string, unknown>> {
  return run(() => notion().blocks.retrieve({ block_id: blockId }) as unknown as Promise<Record<string, unknown>>)
}

export function retrievePage(pageId: string): Promise<NotionRow> {
  return run(() => notion().pages.retrieve({ page_id: pageId }) as unknown as Promise<NotionRow>)
}
