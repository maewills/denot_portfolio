// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { SITE_URL } from "@/lib/site-url";
import { SAMPLE, sampleBlocks } from "./style-sample";

type Rich = { plain_text: string; href: string | null; annotations: Record<string, unknown>; type: string };

/** Every block in the tree, depth first. */
const flatten = (blocks: ReadBlock[]): ReadBlock[] => blocks.flatMap((block) => [block, ...flatten(block.children ?? [])]);
const payload = (block: ReadBlock) => block[block.type] as Record<string, unknown>;
const richOf = (block: ReadBlock) => (payload(block).rich_text ?? []) as Rich[];

describe("SAMPLE", () => {
  it("gives the page header its title, category, date and tags", () => {
    expect(SAMPLE.title).toBe("Every style, on one page");
    expect(SAMPLE.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(SAMPLE.tags.map((tag) => tag.name)).toEqual(["Design", "Process", "Code"]);
    expect(SAMPLE.description).not.toMatch(/\u2014/);
  });
});

describe("sampleBlocks", () => {
  it("builds the same tree every time, with unique ids", async () => {
    const [a, b] = await Promise.all([sampleBlocks(), sampleBlocks()]);
    expect(a).toEqual(b);
    const ids = flatten(a).map((block) => block.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("holds every kind of block the renderer draws", async () => {
    const types = new Set(flatten(await sampleBlocks()).map((block) => block.type));
    for (const type of [
      "paragraph", "heading_1", "heading_2", "heading_3", "heading_4", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout",
      "toggle", "divider", "code", "equation", "image", "video", "file", "table", "table_row", "column_list", "column", "bookmark", "embed",
      "link_preview", "child_page", "synced_block", "table_of_contents",
    ])
      expect(types.has(type), type).toBe(true);
  });

  it("opens with a paragraph carrying every text style, a link and an inline equation", async () => {
    const [first] = await sampleBlocks();
    expect(first.type).toBe("paragraph");
    const runs = richOf(first);
    for (const style of ["bold", "italic", "underline", "strikethrough", "code"]) expect(runs.some((run) => run.annotations[style] === true), style).toBe(true);
    expect(runs.find((run) => run.plain_text === "a link to the home page")?.href).toBe("https://denot.app/");
    expect(runs.some((run) => run.type === "equation")).toBe(true);
  });

  it("nests lists three deep, and keeps a toggle's words inside it", async () => {
    const blocks = await sampleBlocks();
    const nested = blocks.find((block) => block.type === "bulleted_list_item" && block.children?.length);
    expect(nested?.children?.[0].children?.[0].type).toBe("bulleted_list_item");
    const toggle = blocks.find((block) => block.type === "toggle")!;
    expect(toggle.children?.map((child) => child.type)).toEqual(["paragraph", "bulleted_list_item"]);
  });

  it("gives the table a header row and rows of three cells", async () => {
    const table = (await sampleBlocks()).find((block) => block.type === "table")!;
    expect(payload(table)).toMatchObject({ table_width: 3, has_column_header: true });
    expect(table.children).toHaveLength(4);
    for (const row of table.children!) expect((payload(row).cells as unknown[]).length).toBe(3);
  });

  it("colours text by every Notion colour, as text and as background", async () => {
    const colours = new Set(flatten(await sampleBlocks()).flatMap((block) => richOf(block).map((run) => run.annotations.color)));
    for (const colour of ["gray", "red", "blue", "purple"]) {
      expect(colours.has(colour), colour).toBe(true);
      expect(colours.has(`${colour}_background`), colour).toBe(true);
    }
  });

  it("shows only the site's own files, never a third party's", async () => {
    const files = flatten(await sampleBlocks()).filter((block) => ["image", "file"].includes(block.type));
    expect(files.length).toBeGreaterThan(0);
    for (const block of files) {
      const url = payload(block).external as string;
      expect(url.startsWith(`${SITE_URL}/`), url).toBe(true);
      expect((payload(block).media as { external?: string }).external).toBe(url);
    }
  });

  it("does not descend into the child page", async () => {
    const child = (await sampleBlocks()).find((block) => block.type === "child_page")!;
    expect(child.children ?? []).toEqual([]);
  });
});
