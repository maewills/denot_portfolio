// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Next's cache, as a pass-through: each call reads Notion, as a cache miss would. */
vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));

const client = vi.hoisted(() => ({
  retrieveDataSource: vi.fn(),
  queryRows: vi.fn(),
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

import * as store from "./store";

describe("getSiteContent", () => {
  beforeEach(() => {
    // each test is a fresh server instance: no last good answer, nothing said yet
    store.resetForTests();
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_DATABASE_ID", "1046f6ccb2c1826d8f6601b419bf949b");
    client.retrieveDataSource.mockResolvedValue({ properties: { Title: { type: "title" }, Kind: { type: "select" } }, description: "Denot content" });
    client.queryRows.mockResolvedValue([row("a", "Post", "A note"), row("c", "Site Copy", "field-notes.intro", "From Notion.")]);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is empty, so every slot shows the code's words, and asks Notion nothing when Notion is not connected", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    const { getSiteContent } = store;
    expect(await getSiteContent()).toEqual({ notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] });
    expect(client.queryRows).not.toHaveBeenCalled();
  });

  it("says once per server instance, in production, that Notion is not connected", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await store.getSiteContent();
    await store.getSiteContent();
    expect(warn).toHaveBeenCalledOnce();
    store.resetForTests();
    await store.getSiteContent();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("forgets its last good answer when reset, as a fresh instance would", async () => {
    await store.getSiteContent();
    client.queryRows.mockRejectedValue(new Error("throttled"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await store.getSiteContent()).notes.map((n) => n.title)).toEqual(["A note"]);
    store.resetForTests();
    expect((await store.getSiteContent()).unread).toBe(true);
  });

  it("reads the notes, and Notion's words for the slots it has", async () => {
    const { getSiteContent } = store;
    const data = await getSiteContent();
    expect(data.notes.map((n) => n.title)).toEqual(["A note"]);
    expect(data.copy).toEqual({ "field-notes.intro": "From Notion." });
  });

  it("lays a Page row's body over its page's slots, over their Site Copy rows, and never reads a row for a page the site lacks", async () => {
    client.queryRows.mockResolvedValue([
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
    const { getSiteContent } = store;
    const { copy } = await getSiteContent();
    expect(copy["cv.range"]).toBe("From the body.");
    expect(copy["cv.do.1"]).toBe("Only this");
    // the code's items past the body's last are blanked
    expect(copy["cv.do.2"]).toBe("");
    // a slot the body does not tell keeps its Site Copy row's words
    expect(copy["cv.earlier"]).toBe("Earlier, from Site Copy.");
    expect(client.listChildren.mock.calls.map(([id]) => id)).toEqual(["p1"]);
  });

  it("files each Work row's work under the chapter its Theme names, as Site Copy now words it", async () => {
    const plain = row("w1", "Work", "Learn Chromebook", "", "learn-chromebook");
    const work = { ...plain, properties: { ...plain.properties, Theme: { type: "select", select: { name: "Renamed in Notion" } } } };
    client.queryRows.mockResolvedValue([row("c", "Site Copy", "portfolio.theme.small-worlds.title", "Renamed in Notion"), work]);
    client.listChildren.mockResolvedValue({ results: [], has_more: false, next_cursor: null });
    const { getSiteContent } = store;
    expect((await getSiteContent()).filed).toEqual({ "learn-chromebook": "small-worlds" });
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
    client.queryRows.mockResolvedValue([
      row("c1", "Site Copy", "hero.prehead", "ONCE UPON A TIME", "", { edited: HERS }),
      row("c2", "Site Copy", "about.title", "A London based design studio", "", { edited: HERS }),
      row("c3", "Site Copy", "about.body.1", "Her row's first paragraph.", "", { edited: HERS }),
      row("c4", "Site Copy", "about.body.3", "The second and third, merged.", "", { edited: HERS }),
      row("c5", "Site Copy", "about.body.2", "The second paragraph.", "", { edited: HERS, published: false }),
      row("p1", "Page", "Home", "", "home", { edited: LATER }),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({ results: id === "p1" ? body : [], has_more: false, next_cursor: null }));
    const { getSiteContent } = store;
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
    // an em dash in the description is taken out: the intro is site copy
    client.retrieveDataSource.mockResolvedValue({ properties: { Name: { type: "title" } }, description: "Notes \u2014 from the shed." });
    client.queryRows.mockResolvedValue([]);
    const { getSiteContent } = store;
    expect((await getSiteContent()).copy["field-notes.intro"]).toBe("Notes, from the shed.");
  });

  it("serves the last good notes when Notion fails, and passes Next's own signals through", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getSiteContent } = store;
    // React's cache() only dedupes inside a render; here each call reads afresh
    expect((await getSiteContent()).notes).toHaveLength(1);
    client.queryRows.mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }));
    expect((await getSiteContent()).notes).toHaveLength(1);
    expect(error).toHaveBeenCalled();
    const signal = Object.assign(new Error("bail"), { digest: "DYNAMIC_SERVER_USAGE" });
    client.queryRows.mockRejectedValueOnce(signal);
    await expect(getSiteContent()).rejects.toBe(signal);
  });

  it("is empty, not broken, and marked unread when Notion fails before it ever answered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryRows.mockRejectedValue(new Error("down"));
    const { getSiteContent } = store;
    const content = await getSiteContent();
    expect(content.notes).toEqual([]);
    expect(content.unread).toBe(true);
  });

  it("is not marked unread when Notion answers, or is not set up", async () => {
    const { getSiteContent, EMPTY } = store;
    expect((await getSiteContent()).unread).toBeUndefined();
    expect(EMPTY.unread).toBeUndefined();
  });

  it("keeps the rows and every other body when one row's body cannot be read", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryRows.mockResolvedValue([row("a", "Post", "A note"), row("p1", "Page", "CV", "", "cv"), row("p2", "Page", "About", "", "about")]);
    client.listChildren.mockImplementation(async (id: string) => {
      if (id === "p2") throw new Error("body down");
      return { results: [child("b1", "heading_2", "What I do"), child("b2", "bulleted_list_item", "Only this")], has_more: false, next_cursor: null };
    });
    const { getSiteContent } = store;
    const content = await getSiteContent();
    expect(content.notes.map((n) => n.title)).toEqual(["A note"]);
    expect(content.copy["cv.do.1"]).toBe("Only this");
    expect(content.unread).toBeUndefined();
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('The page body of "about" could not be read: body down'));
  });

  it("says a body Notion can't find is gone, not that the database is disconnected; a 404 on the rows is", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const notFound = (what: string) => Object.assign(new Error(`Could not find ${what}.`), { status: 404, code: "object_not_found" });
    client.queryRows.mockResolvedValue([row("a", "Post", "A note"), row("p2", "Page", "About", "", "about")]);
    client.listChildren.mockRejectedValue(notFound("block p2"));
    const { getSiteContent } = store;
    await getSiteContent();
    const said = String(error.mock.calls[0][0]);
    expect(said).toContain('The page body of "about" could not be read: Notion can\'t find the page (Could not find block p2.)');
    expect(said).not.toMatch(/isn't connected/);

    error.mockClear();
    client.queryRows.mockRejectedValueOnce(notFound("database"));
    await getSiteContent();
    expect(String(error.mock.calls[0][0])).toMatch(/Notion could not be read: Notion can't find the database with this token: the integration isn't connected to it/);
  });

  it("keeps showing a body it read before when a later read of it fails, rather than the words under it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryRows.mockResolvedValue([row("c", "Site Copy", "cv.range", "From Site Copy."), row("p1", "Page", "CV", "", "cv")]);
    const cv = (words: string) => ({ results: [child("b1", "heading_2", "What I do"), child("b2", "bulleted_list_item", "Only this"), child("b3", "paragraph", words)], has_more: false, next_cursor: null });
    client.listChildren.mockResolvedValue(cv("From the body."));
    const { getSiteContent } = store;
    expect((await getSiteContent()).copy["cv.range"]).toBe("From the body.");
    // her body is edited, and the read of it is throttled
    client.listChildren.mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }));
    expect((await getSiteContent()).copy["cv.range"]).toBe("From the body.");
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('The page body of "cv" could not be read: rate limited'));
    // and once it can be read again, the new answer is shown
    client.listChildren.mockResolvedValue(cv("Edited."));
    expect((await getSiteContent()).copy["cv.range"]).toBe("Edited.");
  });

  it("lays an Art row's words over its chapter's slots, over their Site Copy rows and the Art page's own row", async () => {
    const plain = row("a1", "Art", "Il Fuoco Designs", "", "etsy");
    const etsy = { ...plain, properties: { ...plain.properties, Description: { type: "rich_text", rich_text: [{ plain_text: "Hand-drawn patterns." }] } } };
    const music = row("a3", "Art", "Birdie Jung", "", "music");
    const TRACK = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
    const linked = { ...child("b6", "paragraph", "Tonight's a drum, by Birdie Jung"), paragraph: { rich_text: [{ plain_text: "Tonight's a drum, by Birdie Jung", href: TRACK }] } };
    client.queryRows.mockResolvedValue([
      row("c1", "Site Copy", "art.section.etsy.title", "A Site Copy title", "", { edited: "2026-12-09T10:00:00.000Z" }),
      row("c2", "Site Copy", "art.section.etsy.body.1", "A Site Copy paragraph.", "", { edited: "2026-12-09T10:00:00.000Z" }),
      row("c3", "Site Copy", "art.section.etsy.body.3", "A Site Copy third."),
      row("c4", "Site Copy", "art.section.youtube.title", "Midori, from Site Copy"),
      etsy,
      row("p1", "Page", "Art", "", "art"),
      row("a2", "Art", "Image-making", "", "drawings"),
      { ...music, properties: { ...music.properties, Link: { type: "url", url: TRACK } } },
      row("a4", "Art", "Pots", "", "pottery"),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({
      results:
        id === "a1"
          ? [child("b1", "paragraph", "Hand-drawn patterns."), child("b2", "heading_2", "Notes"), child("b3", "paragraph", "Made to order.")]
          : id === "p1"
            ? [child("b4", "heading_2", "The Etsy shop"), child("b5", "paragraph", "From the Art page's body.")]
            : id === "a3"
              ? [linked]
              : id === "a4"
                ? [child("b7", "paragraph", "Thrown on a wheel."), linked]
                : [],
      has_more: false,
      next_cursor: null,
    }));
    const { getSiteContent } = store;
    const { copy, links, newArt } = await getSiteContent();
    expect(copy["art.section.etsy.title"]).toBe("Il Fuoco Designs");
    // a row whose Slug the code does not have is a new chapter, as the row says it, its linked paragraph a link
    expect(newArt).toEqual([{ fromNotion: true, id: "pottery", title: "Pots", plate: "easel", body: ["Thrown on a wheel.", "Tonight's a drum, by Birdie Jung"], pictures: [] }]);
    expect(links["art.section.pottery.body.2"]).toBe(TRACK);
    // Birdie Jung's row: its title, its track hung in a frame of its own, and its Link for the button, on her home page there
    expect(copy["art.section.music.title"]).toBe("Birdie Jung");
    expect(copy["art.section.music.track.1"]).toBe("Tonight's a drum");
    expect(links).toMatchObject({ "art.section.music.track.1": TRACK, "art.link.bandcamp": "https://jungrdryas.bandcamp.com" });
    // the track is not also a paragraph: the chapter keeps the code's words
    expect(copy["art.section.music.body.1"]).toBeUndefined();
    expect(links["art.section.music.body.1"]).toBeUndefined();
    // the Description, said once, then the page's next paragraph; a Site Copy row past them is blanked
    expect(copy["art.section.etsy.body.1"]).toBe("Hand-drawn patterns.");
    expect(copy["art.section.etsy.body.2"]).toBe("Made to order.");
    expect(copy["art.section.etsy.body.3"]).toBe("");
    expect(copy["art.ui.drawings.heading"]).toBe("Image-making");
    // a chapter with no Art row keeps its Site Copy row's words
    expect(copy["art.section.youtube.title"]).toBe("Midori, from Site Copy");
    // Image-making's page is never read
    expect(client.listChildren.mock.calls.map(([id]) => id).sort()).toEqual(["a1", "a3", "a4", "p1"]);
  });

  it("takes a chapter's button and film from its Art row too, over their Site Copy rows, as her Hiraesu Café row holds them", async () => {
    const withProps = (r: ReturnType<typeof row>, more: Record<string, unknown>) => ({ ...r, properties: { ...r.properties, ...more } });
    const link = (url: string) => ({ Link: { type: "url", url } });
    client.queryRows.mockResolvedValue([
      // the Site Copy rows the chapter's button and film had until now
      withProps(row("c1", "Site Copy", "art.link.youtube", "Watch on YouTube"), link("https://www.youtube.com/@MidoriNoteDreamwave")),
      row("c2", "Site Copy", "art.section.youtube.video", "Serendipity Stream"),
      withProps(row("c3", "Site Copy", "art.link.etsy", "Shop on Etsy"), link("https://www.etsy.com/shop/ilfuoco")),
      // the chapter's own row: its Link, its button's words, and a film on its page
      withProps(row("a1", "Art", "Hiraesu Caf\u00e9 // Dreamwave LoFi", "Link: Watch the films", "youtube"), link("https://www.youtube.com/@hiraesu.cafe.dreamwave?si=AbCdEf")),
      // a Link off Etsy: the Site Copy row's address stands
      withProps(row("a2", "Art", "Il Fuoco Designs", "", "etsy"), link("https://etsy.com.evil.example/shop/x")),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({
      results:
        id === "a1"
          ? [
              child("b1", "paragraph", "Each film is a quiet space."),
              { object: "block", id: "b2", type: "video", has_children: false, video: { type: "external", external: { url: "https://youtu.be/Ezxu8pwoMFk" }, caption: [{ plain_text: "Serendipity Stream, 396 Hz" }] } },
            ]
          : [],
      has_more: false,
      next_cursor: null,
    }));
    const { copy, links } = await store.getSiteContent();
    expect(copy["art.section.youtube.title"]).toBe("Hiraesu Caf\u00e9 // Dreamwave LoFi");
    expect(copy["art.section.youtube.body.1"]).toBe("Each film is a quiet space.");
    expect(copy["art.link.youtube"]).toBe("Watch the films");
    expect(links["art.link.youtube"]).toBe("https://www.youtube.com/@hiraesu.cafe.dreamwave");
    expect(copy["art.section.youtube.video"]).toBe("Serendipity Stream, 396 Hz");
    expect(links["art.section.youtube.video"]).toBe("https://youtu.be/Ezxu8pwoMFk");
    // what the Etsy row leaves out, or gets wrong, stays as its Site Copy rows have it
    expect(copy["art.link.etsy"]).toBe("Shop on Etsy");
    expect(links["art.link.etsy"]).toBe("https://www.etsy.com/shop/ilfuoco");
  });

  it("hangs the tracks Birdie Jung's page links to, each caption and address over the code's, the rest blanked", async () => {
    const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
    const linked = (id: string, text: string, url: string) => ({
      object: "block",
      id,
      type: "paragraph",
      has_children: false,
      paragraph: { rich_text: [{ type: "text", plain_text: text, href: url, text: { content: text, link: { url } } }] },
    });
    client.queryRows.mockResolvedValue([row("a1", "Art", "Birdie Jung", "", "music"), row("a2", "Art", "Dance", "", "dance")]);
    client.listChildren.mockImplementation(async () => ({
      results: [linked("b1", "Tonight\u2019s a drum, by Birdie Jung", DRUM), child("b2", "paragraph", "Recorded at night.")],
      has_more: false,
      next_cursor: null,
    }));
    const { copy, links } = await store.getSiteContent();
    expect(copy["art.section.music.title"]).toBe("Birdie Jung");
    expect(copy["art.section.music.body.1"]).toBe("Recorded at night.");
    expect(copy["art.section.music.track.1"]).toBe("Tonight\u2019s a drum");
    expect(links["art.section.music.track.1"]).toBe(DRUM);
    expect(copy["art.section.music.track.2"]).toBe("");
    expect(links["art.section.music.track.2"]).toBe("");
    // in a chapter without tracks the same link is a paragraph, a link
    expect(copy["art.section.dance.body.1"]).toBe("Tonight\u2019s a drum, by Birdie Jung");
    expect(Object.keys(links).filter((key) => key.includes("dance"))).toEqual(["art.section.dance.body.1"]);
    expect(links["art.section.dance.body.1"]).toBe(DRUM);
  });

  it("keeps the rows when an Art row's body cannot be read, and says so", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    client.queryRows.mockResolvedValue([row("a", "Post", "A note"), row("a1", "Art", "Dance, renamed", "", "dance")]);
    client.listChildren.mockRejectedValue(new Error("body down"));
    const { getSiteContent } = store;
    const content = await getSiteContent();
    expect(content.notes.map((n) => n.title)).toEqual(["A note"]);
    expect(content.copy["art.section.dance.title"]).toBe("Dance, renamed");
    expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('The page body of "dance" could not be read: body down'));
  });

  it("makes new work of a Work row whose Slug the code does not have, from its fields and its page", async () => {
    client.queryRows.mockResolvedValue([
      row("w1", "Work", "Starboard", "", "starboard"),
      row("w2", "Work", "Tide Tables", "Alt: A tide table on a computer", "tide-tables"),
      row("w3", "Work", "No Slug Given"), // filed by its Title
      row("w4", "Work", "A draft", "", "a-draft", { published: false }),
      row("w5", "Work", "Not an address", "", "Not An Address!"),
    ]);
    client.listChildren.mockImplementation(async (id: string) => ({
      results: id === "w2" ? [child("b1", "paragraph", "A table of tides."), child("b2", "heading_2", "What I did"), child("b3", "bulleted_list_item", "Drew every hour.")] : [],
      has_more: false,
      next_cursor: null,
    }));
    const { getSiteContent } = store;
    const { newWork, copy } = await getSiteContent();
    expect(newWork).toEqual([
      expect.objectContaining({ fromNotion: true, slug: "tide-tables", name: "Tide Tables", summary: "A table of tides.", did: ["Drew every hour."], outcomes: [], theme: "zero-to-one", alts: { desktop: "A tide table on a computer" } }),
      expect.objectContaining({ fromNotion: true, slug: "no-slug-given", name: "No Slug Given", summary: "" }),
    ]);
    // new work has no Site Copy slots
    expect(Object.keys(copy).filter((key) => key.includes("tide-tables"))).toEqual([]);
    // a row whose Slug is no address is never read
    expect(client.listChildren.mock.calls.map(([id]) => id).sort()).toEqual(["w1", "w2", "w3"]);
  });
});

describe("noSuchPage", () => {
  it("is a 404 when Notion was read, and a failure when it could not be", async () => {
    const { noSuchPage } = await import("./missing");
    expect(() => noSuchPage({})).toThrow(expect.objectContaining({ digest: expect.stringContaining("NEXT_") }));
    expect(() => noSuchPage({ unread: true })).toThrow("Notion could not be read");
  });
});
