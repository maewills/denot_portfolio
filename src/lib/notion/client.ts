/**
 * The one way the site talks to Notion. Every request goes through the
 * limiter below (three at a time across the server instance), and the
 * official client retries a 429 after the delay Notion asks for. Every read
 * is asked again after a timeout or a passing server failure (./retry.ts). Rows and
 * blocks come back as Notion holds them: a note keeps its author's dashes.
 * Only the site's own words lose theirs (./dashes.ts).
 *
 * Two groups, kept apart below:
 * - **With a client you hold** (`notionWith` makes one; `queryDataSource`,
 *   `childrenOf`, `createRow`, `describeDataSource`, `findDataSource` ask it): each takes
 *   the client it asks first and, last, an optional `call` that every
 *   request goes through (the site hands in its limiter); without one, each
 *   request goes at once. The scripts and the tests use these, with a client
 *   of their own; each answer is Notion's as it is, read as the shape the
 *   site writes for it.
 * - **The site's** (`retrieveDataSource`, `queryRows`, `listChildren`,
 *   `retrieveBlock`, `retrievePage`): the one client for NOTION_TOKEN, every
 *   request through the limiter, each answer read into what the site uses.
 *
 * No Next imports: tests hand it a fake client.
 */
import * as sdk from "@notionhq/client";
import type { CreatePageParameters, QueryDataSourceParameters } from "@notionhq/client";

import { notionApiBaseUrl, notionDatabaseId, notionErrorFields, notionToken } from "./config";
import { limiter } from "./limit";
import { SERVER, withRetry } from "./retry";
import { isPageRow } from "./properties";
import type { BlockLike } from "./payloads";
import type { NotionRow, Paginated, RichRun } from "./types";
import { logFor } from "@/lib/log/log";

const log = logFor("notion");

/**
 * The SDK's `Client`. The package is CommonJS and defines its exports through
 * getters Node's ES module loader cannot see, so under plain Node the class is
 * on the module object, `default`; Next's bundler hands over the exports
 * directly. Either way, one class.
 */
const { Client } = ((sdk as unknown as { default?: typeof sdk }).default ?? sdk) as typeof sdk;
export type NotionClient = InstanceType<typeof Client>;

/** The API version the site is written against: data sources, not databases.query. */
export const NOTION_VERSION = "2025-09-03";

/** How a request is made: at once (`immediately`), or through the site's
 *  rate limiter (`limited`). */
export type Call = <T>(request: () => Promise<T>) => Promise<T>;

/** Each request at once: the default `call`. */
const immediately: Call = (request) => request();

/** A data source query without its id: filter, sorts, cursor, page size. */
export type RowQuery = Omit<QueryDataSourceParameters, "data_source_id">;

/** A new row's properties, as Notion takes them. */
export type RowProperties = CreatePageParameters["properties"];

/**
 * Notion's answer read as the shape the site writes for it (NotionRow,
 * Paginated, a data source's description). The SDK types each answer as a
 * union of full and partial objects the site does not narrow field by field:
 * this is the one place an answer's type is set aside, and every reader of
 * those shapes treats each field as possibly missing.
 */
function readAs<T>(answer: object): T {
  return answer as T;
}

// ---------------------------------------------------------------- with a client you hold

/** Every row a query's pages hold, a hundred to a request: `body` gives the
 *  query for each page's cursor. Pages are asked for one after another, never
 *  in parallel: Notion allows about three requests a second per integration. */
export async function everyRow<B>(query: (body: B) => Promise<Paginated>, body: (cursor?: string) => B): Promise<NotionRow[]> {
  const rows: NotionRow[] = [];
  let cursor: string | undefined;
  do {
    const page = await query(body(cursor));
    rows.push(...page.results.filter(isPageRow));
    cursor = page.has_more && page.next_cursor ? page.next_cursor : undefined;
  } while (cursor);
  return rows;
}


/** One page of a data source's rows, as Notion gives them. */
export async function queryDataSource(client: NotionClient, dataSourceId: string, query: RowQuery, call: Call = immediately): Promise<Paginated> {
  return readAs<Paginated>(await call(() => client.dataSources.query({ data_source_id: dataSourceId, ...query })));
}

/** One page of a block's children, as written, asked of a client you hold:
 *  a `ListChildren` for it is `(id, cursor) => childrenOf(client, id, cursor)`. */
export async function childrenOf(client: NotionClient, blockId: string, cursor?: string, call: Call = immediately): Promise<Paginated> {
  return readAs<Paginated>(await call(() => client.blocks.children.list({ block_id: blockId, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) })));
}

/** A new row in a data source: the page Notion made, as a query gives its rows. */
export async function createRow(client: NotionClient, dataSourceId: string, properties: RowProperties, call: Call = immediately): Promise<NotionRow> {
  return readAs<NotionRow>(await call(() => client.pages.create({ parent: { type: "data_source_id", data_source_id: dataSourceId }, properties })));
}

/** A data source's properties, by name, and its description, as Notion
 *  describes them: the description as Notion's runs of text. The site's
 *  `retrieveDataSource` gives it as words. */
export async function describeDataSource(
  client: NotionClient,
  dataSourceId: string,
  call: Call = immediately,
): Promise<{ properties?: DataSourceProperties; description?: RichRun[] }> {
  return readAs<{ properties?: DataSourceProperties; description?: RichRun[] }>(await call(() => client.dataSources.retrieve({ data_source_id: dataSourceId })));
}

/** A client for a token. */
export function notionWith(token: string | undefined): NotionClient {
  const baseUrl = notionApiBaseUrl();
  return new Client({
    auth: token,
    notionVersion: NOTION_VERSION,
    timeoutMs: 15_000,
    retry: { maxRetries: 4, initialRetryDelayMs: 400, maxRetryDelayMs: 10_000 },
    ...(baseUrl ? { baseUrl } : {}),
  });
}

/** Notion's answer for an ID that names something else, or nothing it shares. */
const notThis = (error: unknown) => [400, 404].includes(notionErrorFields(error).status ?? 0);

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
  call: Call = immediately,
): Promise<{ id: string; name?: string; count: number; via?: "data source" | "page" }> {
  const fromDatabase = async (id: string) => {
    const database = readAs<{ data_sources?: { id: string; name?: string }[] }>(await call(() => notionClient.databases.retrieve({ database_id: id })));
    const sources = database.data_sources ?? [];
    if (!sources.length) throw new Error("the database has no data source");
    return { id: sources[0].id, name: sources[0].name, count: sources.length };
  };

  let first: unknown;
  try {
    return await fromDatabase(databaseId);
  } catch (error) {
    if (!notThis(error)) throw error;
    first = error;
  }
  try {
    await call(() => notionClient.dataSources.retrieve({ data_source_id: databaseId }));
    return { id: databaseId, count: 1, via: "data source" };
  } catch (error) {
    if (!notThis(error)) throw error;
  }
  const inside = await databaseOnPage(notionClient, databaseId, call).catch((error) => {
    if (!notThis(error)) throw error;
    return undefined;
  });
  if (!inside) throw first;
  return { ...(await fromDatabase(inside)), via: "page" };
}

/** The first database among a page's own blocks, if it has one. */
async function databaseOnPage(notionClient: NotionClient, pageId: string, call: Call): Promise<string | undefined> {
  let cursor: string | undefined;
  do {
    const page = readAs<Paginated>(
      await call(() => notionClient.blocks.children.list({ block_id: pageId, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) })),
    );
    const database = (page.results as { id: string; type?: string }[]).find((block) => block.type === "child_database");
    if (database) return database.id;
    cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return undefined;
}

// ---------------------------------------------------------------- the site's

const limit = limiter(3);

/** The site's way to Notion: every request through the rate limiter, each
 *  read asked again after a timeout or a passing gateway failure, giving its
 *  place in the limiter back while it waits (./retry.ts). */
const limited: Call = (request) => withRetry(() => limit(request));

/** As `limited`, for a query: a POST, which the client never retries after a
 *  500 or 503, so those are asked again too. */
const limitedQuery: Call = (request) => withRetry(() => limit(request), { also: SERVER });

let client: NotionClient | null = null;
let clientKey = "";

/** Which Notion the site is talking to: the token and the address it asks. */
const connectionKey = () => `${notionToken() ?? ""}|${notionApiBaseUrl() ?? ""}`;

/** The site's client: one per token and address, made on first use. */
export function notion(): NotionClient {
  const key = connectionKey();
  if (!client || key !== clientKey) {
    client = notionWith(notionToken());
    clientKey = key;
  }
  return client;
}

let dataSource: { key: string; id: string } | null = null;

/** The data source behind NOTION_DATABASE_ID (findDataSource), looked up
 *  once per database and connection: the same ID asked of another Notion
 *  (another token, the stand-in) is looked up afresh, as the client is. */
export async function dataSourceId(): Promise<string> {
  const databaseId = notionDatabaseId();
  if (!databaseId) throw new Error("NOTION_DATABASE_ID is not set");
  const key = `${connectionKey()}|${databaseId}`;
  if (dataSource?.key === key) return dataSource.id;
  const found = await findDataSource(notion(), databaseId, limited);
  if (found.count > 1) log.warn(`the database has ${found.count} data sources; the site reads the first, "${found.name ?? found.id}"`);
  if (found.via === "page") log.info("NOTION_DATABASE_ID is a page; the site reads the database on it");
  dataSource = { key, id: found.id };
  return found.id;
}

/** A database's properties, by name, as Notion describes them. */
export type DataSourceProperties = Record<string, { type?: string } | undefined>;

/**
 * The database as Notion describes it: its properties and its description's
 * words, as written. One request to the data source.
 */
export async function retrieveDataSource(): Promise<{ properties: DataSourceProperties; description: string }> {
  const id = await dataSourceId();
  const source = await describeDataSource(notion(), id, limited);
  return { properties: source.properties ?? {}, description: (source.description ?? []).map((r) => r.plain_text ?? "").join("").trim() };
}

/** Every row a query matches, a hundred to a request, in order. A query
 *  is a POST, so the client never retries its 500 or 503: asked again here. */
export async function queryRows(query: (cursor?: string) => RowQuery): Promise<NotionRow[]> {
  const id = await dataSourceId();
  return everyRow((body) => queryDataSource(notion(), id, body, limitedQuery), query);
}

/** One page of a block's children, as written. */
export async function listChildren(blockId: string, cursor?: string): Promise<Paginated> {
  return readAs<Paginated>(
    await limited(() =>
      notion().blocks.children.list({
        block_id: blockId,
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      }),
    ),
  );
}

/** One block, as written: its type, and what it holds under that type's
 *  name (an image block's `image`, read with ./payloads.ts). */
export async function retrieveBlock(blockId: string): Promise<BlockLike> {
  return readAs<BlockLike>(await limited(() => notion().blocks.retrieve({ block_id: blockId })));
}

/** One page, as a query gives its rows. */
export async function retrievePage(pageId: string): Promise<NotionRow> {
  return readAs<NotionRow>(await limited(() => notion().pages.retrieve({ page_id: pageId })));
}
