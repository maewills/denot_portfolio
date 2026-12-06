// @vitest-environment node
/**
 * /field-notes/rss.xml: the newest fifty live notes as RSS, its title and
 * description the Field Notes page's words, cached at the edge for a minute.
 */
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { FieldNote } from "@/lib/notion/rows";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { GET, revalidate } from "./route";

const note = (n: number, over: Partial<FieldNote> = {}): FieldNote => ({
  id: `id-${n}`,
  title: `Note ${n}`,
  slug: `note-${n}`,
  description: "",
  // note 1 is the newest
  date: new Date(Date.UTC(2026, 5, 30) - n * 86_400_000).toISOString().slice(0, 10),
  created: "2025-01-01T00:00:00.000Z",
  lastEdited: "2025-01-01T00:00:00.000Z",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});

function given(over: Partial<SiteContent> = {}) {
  content.current = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workWords: {}, workPictures: {}, artPictures: {}, artOff: [], ...over };
}

const feed = async () => {
  const response = await GET();
  return { response, xml: await response.text() };
};

const titles = (xml: string) => [...xml.matchAll(/<item>\s*<title>([^<]*)<\/title>/g)].map((m) => m[1]);

describe("GET /field-notes/rss.xml", () => {
  it("is RSS, cached at the edge for a minute and served stale while it is drawn again", async () => {
    given();
    const { response } = await feed();
    expect(response.headers.get("Content-Type")).toBe("application/rss+xml; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=0, s-maxage=60, stale-while-revalidate=86400");
    expect(revalidate).toBe(60);
  });

  it("is titled and described in the Field Notes page's words, Notion's where it has them", async () => {
    given();
    const { xml } = await feed();
    expect(xml).toContain(`<title>${DEFAULT_COPY["meta.field-notes.title"]}</title>`);
    given({ copy: { "field-notes.intro": "Her intro & more." } });
    expect((await feed()).xml).toContain("<description>Her intro &amp; more.</description>");
  });

  it("carries the fifty newest live notes, newest first, and no note dated in the future", async () => {
    given({ notes: [note(99, { date: "2999-01-01" }), ...Array.from({ length: 55 }, (_, i) => note(55 - i))] });
    const list = titles((await feed()).xml);
    expect(list).toHaveLength(50);
    expect(list[0]).toBe("Note 1");
    expect(list[49]).toBe("Note 50");
    expect(list).not.toContain("Note 99");
  });

  it("credits a note with no Author to the site's byline", async () => {
    given({ notes: [note(1), note(2, { author: "Ada Guest" })] });
    const { xml } = await feed();
    expect(xml).toContain(`<dc:creator>${DEFAULT_COPY["field-notes.note.author"]}</dc:creator>`);
    expect(xml).toContain("<dc:creator>Ada Guest</dc:creator>");
  });

  it("links each note at the site's own address", async () => {
    given({ notes: [note(1)] });
    expect((await feed()).xml).toContain("<link>https://denot.app/field-notes/note-1</link>");
  });
});
