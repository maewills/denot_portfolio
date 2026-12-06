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

const row = (id: string, kind: string, title: string, text = "", slug = "", { edited = "2026-11-27T10:00:00.000Z", published = true } = {}) => ({
  object: "page",
  id,
  created_time: "2026-10-01T00:00:00.000Z",
  last_edited_time: edited,
  properties: {
    Title: { type: "title", title: [{ plain_text: title }] },
    Kind: { type: "select", select: { name: kind } },
    Published: { type: "checkbox", checkbox: published },
    Text: { type: "rich_text", rich_text: text ? [{ plain_text: text }] : [] },
    Slug: { type: "rich_text", rich_text: slug ? [{ plain_text: slug }] : [] },
  },
});

/** A block of a row's page body, as Notion lists it. */
const child = (id: string, type: string, text: string, edited?: string) => ({
  object: "block",
  id,
  type,
  has_children: false,
  ...(edited ? { last_edited_time: edited } : {}),
  [type]: { rich_text: [{ plain_text: text }] },
});

async function load() {
  vi.resetModules();
  return import("./store");
}

describe("getSiteContent", () => {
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

  it("is empty, so every slot shows the code's words, and asks Notion nothing when Notion is not connected", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    const { getSiteContent } = await load();
    expect(await getSiteContent()).toEqual({ notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {}, artOff: [] });
    expect(client.queryContent).not.toHaveBeenCalled();
  });

  it("reads the notes, and Notion's words for the slots it has", async () => {
    const { getSiteContent, getSiteCopy } = await load();
    const data = await getSiteContent();
    expect(data.notes.map((n) => n.title)).toEqual(["A note"]);
    expect(data.copy).toEqual({ "field-notes.intro": "From Notion." });
    expect(await getSiteCopy()).toEqual({ "field-notes.intro": "From Notion." });
  });

  it("lays a Page row's body over its page's slots, over their Site Copy rows, and never reads a row for a page the site lacks", async () => {
    client.queryContent.mockResolvedValue([
      row("c", "Site Copy", "cv.range", "From Site Copy."),
      row("c2", "Site Copy", "cv.earlier", "Earlier, from Site Copy."),
      row("p1", "Page", "CV", "", "cv"),
      row("p2", "Page", "Pricing", "", "pricing"),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({
      results: id === "p1" ? [child("b1", "heading_2", "What I do"), child("b2", "bulleted_list_item", "Only this"), child("b3", "paragraph", "From the body.")] : [],
      has_more: false,
      next_cursor: null,
    }));
    const { getSiteContent } = await load();
    const { copy } = await getSiteContent();
    expect(copy["cv.range"]).toBe("From the body.");
    expect(copy["cv.do.1"]).toBe("Only this");
    // the code's items past the body's last are blanked
    expect(copy["cv.do.2"]).toBe("");
    // a slot the body does not tell keeps its Site Copy row's words
    expect(copy["cv.earlier"]).toBe("Earlier, from Site Copy.");
    expect(client.listChildren.mock.calls.map(([id]) => id)).toEqual(["p1"]);
  });

  it("shows her Site Copy edits made after a Page row's body was written, and her body edits made after those, line by line", async () => {
    const WRITTEN = "2026-12-04T10:21:00.000Z"; // a body written for her from the site's words
    const HERS = "2026-12-05T18:01:00.000Z"; // her edits to the Site Copy rows
    const LATER = "2026-12-06T09:00:00.000Z"; // a line she then rewrote in the body
    const body = [
      child("b1", "heading_2", "Hero", WRITTEN),
      child("b2", "paragraph", "Prehead: Once upon a time,", WRITTEN),
      child("b3", "paragraph", "The hero's words as the body has them.", WRITTEN),
      child("b4", "heading_2", "About", WRITTEN),
      child("b5", "paragraph", "Title: A London based one-person studio", WRITTEN),
      child("b6", "paragraph", "The first paragraph, rewritten in the body.", LATER),
      child("b7", "paragraph", "The second paragraph.", WRITTEN),
      child("b8", "paragraph", "The third paragraph.", WRITTEN),
    ];
    client.queryContent.mockResolvedValue([
      row("c1", "Site Copy", "hero.prehead", "ONCE UPON A TIME", "", { edited: HERS }),
      row("c2", "Site Copy", "about.title", "A London based design studio", "", { edited: HERS }),
      row("c3", "Site Copy", "about.body.1", "Her row's first paragraph.", "", { edited: HERS }),
      row("c4", "Site Copy", "about.body.3", "The second and third, merged.", "", { edited: HERS }),
      row("c5", "Site Copy", "about.body.2", "The second paragraph.", "", { edited: HERS, published: false }),
      row("p1", "Page", "Home", "", "home", { edited: LATER }),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({ results: id === "p1" ? body : [], has_more: false, next_cursor: null }));
    const { getSiteContent } = await load();
    const { copy } = await getSiteContent();
    expect(copy["hero.prehead"]).toBe("ONCE UPON A TIME");
    expect(copy["about.title"]).toBe("A London based design studio");
    expect(copy["about.body.3"]).toBe("The second and third, merged.");
    // unticked since the body was written: the line comes off the page
    expect(copy["about.body.2"]).toBe("");
    // rewritten in the body after her row: the body's
    expect(copy["about.body.1"]).toBe("The first paragraph, rewritten in the body.");
    // no row of its own: the body's
    expect(copy["hero.body"]).toBe("The hero's words as the body has them.");
    // the edit times stay inside: the site reads words
    expect(await getSiteContent()).not.toHaveProperty("copyEdited");
  });

  it("uses a notes-only database's description as Field Notes' intro", async () => {
    client.describeDatabase.mockResolvedValue({ schema: { hasKind: false, titleProperty: "Name" }, description: "Notes, from the shed." });
    client.queryContent.mockResolvedValue([]);
    const { getSiteContent } = await load();
    expect((await getSiteContent()).copy["field-notes.intro"]).toBe("Notes, from the shed.");
  });

  it("serves the last good notes when Notion fails, and passes Next's own signals through", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getSiteContent } = await load();
    // React's cache() only dedupes inside a render; here each call reads afresh
    expect((await getSiteContent()).notes).toHaveLength(1);
    client.queryContent.mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }));
    expect((await getSiteContent()).notes).toHaveLength(1);
    expect(error).toHaveBeenCalled();
    const signal = Object.assign(new Error("bail"), { digest: "DYNAMIC_SERVER_USAGE" });
    client.queryContent.mockRejectedValueOnce(signal);
    await expect(getSiteContent()).rejects.toBe(signal);
  });

  it("is empty, not broken, when Notion fails before it ever answered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryContent.mockRejectedValue(new Error("down"));
    const { getSiteContent } = await load();
    expect((await getSiteContent()).notes).toEqual([]);
  });
});
