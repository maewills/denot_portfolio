// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { blocksExcerpt, blocksText, fetchBlockTree, MAX_BLOCKS, MAX_DEPTH } from "./blocks";
import type { Paginated } from "./types";
import { limiter } from "./limit";

type Raw = Record<string, unknown> & { id: string; type: string; has_children?: boolean };

const para = (id: string, text: string, extra: Partial<Raw> = {}): Raw => ({
  id,
  type: "paragraph",
  has_children: false,
  paragraph: { rich_text: [{ type: "text", plain_text: text, text: { content: text } }] },
  ...extra,
});

/** A list function over a tree, a page of `size` at a time, recording each call. */
function lister(tree: Record<string, Raw[]>, size = 100) {
  const calls: string[] = [];
  const list = async (blockId: string, cursor?: string): Promise<Paginated> => {
    calls.push(`${blockId}@${cursor ?? 0}`);
    const all = tree[blockId] ?? [];
    const start = Number(cursor ?? 0);
    const more = start + size < all.length;
    return { results: all.slice(start, start + size), has_more: more, next_cursor: more ? String(start + size) : null };
  };
  return { list, calls };
}

describe("fetchBlockTree", () => {
  it("reads every page of a block's children, in order, children inline", async () => {
    const tree = {
      root: [para("a", "one"), { ...para("b", "two"), has_children: true }, para("c", "three")],
      b: [para("b1", "nested")],
    };
    const { list, calls } = lister(tree, 2);
    const blocks = await fetchBlockTree("root", list);
    expect(blocks.map((b) => b.id)).toEqual(["a", "b", "c"]);
    expect(blocks[1].children?.map((b) => b.id)).toEqual(["b1"]);
    expect(calls).toContain("root@0");
    expect(calls).toContain("root@2");
  });

  it("lists child pages and databases without reading into them", async () => {
    const tree = {
      root: [
        { id: "cp", type: "child_page", has_children: true, child_page: { title: "Inner" } },
        { id: "cd", type: "child_database", has_children: true, child_database: { title: "Table" } },
      ],
      cp: [para("x", "private")],
    };
    const { list, calls } = lister(tree);
    const blocks = await fetchBlockTree("root", list);
    expect(blocks.map((b) => b.type)).toEqual(["child_page", "child_database"]);
    expect(calls).toEqual(["root@0"]);
  });

  it("keeps when each block was last edited, so a Page row's line can be weighed against a Site Copy row", async () => {
    const tree = {
      root: [para("a", "edited", { last_edited_time: "2026-12-05T18:01:00.000Z" }), { ...para("b", "a toggle"), has_children: true }],
      b: [para("b1", "inside", { last_edited_time: "2026-12-04T10:00:00.000Z" })],
    };
    const blocks = await fetchBlockTree("root", lister(tree).list);
    expect(blocks[0].edited).toBe("2026-12-05T18:01:00.000Z");
    expect(blocks[1].children?.[0].edited).toBe("2026-12-04T10:00:00.000Z");
    // a block Notion gives no time to has none
    expect(blocks[1]).not.toHaveProperty("edited");
  });

  it("reads a synced block's words from the original", async () => {
    const tree = {
      root: [{ id: "copy", type: "synced_block", has_children: true, synced_block: { synced_from: { block_id: "original" } } }],
      original: [para("o1", "kept in step")],
    };
    const blocks = await fetchBlockTree("root", lister(tree).list);
    expect(blocks[0].children?.[0].id).toBe("o1");
  });

  it("never keeps Notion's expiring file address, only where the file is", async () => {
    const tree = {
      root: [
        {
          id: "img",
          type: "image",
          has_children: false,
          last_edited_time: "2026-11-27T10:00:00.000Z",
          image: { type: "file", file: { url: "https://prod-files-secure.s3.amazonaws.com/x.png?X-Amz-Signature=abc" }, caption: [] },
        },
        { id: "ext", type: "image", has_children: false, image: { type: "external", external: { url: "https://example.com/a.png" }, caption: [] } },
      ],
    };
    const blocks = await fetchBlockTree("root", lister(tree).list);
    expect(JSON.stringify(blocks)).not.toContain("amazonaws");
    expect(blocks[0].image).toMatchObject({ media: { owner: "block", id: "img", field: "block", v: expect.stringMatching(/^[0-9a-f]{16}$/) } });
    expect(blocks[1].image).toMatchObject({ media: { external: "https://example.com/a.png" }, source: "external" });
  });

  it("versions a block's file by its address, so an edited caption keeps the picture's address", async () => {
    const image = (path: string, sig: string, edited: string, caption: string) => ({
      root: [
        {
          id: "img",
          type: "image",
          has_children: false,
          last_edited_time: edited,
          image: { type: "file", file: { url: `https://s3.example.com/ws/${path}?X-Amz-Signature=${sig}` }, caption: [{ plain_text: caption }] },
        },
      ],
    });
    const version = async (tree: Record<string, Raw[]>) => ((await fetchBlockTree("root", lister(tree).list))[0].image as { media: { v: string } }).media.v;
    const first = await version(image("f1/moon.png", "a", "2026-11-27T10:00:00.000Z", "Moon"));
    expect(await version(image("f1/moon.png", "b", "2026-11-28T10:00:00.000Z", "Moon, edited"))).toBe(first);
    expect(await version(image("f2/moon.png", "a", "2026-11-27T10:00:00.000Z", "Moon"))).not.toBe(first);
  });

    it("leaves out trashed blocks, and stops at the block limit with one warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const many = Array.from({ length: MAX_BLOCKS + 5 }, (_, i) => para(`p${i}`, `n${i}`));
    many[0] = { ...many[0], in_trash: true };
    const blocks = await fetchBlockTree("root", lister({ root: many }).list);
    expect(blocks).toHaveLength(MAX_BLOCKS);
    expect(blocks[0].id).toBe("p1");
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("stops past the depth limit, and says so once", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // two branches, each nested two levels past the limit
    const tree: Record<string, Raw[]> = { root: [para("a0", "a", { has_children: true }), para("b0", "b", { has_children: true })] };
    for (const branch of ["a", "b"]) {
      for (let level = 0; level < MAX_DEPTH + 2; level++) tree[`${branch}${level}`] = [para(`${branch}${level + 1}`, `${branch}${level + 1}`, { has_children: true })];
    }
    const blocks = await fetchBlockTree("root", lister(tree).list);
    let depth = 0;
    for (let at = blocks[0]; at.children?.length; at = at.children[0]) depth++;
    expect(depth).toBe(MAX_DEPTH);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain(`deeper than ${MAX_DEPTH}`);
    warn.mockRestore();
  });
});

describe("blocksText and blocksExcerpt", () => {
  const blocks = [
    { id: "1", type: "heading_1", heading_1: { rich_text: [{ plain_text: "Title" }] } },
    { id: "2", type: "paragraph", paragraph: { rich_text: [{ plain_text: "First   words here." }] } },
    { id: "3", type: "paragraph", paragraph: { rich_text: [{ plain_text: "Second paragraph that runs on for a while." }] } },
  ];

  it("gathers the words of every block, for a reading time", () => {
    expect(blocksText(blocks)).toBe("Title\nFirst   words here.\nSecond paragraph that runs on for a while.");
  });

  it("summarises from the paragraphs, cut at a word", () => {
    expect(blocksExcerpt(blocks)).toBe("First words here. Second paragraph that runs on for a while.");
    expect(blocksExcerpt(blocks, 30)).toBe("First words here. Second…");
  });
});

describe("limiter", () => {
  it("runs at most `max` at once, in order, and recovers from a failure", async () => {
    const run = limiter(2);
    let active = 0;
    let most = 0;
    const order: number[] = [];
    const task = (n: number, fail = false) =>
      run(async () => {
        active++;
        most = Math.max(most, active);
        await new Promise((r) => setTimeout(r, 5));
        order.push(n);
        active--;
        if (fail) throw new Error("no");
        return n;
      });
    const results = await Promise.allSettled([task(1), task(2, true), task(3), task(4)]);
    expect(most).toBe(2);
    expect(order).toEqual([1, 2, 3, 4]);
    expect(results.map((r) => r.status)).toEqual(["fulfilled", "rejected", "fulfilled", "fulfilled"]);
  });
});
