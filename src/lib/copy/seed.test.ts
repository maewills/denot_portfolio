// @vitest-environment node
/**
 * Seeding the database with every slot (src/lib/copy/seed.ts), against the
 * stand-in Notion (e2e/support/fake-notion.mts) as the script runs it.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { startFakeNotion, type FakeNotion } from "../../../e2e/support/fake-notion.mts";
import { notionWith } from "@/lib/notion/client";
import { readContent } from "@/lib/notion/rows";
import type { NotionRow } from "@/lib/notion/types";
import { copyRowProperties, planSeed, publishedStatus, readSiteCopyRows, seedCopy, type CopyRow } from "./seed";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

const row = (key: string, text: string, extra: Partial<CopyRow> = {}): CopyRow => ({ id: key, key, text, published: true, picture: false, ...extra });

describe("planSeed", () => {
  it("adds every slot with no row, in the registry's order, with the code's words", () => {
    const plan = planSeed([], { "a.one": "One", "a.two": "Two" });
    expect(plan.missing).toEqual([
      ["a.one", "One"],
      ["a.two", "Two"],
    ]);
  });

  it("never re-adds a slot that has a row, ticked or not, and reports what the rows say", () => {
    const defaults = { "a.same": "Same", "a.edited": "Code", "a.off": "Off", "a.twice": "Twice", "meta.site.image": "Alt", "a.new": "New" };
    const plan = planSeed(
      [
        row("a.same", "Same"),
        row("a.edited", "Notion"),
        row("a.off", "Whatever", { published: false }),
        row("a.twice", "Twice"),
        row("a.twice", "Twice again", { published: false }),
        row("meta.site.image", "Alt", { picture: true }),
        row("not.a.slot", "Typo"),
        row("", "No key"),
      ],
      defaults,
    );
    expect(plan).toEqual({
      missing: [["a.new", "New"]],
      edited: ["a.edited"],
      unticked: ["a.off"],
      unknown: ["not.a.slot"],
      duplicates: ["a.twice"],
      pictures: ["meta.site.image"],
      held: [],
    });
  });

  it("never adds a slot a Work or Art row fills, and names the rows already on one, apart from every other list", () => {
    const defaults = { "work.title": "Code", "work.note.1": "Code", "work.note.2": "Code", "a.new": "New" };
    const held = new Set(["work.title", "work.note.1", "work.note.2", "work.note.3"]);
    const plan = planSeed(
      [
        row("work.title", "An old title"), // differs from the code, but is not hers to read as edited
        row("work.note.2", "Old", { published: false }),
        row("work.note.3", "Past the code's last"), // no slot in the code: the Work row's list reaches it
        row("work.note.3", "Twice"),
      ],
      defaults,
      held,
    );
    expect(plan).toEqual({ missing: [["a.new", "New"]], edited: [], unticked: [], unknown: [], duplicates: [], pictures: [], held: ["work.title", "work.note.2", "work.note.3"] });
  });
});

describe("a new row", () => {
  it("is a ticked Site Copy row titled with the slot's key, its words split to fit Notion", () => {
    const long = "x".repeat(4500);
    const props = copyRowProperties({ hasKind: true, titleProperty: "Name" }, "about.body.1", long);
    expect((props as Record<string, unknown>).Name).toEqual({ title: [{ type: "text", text: { content: "about.body.1" } }] });
    expect(props.Kind).toEqual({ select: { name: "Site Copy" } });
    expect(props.Published).toEqual({ checkbox: true });
    expect(props.Text.rich_text.map((r) => r.text.content.length)).toEqual([2000, 2000, 500]);
    expect(props).not.toHaveProperty("Status");
  });

  it("sets REPO THEM's Status to Published when the database has it", () => {
    const status = publishedStatus({ Status: { type: "status", status: { options: [{ name: "Draft" }, { name: "Published" }] } } });
    expect(status).toBe("Published");
    expect(copyRowProperties({ hasKind: true, titleProperty: "Title" }, "hero.title", "Denot", status).Status).toEqual({ status: { name: "Published" } });
    expect(publishedStatus({ Status: { type: "select" } })).toBeUndefined();
    expect(publishedStatus(undefined)).toBeUndefined();
  });
});

describe("seedCopy against the stand-in Notion", () => {
  let fake: FakeNotion;
  const dataSourceId = "6e2a1d1f-7b5c-4d3f-8a4b-2c3d4e5f6a71";
  const schema = { hasKind: true, titleProperty: "Title" };

  beforeAll(async () => {
    // the stand-in as a fresh REPO THEM database: Field Notes' intro and one
    // stray row are its only Site Copy
    vi.stubEnv("FAKE_NOTION_SITE_COPY", "");
    fake = await startFakeNotion();
    vi.stubEnv("NOTION_API_BASE_URL", fake.url);
  });
  afterAll(async () => {
    await fake.close();
    vi.unstubAllEnvs();
  });

  /** Slots a Work or Art row is taken to fill, one of them past the code's last. */
  const held = new Set(["art.section.dance.title", "art.section.dance.body.1", "book.project.starboard.name", "art.section.dance.body.9"]);
  /** Every slot seeding gives a row: all but Field Notes' intro, which has one, and those. */
  const toSeed = Object.keys(DEFAULT_COPY).filter((k) => k !== "field-notes.intro" && !held.has(k));

  it("says what it would add, and adds nothing, on a dry run", async () => {
    const report = await seedCopy(notionWith("ntn_seed"), { dataSourceId, schema, held, dryRun: true });
    expect(report.created).toEqual([]);
    expect(report.missing.map(([key]) => key)).toEqual(toSeed);
    expect(report.held).toEqual([]);
    expect(report.edited).toEqual(["field-notes.intro"]);
    expect(report.unknown).toEqual(["home.hero.title"]);
    expect(fake.requests.filter((r) => r.startsWith("POST /v1/pages"))).toEqual([]);
  });

  // Over a thousand rows written and read back over HTTP: about a second
  // alone, but past Vitest's default five on a machine busy with other work.
  it("adds a row for every slot, once, and the site then reads the code's words from Notion", { timeout: 30_000 }, async () => {
    const client = notionWith("ntn_seed");
    const progress = vi.fn();
    const first = await seedCopy(client, { dataSourceId, schema, held, onCreate: progress });
    // no row for a slot a Work or Art row fills: that row is its one place
    expect(first.created).toEqual(toSeed);
    expect(first.created).not.toContain("art.section.dance.title");
    expect(progress).toHaveBeenLastCalledWith(first.created.at(-1), first.created.length, first.created.length);

    const again = await seedCopy(client, { dataSourceId, schema, held });
    expect(again.created).toEqual([]);
    expect(again.missing).toEqual([]);

    const rows = await readSiteCopyRows(client, dataSourceId);
    expect(rows).toHaveLength(Object.keys(DEFAULT_COPY).length + 1 - [...held].filter((k) => Object.hasOwn(DEFAULT_COPY, k)).length);
    // what the site reads: every slot ticked, with the code's words (the intro was the editor's)
    const query = (await client.dataSources.query({ data_source_id: dataSourceId, page_size: 100 } as never)) as { has_more: boolean };
    expect(query.has_more).toBe(true);
    const all: NotionRow[] = [];
    let cursor: string | undefined;
    do {
      const page = (await client.dataSources.query({ data_source_id: dataSourceId, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) } as never)) as unknown as { results: NotionRow[]; has_more: boolean; next_cursor: string | null };
      all.push(...page.results);
      cursor = page.has_more ? (page.next_cursor ?? undefined) : undefined;
    } while (cursor);
    const { copy } = readContent(all);
    const { "field-notes.intro": intro, ...rest } = DEFAULT_COPY as Record<string, string>;
    expect(intro).toBeTruthy();
    for (const [key, words] of Object.entries(rest)) expect(copy[key], key).toBe(held.has(key) ? undefined : words);
  });

  it("refuses a database with no Kind property", async () => {
    await expect(seedCopy(notionWith("ntn_seed"), { dataSourceId, schema: { hasKind: false, titleProperty: "Name" }, held })).rejects.toThrow(/Kind/);
  });
});
