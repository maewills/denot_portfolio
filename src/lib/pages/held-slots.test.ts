// @vitest-environment node
/**
 * Which slots have a home already (./held-slots.ts), against the stand-in
 * Notion (e2e/support/fake-notion.mts), whose Work and Art rows hold words.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { startFakeNotion, type FakeNotion } from "../../../e2e/support/fake-notion.mts";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { notionWith } from "@/lib/notion/client";
import { heldSlots } from "./held-slots";

describe("heldSlots against the stand-in Notion", () => {
  let fake: FakeNotion;
  const dataSourceId = "6e2a1d1f-7b5c-4d3f-8a4b-2c3d4e5f6a71";
  const schema = { hasKind: true, titleProperty: "Title" };

  beforeAll(async () => {
    fake = await startFakeNotion();
    vi.stubEnv("NOTION_API_BASE_URL", fake.url);
  });
  afterAll(async () => {
    await fake.close();
    vi.unstubAllEnvs();
  });

  it("finds the slots the Work and Art rows fill, from their fields and their pages, as the site does", async () => {
    const held = await heldSlots(notionWith("ntn_seed"), dataSourceId, schema);
    for (const key of held) expect(Object.hasOwn(DEFAULT_COPY, key) || /\.\d+$/.test(key), key).toBe(true);
    // a Work row's Title, an entry's renamed fields and its link
    expect(held).toContain("book.project.starboard.name");
    expect(held).toContain("portfolio.entry.world-zombie-day-london.tagline");
    expect(held).toContain("portfolio.entry.world-zombie-day-london.url");
    // an Art row's Title, its Description and its page, and the code's paragraph past them
    for (const key of ["title", "body.1", "body.2", "body.3"]) expect(held).toContain(`art.section.dance.${key}`);
    expect(held).toContain("art.ui.drawings.heading");
    // an unticked Art row keeps its chapter's words as a draft: they are held too
    expect(held).toContain("art.section.world-zombie-day.title");
    expect(held).toContain("art.section.world-zombie-day.body.1");
    // the YouTube row gives its button's words and address, and its film with a caption: all held
    for (const key of ["art.section.youtube.title", "art.link.youtube", "art.section.youtube.video"]) expect(held).toContain(key);
    // a hidden Art row, and slots no row speaks for, hold nothing
    expect(held).not.toContain("art.section.fiction.title");
    expect(held).not.toContain("book.project.starboard.shot.desktop");
    expect(held).not.toContain("art.title");
    // the Etsy chapter has no row: its button's Site Copy row is its only home
    expect(held).not.toContain("art.link.etsy");
  });

  it("reads only the bodies of rows for work and chapters the site has, one after another", async () => {
    fake.requests.length = 0;
    await heldSlots(notionWith("ntn_seed"), dataSourceId, schema);
    const bodies = fake.requests.filter((r) => r.includes("/children"));
    expect(bodies.length).toBeGreaterThan(0);
    expect(fake.requests.filter((r) => r.startsWith("POST /v1/pages"))).toEqual([]);
  });

  it("stops when a body cannot be read, rather than guess", async () => {
    const client = notionWith("ntn_seed");
    vi.spyOn(client.blocks.children, "list").mockRejectedValue(new Error("body down"));
    await expect(heldSlots(client, dataSourceId, schema)).rejects.toThrow("body down");
  });
});
