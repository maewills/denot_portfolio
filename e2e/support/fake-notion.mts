/**
 * A stand-in for api.notion.com holding a small "Denot content" database,
 * shaped exactly as Notion's 2025-09-03 API answers: a database with one data
 * source, a query that filters and pages, block children in pages, and files
 * with expiring addresses.
 *
 * For the end-to-end tests (playwright.config.ts starts it) and for working
 * on Field Notes without a Notion account:
 *
 *     node e2e/support/fake-notion.mts            # listens on 3199
 *     NOTION_TOKEN=fake NOTION_DATABASE_ID=<printed id> \
 *       NOTION_API_BASE_URL=http://127.0.0.1:3199 \
 *       BANDCAMP_STAND_IN=http://127.0.0.1:3199/bandcamp npm run dev
 *
 * Plain Node (type stripping), so only erasable TypeScript here.
 */
import { createServer, type IncomingMessage, type Server } from "node:http";

import { bandcampPage, FAKE_DATA_SOURCE_ID, FAKE_DATABASE_ID, fixture, picture, type FakeBlock, type FakePage } from "./fake-notion-data.mts";

export { FAKE_DATABASE_ID };

type Condition = {
  property?: string;
  checkbox?: { equals?: boolean };
  select?: { equals?: string };
  title?: { starts_with?: string };
  and?: Condition[];
  or?: Condition[];
};

const json = (status: number, body: unknown) => ({ status, body: JSON.stringify(body), type: "application/json" });
const notFound = () => json(404, { object: "error", status: 404, code: "object_not_found", message: "Could not find it." });

/** Whether a page meets a query's filter, as Notion reads one. */
export function holds(page: FakePage, c: Condition | undefined): boolean {
  if (!c) return true;
  if (c.and) return c.and.every((d) => holds(page, d));
  if (c.or) return c.or.some((d) => holds(page, d));
  const value = page.properties[c.property ?? ""] as
    | { checkbox?: boolean; select?: { name?: string } | null; title?: { plain_text?: string }[] }
    | undefined;
  if (!value) throw Object.assign(new Error(`Could not find property with name or id: ${c.property}`), { status: 400 });
  if (c.checkbox) return value.checkbox === c.checkbox.equals;
  if (c.select) return value.select?.name === c.select.equals;
  if (c.title) return (value.title ?? []).map((r) => r.plain_text ?? "").join("").startsWith(c.title.starts_with ?? "");
  return true;
}

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolve) => {
    let s = "";
    req.on("data", (c) => (s += c));
    req.on("end", () => resolve(s));
  });

export type FakeNotion = {
  url: string;
  databaseId: string;
  server: Server;
  requests: string[];
  /** Upload a new cover to a page, as an editor would: Notion gives it a new path. */
  replaceCover: (pageId: string, fileName: string) => void;
  /** Take a page's cover away, as an editor would. */
  removeCover: (pageId: string) => void;
  close: () => Promise<void>;
};

export async function startFakeNotion({ port = 0, pageSize }: { port?: number; pageSize?: number } = {}): Promise<FakeNotion> {
  const requests: string[] = [];
  let base = "";
  let data: ReturnType<typeof fixture> | null = null;
  const db = () => (data ??= fixture(base));

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://fake");
    requests.push(`${req.method} ${url.pathname}`);
    const send = (r: { status: number; body: string | Buffer; type: string }) => {
      res.writeHead(r.status, { "Content-Type": r.type });
      res.end(r.body);
    };

    // the files: Notion's addresses carry a signature and expire; these
    // answer whatever the query, as long as the name is one of the pictures
    if (url.pathname.startsWith("/files/")) {
      // a file host that is refusing or failing: /files/status/503 answers 503
      const failing = url.pathname.match(/^\/files\/status\/(\d{3})$/);
      if (failing) return send({ status: Number(failing[1]), body: "", type: "text/plain" });
      const made = await picture(url.pathname.slice("/files/".length));
      return made ? send({ status: 200, body: made.bytes, type: made.type }) : send(notFound());
    }

    // a stand-in Bandcamp (BANDCAMP_STAND_IN=<this>/bandcamp): a track's page
    // at /bandcamp/<host>/track/<name>, its cover among the files above
    if (url.pathname.startsWith("/bandcamp/")) {
      const page = bandcampPage(url.pathname.slice("/bandcamp/".length), base || `http://${req.headers.host}`);
      return send({ status: page.status, body: page.body, type: "text/html; charset=utf-8" });
    }

    if (!req.headers.authorization?.startsWith("Bearer ") || !req.headers["notion-version"]) {
      return send(json(401, { object: "error", status: 401, code: "unauthorized", message: "API token is invalid." }));
    }

    const m = (re: RegExp) => url.pathname.match(re);
    const bare = (id: string) => id.replace(/-/g, "");
    let match: RegExpMatchArray | null;

    if ((match = m(/^\/v1\/databases\/([^/]+)$/)) && req.method === "GET") {
      if (bare(match[1]) !== bare(FAKE_DATABASE_ID)) return send(notFound());
      return send(json(200, { object: "database", id: FAKE_DATABASE_ID, title: [], data_sources: [{ id: FAKE_DATA_SOURCE_ID, name: "Denot content" }] }));
    }

    if ((match = m(/^\/v1\/data_sources\/([^/]+)$/)) && req.method === "GET") {
      if (bare(match[1]) !== bare(FAKE_DATA_SOURCE_ID)) return send(notFound());
      return send(json(200, { object: "data_source", id: FAKE_DATA_SOURCE_ID, description: [], properties: db().schema }));
    }

    if ((match = m(/^\/v1\/data_sources\/([^/]+)\/query$/)) && req.method === "POST") {
      const query = JSON.parse((await readBody(req)) || "{}") as { start_cursor?: string; page_size?: number; filter?: Condition };
      let results: FakePage[];
      try {
        results = db().pages.filter((p) => holds(p, query.filter));
      } catch (error) {
        return send(json(400, { object: "error", status: 400, code: "validation_error", message: (error as Error).message }));
      }
      const size = Math.min(pageSize ?? query.page_size ?? 100, 100);
      const start = query.start_cursor ? Number(query.start_cursor) : 0;
      const more = start + size < results.length;
      return send(json(200, { object: "list", results: results.slice(start, start + size), has_more: more, next_cursor: more ? String(start + size) : null }));
    }

    if ((match = m(/^\/v1\/blocks\/([^/]+)\/children$/)) && req.method === "GET") {
      const children = db().children[bare(match[1])];
      if (!children) return send(notFound());
      const size = Math.min(pageSize ?? Number(url.searchParams.get("page_size") ?? 100), 100);
      const start = Number(url.searchParams.get("start_cursor") ?? 0);
      const more = start + size < children.length;
      return send(json(200, { object: "list", results: children.slice(start, start + size), has_more: more, next_cursor: more ? String(start + size) : null }));
    }

    if ((match = m(/^\/v1\/blocks\/([^/]+)$/)) && req.method === "GET") {
      const block: FakeBlock | undefined = db().blocks[bare(match[1])];
      return block ? send(json(200, block)) : send(notFound());
    }

    // a new row, as `npm run notion:seed-copy` makes them: typed as the schema says
    if (url.pathname === "/v1/pages" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}") as { parent?: { data_source_id?: string }; properties?: Record<string, Record<string, unknown>> };
      if (bare(body.parent?.data_source_id ?? "") !== bare(FAKE_DATA_SOURCE_ID)) return send(notFound());
      const schema = db().schema as Record<string, { type: string }>;
      const runs = (value: unknown) => ((value ?? []) as { text?: { content?: string } }[]).map((r) => ({ type: "text", text: { content: r.text?.content ?? "" }, plain_text: r.text?.content ?? "" }));
      const properties: Record<string, unknown> = {};
      for (const [name, { type }] of Object.entries(schema)) {
        const given = body.properties?.[name];
        if (given && !(type in given)) return send(json(400, { object: "error", status: 400, code: "validation_error", message: `${name} is expected to be ${type}.` }));
        properties[name] =
          type === "title" || type === "rich_text" ? { type, [type]: runs(given?.[type]) }
          : type === "checkbox" ? { type, checkbox: Boolean(given?.checkbox) }
          : type === "select" ? { type, select: (given?.select as object | undefined) ?? null }
          : type === "multi_select" ? { type, multi_select: (given?.multi_select as object[] | undefined) ?? [] }
          : type === "files" ? { type, files: [] }
          : { type, [type]: given?.[type] ?? null };
      }
      const now = new Date().toISOString();
      const page: FakePage = { object: "page", id: crypto.randomUUID(), created_time: now, last_edited_time: now, in_trash: false, archived: false, icon: null, cover: null, properties };
      db().pages.push(page);
      db().children[bare(page.id)] = [];
      return send(json(200, page));
    }

    if ((match = m(/^\/v1\/pages\/([^/]+)$/)) && req.method === "GET") {
      const page = db().pages.find((p) => bare(p.id) === bare(match![1]));
      return page ? send(json(200, page)) : send(notFound());
    }

    return send(json(404, { object: "error", status: 404, code: "invalid_request_url" }));
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  const address = server.address();
  base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : port}`;
  return {
    url: base,
    databaseId: FAKE_DATABASE_ID,
    server,
    requests,
    replaceCover: (pageId, fileName) => {
      const page = db().pages.find((p) => p.id === pageId);
      if (!page) throw new Error(`no page ${pageId}`);
      page.cover = { type: "file", file: { url: `${base}/files/${fileName}?X-Amz-Signature=new`, expiry_time: new Date(Date.now() + 3600_000).toISOString() } };
    },
    removeCover: (pageId) => {
      const page = db().pages.find((p) => p.id === pageId);
      if (!page) throw new Error(`no page ${pageId}`);
      page.cover = null;
    },
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

// run on its own: `node e2e/support/fake-notion.mts [port]`
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.argv[2] ?? process.env.FAKE_NOTION_PORT ?? 3199);
  startFakeNotion({ port }).then((fake) => {
    console.log(`[fake-notion] ${fake.url}  NOTION_DATABASE_ID=${fake.databaseId}`);
  });
}
