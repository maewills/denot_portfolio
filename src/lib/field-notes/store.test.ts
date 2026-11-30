// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Next's cache, as a pass-through: each call reads Notion, as a cache miss would. */
vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));

const client = vi.hoisted(() => ({
  describeDatabase: vi.fn(),
  queryContent: vi.fn(),
  listChildren: vi.fn(),
}));
vi.mock("@/lib/notion/client", () => client);

const row = (id: string, kind: string, title: string, text = "") => ({
  object: "page",
  id,
  created_time: "2026-10-01T00:00:00.000Z",
  last_edited_time: "2026-11-27T10:00:00.000Z",
  properties: {
    Title: { type: "title", title: [{ plain_text: title }] },
    Kind: { type: "select", select: { name: kind } },
    Published: { type: "checkbox", checkbox: true },
    Text: { type: "rich_text", rich_text: text ? [{ plain_text: text }] : [] },
  },
});

async function load() {
  vi.resetModules();
  return import("./store");
}

describe("getFieldNotes", () => {
  beforeEach(() => {
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_DATABASE_ID", "1046f6ccb2c1826d8f6601b419bf949b");
    client.describeDatabase.mockResolvedValue({ schema: { hasKind: true, titleProperty: "Title" }, description: "Denot content" });
    client.queryContent.mockResolvedValue([row("a", "Post", "A note"), row("c", "Site Copy", "field-notes.intro", "From Notion.")]);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is empty, with its own words, and asks Notion nothing when Notion is not connected", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    const { getFieldNotes, DEFAULT_COPY } = await load();
    expect(await getFieldNotes()).toEqual({ notes: [], people: [], copy: DEFAULT_COPY });
    expect(client.queryContent).not.toHaveBeenCalled();
  });

  it("reads the notes, and Notion's words where it has them", async () => {
    const { getFieldNotes, DEFAULT_COPY } = await load();
    const data = await getFieldNotes();
    expect(data.notes.map((n) => n.title)).toEqual(["A note"]);
    expect(data.copy).toEqual({ intro: "From Notion.", empty: DEFAULT_COPY.empty });
  });

  it("uses a notes-only database's description as the intro", async () => {
    client.describeDatabase.mockResolvedValue({ schema: { hasKind: false, titleProperty: "Name" }, description: "Notes, from the shed." });
    client.queryContent.mockResolvedValue([]);
    const { getFieldNotes } = await load();
    expect((await getFieldNotes()).copy.intro).toBe("Notes, from the shed.");
  });

  it("serves the last good notes when Notion fails, and passes Next's own signals through", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getFieldNotes } = await load();
    // React's cache() only dedupes inside a render; here each call reads afresh
    expect((await getFieldNotes()).notes).toHaveLength(1);
    client.queryContent.mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }));
    expect((await getFieldNotes()).notes).toHaveLength(1);
    expect(error).toHaveBeenCalled();
    const signal = Object.assign(new Error("bail"), { digest: "DYNAMIC_SERVER_USAGE" });
    client.queryContent.mockRejectedValueOnce(signal);
    await expect(getFieldNotes()).rejects.toBe(signal);
  });

  it("is empty, not broken, when Notion fails before it ever answered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryContent.mockRejectedValue(new Error("down"));
    const { getFieldNotes } = await load();
    expect((await getFieldNotes()).notes).toEqual([]);
  });
});
