// @vitest-environment node
/**
 * /llms.txt: the site told in plain text for language models, its notes the
 * newest twenty live ones, its words Notion's where Notion has them.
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
  date: new Date(Date.UTC(2026, 0, 31) - n * 86_400_000).toISOString().slice(0, 10),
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

const text = async () => {
  const response = await GET();
  return { response, body: await response.text() };
};

describe("GET /llms.txt", () => {
  it("answers in plain UTF-8 text, headed with her name, and is drawn again within the minute", async () => {
    given();
    const { response, body } = await text();
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(body.split("\n")[0]).toBe(`# ${DEFAULT_COPY["meta.site.author"]}`);
    expect(revalidate).toBe(60);
  });

  it("has no Field Notes section while no note is live", async () => {
    given({ notes: [note(1, { date: "2999-01-01" })] });
    const { body } = await text();
    expect(body).not.toContain(`## ${DEFAULT_COPY["meta.field-notes.title"]}`);
    expect(body).not.toContain("Note 1");
  });

  it("lists the twenty newest live notes, each linked, with its description when it has one", async () => {
    given({ notes: [...Array.from({ length: 25 }, (_, i) => note(i + 1, i === 0 ? { description: "The first one." } : {})), note(99, { date: "2999-01-01" })] });
    const { body } = await text();
    const section = body.slice(body.indexOf(`## ${DEFAULT_COPY["meta.field-notes.title"]}`));
    const listed = section.split("\n").filter((line) => line.startsWith("- ["));
    expect(listed).toHaveLength(20);
    expect(listed[0]).toBe("- [Note 1](https://denot.app/field-notes/note-1): The first one.");
    expect(listed[1]).toBe("- [Note 2](https://denot.app/field-notes/note-2)");
    expect(listed[19]).toBe("- [Note 20](https://denot.app/field-notes/note-20)");
    expect(section).not.toContain("Note 21");
    expect(section).not.toContain("Note 99");
  });

  it("uses Notion's words for a slot over the code's", async () => {
    given({ copy: { "meta.site.author": "Her Name From Notion" } });
    const { body } = await text();
    expect(body.split("\n")[0]).toBe("# Her Name From Notion");
  });

  it("leaves off an Art chapter an unticked Art row takes off the Art page", async () => {
    given();
    const all = (await text()).body;
    expect(all).toContain("https://denot.app/art#drawings");
    given({ artOff: ["drawings"] });
    expect((await text()).body).not.toContain("https://denot.app/art#drawings");
  });
});
