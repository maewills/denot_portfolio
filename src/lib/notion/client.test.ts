// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { startFakeNotion } from "../../../e2e/support/fake-notion.mts";

import { createRow, dataSourceId, describeDataSource, findDataSource, queryDataSource, type NotionClient } from "./client";

const status = (n: number) => Object.assign(new Error(`status ${n}`), { status: n });

/** A client that answers only what a test gives it. */
function fakeClient({
  databases = {},
  dataSources = new Set<string>(),
  children = {},
}: {
  databases?: Record<string, { id: string; name?: string }[]>;
  dataSources?: Set<string>;
  children?: Record<string, { id: string; type: string }[]>;
}) {
  const calls: string[] = [];
  const client = {
    databases: {
      retrieve: async ({ database_id }: { database_id: string }) => {
        calls.push(`database ${database_id}`);
        if (!databases[database_id]) throw status(404);
        return { data_sources: databases[database_id] };
      },
    },
    dataSources: {
      retrieve: async ({ data_source_id }: { data_source_id: string }) => {
        calls.push(`data source ${data_source_id}`);
        if (!dataSources.has(data_source_id)) throw status(404);
        return {};
      },
    },
    blocks: {
      children: {
        list: async ({ block_id }: { block_id: string }) => {
          calls.push(`children ${block_id}`);
          if (!children[block_id]) throw status(404);
          return { results: children[block_id], has_more: false, next_cursor: null };
        },
      },
    },
  };
  return { client: client as unknown as NotionClient, calls };
}

describe("findDataSource", () => {
  it("reads a database's first data source", async () => {
    const { client } = fakeClient({ databases: { db: [{ id: "ds1", name: "Denot content" }, { id: "ds2" }] } });
    expect(await findDataSource(client, "db")).toEqual({ id: "ds1", name: "Denot content", count: 2 });
  });

  it("takes a data source's own ID as it is", async () => {
    const { client } = fakeClient({ dataSources: new Set(["ds"]) });
    expect(await findDataSource(client, "ds")).toEqual({ id: "ds", count: 1, via: "data source" });
  });

  it("finds the database on a page whose link was pasted", async () => {
    const { client } = fakeClient({
      databases: { inner: [{ id: "ds-inner" }] },
      children: { page: [{ id: "p1", type: "paragraph" }, { id: "inner", type: "child_database" }] },
    });
    expect(await findDataSource(client, "page")).toMatchObject({ id: "ds-inner", via: "page" });
  });

  it("throws Notion's answer about the database when nothing fits", async () => {
    const { client } = fakeClient({ children: { nothing: [] } });
    await expect(findDataSource(client, "nothing")).rejects.toMatchObject({ status: 404 });
  });

  it("stops at once on a refusal that is not 'no such thing' (a bad token, a throttle)", async () => {
    for (const code of [401, 429]) {
      const calls: string[] = [];
      const client = {
        databases: {
          retrieve: async () => {
            calls.push("database");
            throw status(code);
          },
        },
        dataSources: { retrieve: async () => calls.push("data source") },
      } as unknown as NotionClient;
      await expect(findDataSource(client, "db")).rejects.toMatchObject({ status: code });
      expect(calls).toEqual(["database"]);
    }
  });
});

describe("the typed calls", () => {
  const asked: unknown[] = [];
  const client = {
    dataSources: {
      query: async (body: unknown) => (asked.push(["query", body]), { results: [], has_more: false, next_cursor: null }),
      retrieve: async (body: unknown) => (asked.push(["retrieve", body]), { properties: { Name: { type: "title" } }, description: [{ plain_text: "Hi" }] }),
    },
    pages: { create: async (body: unknown) => (asked.push(["create", body]), { id: "new" }) },
  } as unknown as NotionClient;

  it("query a data source, add a row and describe a source, each naming the source", async () => {
    asked.length = 0;
    expect(await queryDataSource(client, "ds", { page_size: 100, start_cursor: "c" })).toEqual({ results: [], has_more: false, next_cursor: null });
    await createRow(client, "ds", { Name: { title: [{ type: "text", text: { content: "k" } }] } });
    expect((await describeDataSource(client, "ds")).properties).toEqual({ Name: { type: "title" } });
    expect(asked).toEqual([
      ["query", { data_source_id: "ds", page_size: 100, start_cursor: "c" }],
      ["create", { parent: { type: "data_source_id", data_source_id: "ds" }, properties: { Name: { title: [{ type: "text", text: { content: "k" } }] } } }],
      ["retrieve", { data_source_id: "ds" }],
    ]);
  });

  it("each goes through the call it is handed, and gives the new row as a row", async () => {
    asked.length = 0;
    let through = 0;
    const call = <T,>(request: () => Promise<T>) => (through++, request());
    await queryDataSource(client, "ds", {}, call);
    expect((await createRow(client, "ds", {}, call)).id).toBe("new");
    await describeDataSource(client, "ds", call);
    expect(through).toBe(3);
    expect((asked as [string, unknown][]).map(([what]) => what)).toEqual(["query", "create", "retrieve"]);
  });
});

describe("dataSourceId", () => {
  it("is looked up once per database and Notion: the same database asked of another Notion is looked up there", async () => {
    const [first, second] = await Promise.all([startFakeNotion(), startFakeNotion()]);
    try {
      vi.stubEnv("NOTION_TOKEN", "ntn_test");
      vi.stubEnv("NOTION_DATABASE_ID", first.databaseId);
      vi.stubEnv("NOTION_API_BASE_URL", first.url);
      const id = await dataSourceId();
      expect(await dataSourceId()).toBe(id);
      expect(first.requests.filter((r) => r.startsWith("GET /v1/databases/"))).toHaveLength(1);

      vi.stubEnv("NOTION_API_BASE_URL", second.url);
      expect(await dataSourceId()).toBe(id);
      expect(second.requests.filter((r) => r.startsWith("GET /v1/databases/"))).toHaveLength(1);
    } finally {
      vi.unstubAllEnvs();
      await Promise.all([first.close(), second.close()]);
    }
  });
});
