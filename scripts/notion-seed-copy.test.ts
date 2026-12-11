// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** `fail` throws where the script would stop. */
vi.mock("./run", () => ({
  fail: (message: string) => {
    throw new Error(`fail: ${message}`);
  },
}));

const notion = vi.hoisted(() => ({
  notionWith: vi.fn((token: string) => ({ token })),
  findDataSource: vi.fn(async () => ({ id: "source-1" })),
  describeDataSource: vi.fn(async () => ({ properties: { Status: { type: "status", status: { options: [{ name: "Draft" }, { name: "Published" }] } } } })),
}));
vi.mock("@/lib/notion/client", () => notion);

const rows = vi.hoisted(() => ({ schemaOf: vi.fn(() => ({ titleProperty: "Title", hasKind: true })) }));
vi.mock("@/lib/notion/rows", () => rows);

const held = vi.hoisted(() => ({ heldSlots: vi.fn(async () => new Set(["art.section.etsy.title"])) }));
vi.mock("@/lib/pages/held-slots", () => held);

type Options = { held: Set<string>;  dryRun: boolean; dataSourceId: string; status?: string; onCreate?: (key: string, done: number, of: number) => void };
const seed = vi.hoisted(() => ({ seedCopy: vi.fn() }));
vi.mock("@/lib/copy/seed", async (original) => ({ ...(await original<object>()), seedCopy: seed.seedCopy }));

const report = (extra: Record<string, unknown> = {}) => ({ missing: [], created: [], edited: [], unticked: [], pictures: [], unknown: [], duplicates: [], held: [], ...extra });

let said: string[];

/** Load the script, then run it with `args`. */
async function start(...args: string[]) {
  process.argv = ["node", "notion-seed-copy.ts", ...args];
  await (await import("./notion-seed-copy")).main();
  return said.join("\n");
}

const DB = "1f16c0de-0000-4000-8000-00000000abcd";

const argv = process.argv;
beforeEach(() => {
  vi.resetModules();
  seed.seedCopy.mockReset();
  notion.notionWith.mockClear();
  said = [];
  vi.spyOn(console, "log").mockImplementation((line: string) => void said.push(line));
  vi.stubEnv("NOTION_DATABASE_ID", DB);
  vi.stubEnv("NOTION_TOKEN", "site-token");
  vi.stubEnv("NOTION_SEED_TOKEN", "");
});

afterEach(() => {
  process.argv = argv;
  vi.unstubAllEnvs();
});

describe("npm run notion:seed-copy", () => {
  it("stops, saying what to set, without a database or a token", async () => {
    vi.stubEnv("NOTION_DATABASE_ID", " ");
    await expect(start()).rejects.toThrow("fail: Set NOTION_DATABASE_ID and NOTION_SEED_TOKEN (or NOTION_TOKEN)");
    vi.stubEnv("NOTION_DATABASE_ID", DB);
    vi.stubEnv("NOTION_TOKEN", "");
    await expect(start()).rejects.toThrow("fail: Set NOTION_DATABASE_ID");
    expect(seed.seedCopy).not.toHaveBeenCalled();
  });

  it("seeds with the seeding token over the site's, into the database's data source, Published as its status", async () => {
    vi.stubEnv("NOTION_SEED_TOKEN", " seed-token ");
    seed.seedCopy.mockResolvedValue(report({ created: ["a", "b"] }));
    const out = await start();
    expect(notion.notionWith).toHaveBeenCalledWith("seed-token");
    expect(notion.findDataSource).toHaveBeenCalledWith({ token: "seed-token" }, DB);
    const [client, options] = seed.seedCopy.mock.calls[0] as [unknown, Options];
    expect(client).toEqual({ token: "seed-token" });
    expect(options).toMatchObject({ dataSourceId: "source-1", status: "Published", dryRun: false, schema: { titleProperty: "Title" } });
    // the slots the Work and Art rows fill, read with the same client from the same data source
    expect(held.heldSlots).toHaveBeenCalledWith({ token: "seed-token" }, "source-1", { titleProperty: "Title", hasKind: true });
    expect(options.held).toEqual(new Set(["art.section.etsy.title"]));
    expect(out).toContain("Added 2 rows.");
    expect(out).toContain("Done.");
  });

  it("reads the token and database as the site does: a pasted Bearer and quotes dropped, the ID taken from the database's link", async () => {
    vi.stubEnv("NOTION_SEED_TOKEN", ' "Bearer seed-token\u200B" ');
    vi.stubEnv("NOTION_DATABASE_ID", "https://www.notion.so/team/Denot-content-1f16c0de00004000800000000000abcd?v=2a2b");
    seed.seedCopy.mockResolvedValue(report());
    await start();
    expect(notion.notionWith).toHaveBeenCalledWith("seed-token");
    expect(notion.findDataSource).toHaveBeenCalledWith({ token: "seed-token" }, DB);
  });

  it("stops when the database's link has no ID in it", async () => {
    vi.stubEnv("NOTION_DATABASE_ID", "https://www.notion.so/team/Denot-content");
    await expect(start()).rejects.toThrow("fail: Set NOTION_DATABASE_ID");
  });

  it("falls back to the site's token, and says one row in the singular", async () => {
    seed.seedCopy.mockResolvedValue(report({ created: ["a"] }));
    const out = await start();
    expect(notion.notionWith).toHaveBeenCalledWith("site-token");
    expect(out).toContain("Added 1 row.");
  });

  it("reports each row as it is made", async () => {
    seed.seedCopy.mockImplementation(async (_client: unknown, { onCreate }: Options) => {
      onCreate?.("home.title", 1, 2);
      onCreate?.("home.lede", 2, 2);
      return report({ created: ["home.title", "home.lede"] });
    });
    const out = await start();
    expect(said).toContain("  + home.title  (1/2)");
    expect(said).toContain("  + home.lede  (2/2)");
    expect(out).toContain("Added 2 rows.");
  });

  it("on a dry run, changes nothing and lists what it would add", async () => {
    seed.seedCopy.mockResolvedValue(report({ missing: [["home.title", "Hello"], ["home.lede", "Hi"]] }));
    const out = await start("--dry-run");
    expect((seed.seedCopy.mock.calls[0][1] as Options).dryRun).toBe(true);
    expect(out).toContain("Would add (2): slots with no row yet");
    expect(said).toContain("  home.title");
    expect(out).not.toContain("Added");
    expect(out).toContain("Dry run: nothing changed.");
  });

  it("lists rows edited in Notion, unticked, unknown and duplicated, and leaves out empty lists", async () => {
    seed.seedCopy.mockResolvedValue(report({ edited: ["cv.range"], unknown: ["cv.typo"], duplicates: ["home.title"] }));
    const out = await start();
    expect(out).toContain("Edited in Notion (1): ticked rows whose words differ from the code's; the site shows Notion's");
    expect(out).toContain("Rows that name no slot (1)");
    expect(out).toContain("Slots with more than one row (1): the first ticked row wins; delete the others");
    expect(out).not.toContain("Unticked");
    expect(out).not.toContain("Share pictures set");
    expect(out).not.toContain("stands over");
  });

  it("lists Site Copy rows on a slot a Work or Art row fills, as rows that show nowhere", async () => {
    seed.seedCopy.mockResolvedValue(report({ held: ["art.section.etsy.title", "book.project.starboard.name"] }));
    const out = await start();
    expect(out).toContain("Rows a Work or Art row stands over (2): that row holds these words and the site shows its; these rows show nowhere and can be deleted");
    expect(said).toContain("  art.section.etsy.title");
  });

  it("passes no status when the database has no Published option", async () => {
    notion.describeDataSource.mockResolvedValueOnce({ properties: {} } as never);
    seed.seedCopy.mockResolvedValue(report());
    await start();
    expect((seed.seedCopy.mock.calls[0][1] as Options).status).toBeUndefined();
  });
});
