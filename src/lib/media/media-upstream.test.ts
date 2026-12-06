// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Next's cache as a plain store, cleared by tag, so what is kept across calls is seen. */
const cache = vi.hoisted(() => {
  const kept = new Map<string, { value: unknown; tags: string[] }>();
  return {
    kept,
    unstable_cache:
      (fn: () => Promise<unknown>, parts: string[], { tags = [] }: { tags?: string[] } = {}) =>
      async () => {
        const key = parts.join("|");
        const hit = kept.get(key);
        if (hit) return hit.value;
        const value = await fn();
        kept.set(key, { value, tags });
        return value;
      },
    revalidateTag: vi.fn((tag: string) => {
      for (const [key, entry] of kept) if (entry.tags.includes(tag)) kept.delete(key);
    }),
  };
});
vi.mock("next/cache", () => ({ unstable_cache: cache.unstable_cache, revalidateTag: cache.revalidateTag }));

const notion = vi.hoisted(() => ({ retrievePage: vi.fn(), retrieveBlock: vi.fn() }));
vi.mock("@/lib/notion/client", () => notion);

const config = vi.hoisted(() => ({ notionConfigured: vi.fn(() => true) }));
vi.mock("@/lib/notion/config", async (original) => ({ ...(await original<object>()), notionConfigured: config.notionConfigured }));

import { fileVersion } from "@/lib/notion/properties";
import type { MediaRef } from "@/lib/notion/types";
import { FRESH_MS } from "./media";
import { currentUpstream, upstreamForRoute } from "./media-upstream";

const PAGE = "11111111-2222-3333-4444-555555555555";
const BLOCK = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const T0 = Date.parse("2026-12-01T12:00:00Z");
const later = (ms: number) => new Date(T0 + ms).toISOString();

const file = (url: string, expiry = later(60 * 60 * 1000)) => ({ type: "file", file: { url, expiry_time: expiry } });
const ref = (extra: Partial<MediaRef> = {}): MediaRef => ({ owner: "page", id: PAGE, field: "cover", v: "2026-11-01T00:00:00.000Z", ...extra });

let pageId = 0;
/** A fresh page id per test, since requests under way and the store are keyed by it. */
const freshPage = () => `11111111-2222-3333-4444-${String(++pageId).padStart(12, "0")}`;

beforeEach(() => {
  cache.kept.clear();
  cache.revalidateTag.mockClear();
  notion.retrievePage.mockReset();
  notion.retrieveBlock.mockReset();
  config.notionConfigured.mockReturnValue(true);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("upstreamForRoute and currentUpstream", () => {
  it("gives an outside file's address as it is, asking nobody", async () => {
    config.notionConfigured.mockReturnValue(false);
    expect(await upstreamForRoute(ref({ external: "https://example.com/a.png" }))).toBe("https://example.com/a.png");
    expect(notion.retrievePage).not.toHaveBeenCalled();
  });

  it("is undefined without Notion configured", async () => {
    config.notionConfigured.mockReturnValue(false);
    expect(await upstreamForRoute(ref())).toBeUndefined();
    expect(notion.retrievePage).not.toHaveBeenCalled();
  });

  it("finds a page's cover, icon and property files from one request, kept for the next", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValue({
      cover: file("https://s3.example/cover.jpg"),
      icon: { type: "external", external: { url: "https://icons.example/i.svg" } },
      properties: { Gallery: { files: [file("https://s3.example/g1.jpg"), { type: "external", external: { url: "https://x.example/g2.jpg" } }] }, Empty: { files: [] } },
    });
    const [cover, icon, second] = await Promise.all([
      upstreamForRoute(ref({ id })),
      upstreamForRoute(ref({ id, field: "icon" })),
      upstreamForRoute(ref({ id, field: "prop", prop: "Gallery", index: 1 })),
    ]);
    expect([cover, icon, second]).toEqual(["https://s3.example/cover.jpg", "https://icons.example/i.svg", "https://x.example/g2.jpg"]);
    expect(await upstreamForRoute(ref({ id, field: "prop", prop: "Gallery" }))).toBe("https://s3.example/g1.jpg");
    expect(notion.retrievePage).toHaveBeenCalledTimes(1);
    expect(notion.retrievePage).toHaveBeenCalledWith(id);
  });

  it("finds a block's own file, and a callout's custom emoji icon", async () => {
    notion.retrieveBlock.mockResolvedValue({ type: "callout", callout: { icon: { type: "custom_emoji", custom_emoji: { url: "https://emoji.example/e.png" } } } });
    expect(await upstreamForRoute({ owner: "block", id: BLOCK, field: "icon", v: "x" })).toBe("https://emoji.example/e.png");
    notion.retrieveBlock.mockResolvedValue({ type: "image", image: file("https://s3.example/block.png") });
    const other = "aaaaaaaa-bbbb-cccc-dddd-000000000001";
    expect(await upstreamForRoute({ owner: "block", id: other, field: "block", v: "x" })).toBe("https://s3.example/block.png");
  });

  it("asks Notion again once the kept answer is 50 minutes old", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/old.jpg", later(24 * 3600e3)) });
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/new.jpg", later(24 * 3600e3)) });
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/old.jpg");
    vi.setSystemTime(T0 + FRESH_MS - 1000);
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/old.jpg");
    vi.setSystemTime(T0 + FRESH_MS + 1000);
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/new.jpg");
    expect(notion.retrievePage).toHaveBeenCalledTimes(2);
    expect(cache.revalidateTag).toHaveBeenCalledWith(`media-owner:page:${id}`, { expire: 0 });
  });

  it("never uses a kept answer within a minute of its soonest expiry", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/dying.jpg", later(90 * 1000)), icon: file("https://s3.example/i.png") });
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/renewed.jpg") });
    // asked in this request: used whatever its expiry
    expect(await upstreamForRoute(ref({ id, field: "icon" }))).toBe("https://s3.example/i.png");
    vi.setSystemTime(T0 + 31 * 1000);
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/renewed.jpg");
  });

  it("asks again when the kept answer holds another version of the file", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/v1.jpg") });
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/v2.jpg") });
    expect(await upstreamForRoute(ref({ id, v: fileVersion("https://s3.example/v1.jpg", "") }))).toBe("https://s3.example/v1.jpg");
    expect(await upstreamForRoute(ref({ id, v: fileVersion("https://s3.example/v2.jpg", "") }))).toBe("https://s3.example/v2.jpg");
    expect(notion.retrievePage).toHaveBeenCalledTimes(2);
    // the old answer was let go, so the next request keeps a new one
    expect(cache.revalidateTag).toHaveBeenCalledWith(`media-owner:page:${id}`, { expire: 0 });
    expect(cache.kept.size).toBe(0);
  });

  it("does not compare versions made from a last edit rather than an address", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValue({ cover: file("https://s3.example/v1.jpg") });
    await upstreamForRoute(ref({ id }));
    expect(await upstreamForRoute(ref({ id, v: "2026-12-01T00:00:00.000Z" }))).toBe("https://s3.example/v1.jpg");
    expect(notion.retrievePage).toHaveBeenCalledTimes(1);
  });

  it("asks again for a file the kept answer does not hold at all", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValueOnce({ cover: null, properties: { Files: { files: [file("https://s3.example/1.pdf")] } } });
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/added.jpg"), properties: { Files: { files: [file("https://s3.example/1.pdf")] } } });
    expect(await upstreamForRoute(ref({ id, field: "prop", prop: "Files" }))).toBe("https://s3.example/1.pdf");
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/added.jpg");
    expect(notion.retrievePage).toHaveBeenCalledTimes(2);
  });

  it("asked afresh, skips the kept answer; only a route's replace lets it go, never a render's", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValue({ cover: file("https://s3.example/c.jpg") });
    await upstreamForRoute(ref({ id }));
    expect(await currentUpstream(ref({ id }))).toBe("https://s3.example/c.jpg");
    expect(cache.revalidateTag).not.toHaveBeenCalled();
    expect(await upstreamForRoute(ref({ id }), { replace: true })).toBe("https://s3.example/c.jpg");
    expect(cache.revalidateTag).toHaveBeenCalledWith(`media-owner:page:${id}`, { expire: 0 });
    expect(notion.retrievePage).toHaveBeenCalledTimes(3);
  });

  it("asked afresh for a render, gives the address even when it is missing, without asking twice", async () => {
    const id = freshPage();
    notion.retrievePage.mockResolvedValue({});
    expect(await currentUpstream(ref({ id }))).toBeUndefined();
    expect(notion.retrievePage).toHaveBeenCalledTimes(1);
  });

  it("does not remember a failure: the next request asks again", async () => {
    const id = freshPage();
    notion.retrievePage.mockRejectedValueOnce(new Error("rate limited"));
    notion.retrievePage.mockResolvedValueOnce({ cover: file("https://s3.example/ok.jpg") });
    await expect(upstreamForRoute(ref({ id }))).rejects.toThrow("rate limited");
    expect(await upstreamForRoute(ref({ id }))).toBe("https://s3.example/ok.jpg");
  });
});
