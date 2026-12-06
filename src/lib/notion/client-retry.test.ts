// @vitest-environment node
/**
 * The site's reads, through the official client (faked here), asked again
 * after a timeout (./retry.ts): the rows query, and a page body's blocks.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
  query: vi.fn(),
  list: vi.fn(),
}));
vi.mock("@notionhq/client", () => {
  class Client {
    databases = { retrieve: async () => ({ data_sources: [{ id: "source-1" }] }) };
    dataSources = { retrieve: async () => ({ properties: {} }), query: sdk.query };
    blocks = { children: { list: sdk.list }, retrieve: async () => ({}) };
    pages = { retrieve: async () => ({}) };
  }
  // as Next's bundler hands it over: the class on the module itself (./client.ts)
  return { Client, default: undefined };
});
// the waits between tries, run at once
vi.mock("./retry", async (actual) => {
  const real = await actual<typeof import("./retry")>();
  return { ...real, again: <T>(request: () => Promise<T>, options: object = {}) => real.again(request, { ...options, sleep: async () => {} }) };
});

const timeout = () => Object.assign(new Error("Request to Notion API has timed out"), { code: "notionhq_client_request_timeout" });
const status = (n: number) => Object.assign(new Error(`status ${n}`), { status: n });

describe("the site's reads", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_DATABASE_ID", "1046f6ccb2c1826d8f6601b419bf949b");
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    sdk.query.mockReset();
    sdk.list.mockReset();
  });

  it("ask the rows again after a timeout, and after a server's failure the client leaves to a query", async () => {
    sdk.query.mockRejectedValueOnce(timeout()).mockRejectedValueOnce(status(503)).mockResolvedValueOnce({ results: [{ object: "page", id: "row-1" }], has_more: false, next_cursor: null });
    const { queryContent } = await import("./client");
    expect((await queryContent({ hasKind: true, titleProperty: "Title" })).map((row) => row.id)).toEqual(["row-1"]);
    expect(sdk.query).toHaveBeenCalledTimes(3);
  });

  it("ask a page body's blocks again after a timeout, and give up after three tries", async () => {
    sdk.list.mockRejectedValueOnce(timeout()).mockResolvedValueOnce({ results: [], has_more: false, next_cursor: null });
    const { listChildren } = await import("./client");
    expect(await listChildren("page-1")).toEqual({ results: [], has_more: false, next_cursor: null });
    sdk.list.mockReset().mockRejectedValue(timeout());
    await expect(listChildren("page-1")).rejects.toMatchObject({ code: "notionhq_client_request_timeout" });
    expect(sdk.list).toHaveBeenCalledTimes(3);
  });

  it("never ask again after a refusal", async () => {
    sdk.query.mockRejectedValue(status(401));
    const { queryContent } = await import("./client");
    await expect(queryContent({ hasKind: true, titleProperty: "Title" })).rejects.toMatchObject({ status: 401 });
    expect(sdk.query).toHaveBeenCalledTimes(1);
  });
});
