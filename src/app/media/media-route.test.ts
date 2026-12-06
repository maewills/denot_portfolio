// @vitest-environment node
/**
 * The media route against the stand-in Notion (e2e/support/fake-notion.mts):
 * it asks Notion where a file is now, fetches it, and resizes it.
 */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/** Next's data cache, in memory: kept by key, let go by tag. */
const store = vi.hoisted(() => new Map<string, { value: Promise<unknown>; tags: string[] }>());
/** While a page renders, Next refuses revalidateTag, as here. */
const render = vi.hoisted(() => ({ on: false }));
vi.mock("next/cache", () => ({
  unstable_cache:
    (fn: () => Promise<unknown>, key: string[], options: { tags?: string[] } = {}) =>
    () => {
      const k = key.join("|");
      if (!store.has(k)) store.set(k, { value: fn(), tags: options.tags ?? [] });
      return store.get(k)!.value;
    },
  revalidateTag: (tag: string) => {
    if (render.on) throw new Error(`Route used "revalidateTag ${tag}" during render which is unsupported`);
    for (const [k, entry] of store) if (entry.tags.includes(tag)) store.delete(k);
  },
}));

import { startFakeNotion, type FakeNotion } from "../../../e2e/support/fake-notion.mts";
import { mediaUrl } from "@/lib/media/media";
import { forgetCallers } from "@/lib/http/rate-limit";
import { readNote } from "@/lib/notion/rows";
import type { MediaRef, NotionRow } from "@/lib/notion/types";
import { GET } from "./[...parts]/route";

let fake: FakeNotion;

beforeAll(async () => {
  fake = await startFakeNotion();
  vi.stubEnv("NOTION_TOKEN", "ntn_test");
  vi.stubEnv("NOTION_DATABASE_ID", fake.databaseId);
  vi.stubEnv("NOTION_API_BASE_URL", fake.url);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await fake.close();
});
beforeEach(() => {
  render.on = false;
  store.clear();
  fake.requests.length = 0;
});

const get = (address: string) => {
  forgetCallers();
  const url = new URL(address, "https://denot.app");
  const parts = url.pathname.split("/").slice(2);
  return GET(new NextRequest(url), { params: Promise.resolve({ parts }) });
};

const notionApi = (path: string) =>
  fetch(`${fake.url}${path}`, { headers: { Authorization: "Bearer x", "Notion-Version": "2025-09-03" } }).then((r) => r.json());

/** The grid note as the site reads it now. */
async function gridNote() {
  return { note: readNote((await notionApi(`/v1/pages/${GRID}`)) as NotionRow)! };
}

let GRID = "";
beforeAll(async () => {
  const rows = (await (
    await fetch(`${fake.url}/v1/data_sources/6e2a1d1f-7b5c-4d3f-8a4b-2c3d4e5f6a71/query`, {
      method: "POST",
      headers: { Authorization: "Bearer x", "Notion-Version": "2025-09-03", "Content-Type": "application/json" },
      body: "{}",
    })
  ).json()) as { results: NotionRow[] };
  GRID = rows.results.find((r) => JSON.stringify(r.properties).includes("Haunting the grid"))!.id!;
});

const pageLookups = () => fake.requests.filter((r) => r === `GET /v1/pages/${GRID}`).length;

describe("/media", () => {
  it("serves a page's cover from Notion, as WebP at the width asked for, cached for a year", async () => {
    const { note } = await gridNote();
    fake.requests.length = 0;
    const res = await get(`${mediaUrl(note.cover!, "cover")}?w=640`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, s-maxage=31536000, immutable");
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const bytes = Buffer.from(await res.arrayBuffer());
    const sharp = (await import("sharp")).default;
    expect((await sharp(bytes).metadata()).width).toBe(640);
  });

  it("reads a picture's size during a render, asking Notion afresh and leaving the kept answer be", async () => {
    const { note } = await gridNote();
    expect((await get(mediaUrl(note.cover!, "cover"))).status).toBe(200);
    const kept = [...store.keys()];
    fake.requests.length = 0;
    render.on = true;
    const { measurePixelSize } = await import("@/lib/media/measured-size");
    const size = await measurePixelSize(note.cover!);
    expect(size?.width).toBeGreaterThan(0);
    expect(size?.height).toBeGreaterThan(0);
    expect(pageLookups()).toBe(1);
    expect([...store.keys()]).toEqual(kept);
  });

  it("asks Notion once for all of a page's pictures, whatever their versions", async () => {
    const { note } = await gridNote();
    const row = (await notionApi(`/v1/pages/${GRID}`)) as NotionRow;
    const { filesOf } = await import("@/lib/notion/properties");
    const image = filesOf(row, "Image")[0];
    expect(image.v).not.toBe(note.cover!.v);
    fake.requests.length = 0;
    expect((await get(mediaUrl(note.cover!, "cover"))).status).toBe(200);
    expect((await get(mediaUrl(image, "image"))).status).toBe(200);
    expect(pageLookups()).toBe(1);
  });

  it("asks Notion afresh, once, for a picture replaced since, and never answers it with the old one", async () => {
    const before = (await gridNote()).note.cover!;
    fake.requests.length = 0;
    expect((await get(mediaUrl(before, "cover"))).status).toBe(200);
    expect(pageLookups()).toBe(1);

    fake.replaceCover(GRID, "merge-cover.jpg");
    const after = (await gridNote()).note.cover!;
    expect(after.v).not.toBe(before.v);
    fake.requests.length = 0;
    const res = await get(`${mediaUrl(after, "cover")}?w=384`);
    expect(res.status).toBe(200);
    expect(pageLookups()).toBe(1);
    // the new picture (the merge game's tiles), not the old moonlit grid
    const sharp = (await import("sharp")).default;
    const { dominant } = await sharp(Buffer.from(await res.arrayBuffer())).stats();
    expect(dominant.r).toBeGreaterThan(150);

    fake.replaceCover(GRID, "grid-cover.jpg");
  });

  it("asks Notion afresh, once, for a file added since the answer was kept", async () => {
    const { filesOf } = await import("@/lib/notion/properties");
    const cover = (await gridNote()).note.cover!;
    fake.removeCover(GRID);
    const image = filesOf((await notionApi(`/v1/pages/${GRID}`)) as NotionRow, "Image")[0];
    fake.requests.length = 0;
    // the answer kept now holds no cover
    expect((await get(mediaUrl(image, "image"))).status).toBe(200);
    expect(pageLookups()).toBe(1);

    fake.replaceCover(GRID, "grid-cover.jpg");
    const added = (await gridNote()).note.cover!;
    fake.requests.length = 0;
    expect((await get(mediaUrl(added, "cover"))).status).toBe(200);
    expect(pageLookups()).toBe(1);
    expect(added.field).toBe(cover.field);
  });

  it("tries a failing host once more, and says how many times it was tried", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const external = (status: number): MediaRef => ({ owner: "page", id: GRID, field: "cover", v: "x", external: `${fake.url}/files/status/${status}` });
    const tries = (status: number) => fake.requests.filter((r) => r === `GET /files/status/${status}`).length;

    // failing on its side: worth one more try
    expect((await get(mediaUrl(external(503), "x.png"))).status).toBe(502);
    expect(tries(503)).toBe(2);
    expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/answered 503, twice: 127\.0\.0\.1:\d+$/));

    // an answer that will not change: asked once, and said so
    expect((await get(mediaUrl(external(410), "x.png"))).status).toBe(502);
    expect(tries(410)).toBe(1);
    expect(warn).toHaveBeenLastCalledWith(expect.stringMatching(/answered 410, once: /));

    // gone is the host's answer: a 404, and not worth a line
    warn.mockClear();
    expect((await get(mediaUrl(external(404), "x.png"))).status).toBe(404);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("serves a file inside a note, found through its block", async () => {
    const children = (await notionApi(`/v1/blocks/${GRID}/children?page_size=100`)) as { results: { id: string; type: string }[] };
    const pdf = children.results.find((b) => b.type === "pdf")!;
    const res = await get(mediaUrl({ owner: "block", id: pdf.id, field: "block", v: "x" }, "grid-template.pdf"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('inline; filename="grid-template.pdf"');
  });

  it("refuses an address the site did not sign", async () => {
    const ref: MediaRef = { owner: "page", id: GRID, field: "cover", v: "x", external: "https://evil.example/x.png" };
    const [, , token, name] = mediaUrl(ref, "x").split("/");
    const [body] = token.split(".");
    expect((await get(`/media/${body}.AAAAAAAAAAAAAAAAAAAAAA/${name}`)).status).toBe(404);
    expect((await get(`/media/${body}./${name}`)).status).toBe(404);
    expect((await get("/media/nonsense/x")).status).toBe(404);
  });

  it("is a quiet 404 when the page is gone by the time Notion is asked again", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // an answer kept from before the page was deleted, whose address now fails
    const id = "00000000-0000-0000-0000-0000000000aa";
    store.set(`media-owner-v4|page|${id}`, { value: Promise.resolve({ at: Date.now(), files: { cover: `${fake.url}/files/status/403` } }), tags: [] });
    const res = await get(mediaUrl({ owner: "page", id, field: "cover", v: "x" }, "cover"));
    expect(res.status).toBe(404);
    expect(fake.requests).toContain(`GET /v1/pages/${id}`);
    // nothing of the site's own in the log (Notion's client says its own word)
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/^\[media\]/));
    error.mockRestore();
    warn.mockRestore();
  });

  it("is a 404 for a file Notion does not have", async () => {
    const ref: MediaRef = { owner: "page", id: "00000000-0000-0000-0000-000000000000", field: "cover", v: "x" };
    expect((await get(mediaUrl(ref, "cover"))).status).toBe(404);
  });
});
