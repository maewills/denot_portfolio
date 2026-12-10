// @vitest-environment node
/**
 * The Art page's pictures set in Notion: what each chapter is handed
 * (./art-pictures.ts), how big a picture in Notion is
 * (src/lib/media/measured-size.ts), and what search engines are told
 * of the image-making (src/lib/seo/jsonld.ts).
 */
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const page = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn, revalidateTag: () => {} }));
vi.mock("@/lib/notion/client", () => ({ retrievePage: vi.fn(async () => page.current) }));

import { verifyMedia } from "@/lib/media/media";
import { measurePixelSize, cachedPixelSize } from "@/lib/media/measured-size";
import { outbound } from "@/lib/http/outbound";
import type { ArtPicture } from "@/lib/notion/rows";
import type { MediaRef } from "@/lib/notion/types";
import { chapterPictures } from "./art-pictures";
import { artJsonLd } from "@/lib/seo/jsonld";

const ID = "4296f6cc-b2c1-8172-984a-c3dd621e2dc3";
const ref = (prop: string, index = 0, more: Partial<MediaRef> = {}): MediaRef => ({ owner: "page", id: ID, field: "prop", prop, index, v: `v${index}`, ...more });

/** A picture of this many pixels, as a file host sends it. */
const png = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#c4520a" } }).png().toBuffer();

/** Answers for the files' host: by address, the bytes it sends. */
let files: Record<string, Buffer | number> = {};
const asked: string[] = [];

beforeEach(() => {
  vi.stubEnv("MEDIA_SIGNING_KEY", "a key for the tests");
  vi.stubEnv("NOTION_TOKEN", "ntn_test");
  vi.stubEnv("NOTION_DATABASE_ID", "1046f6ccb2c1826d8f6601b419bf949b");
  files = {};
  asked.length = 0;
  outbound.send = async (url) => {
    asked.push(url);
    const file = files[url];
    if (typeof file === "number") return new Response(null, { status: file });
    return file ? new Response(new Uint8Array(file), { headers: { "content-type": "image/png" } }) : new Response(null, { status: 404 });
  };
  // the row as Notion gives it now: each file's address, which expires
  page.current = {
    properties: {
      "Desktop Image": { files: [{ type: "file", file: { url: "https://files.example/wide.png?sig=1" } }, { type: "file", file: { url: "https://files.example/tall.png?sig=1" } }] },
      "Mobile Image": { files: [{ type: "file", file: { url: "https://files.example/phone.png?sig=1" } }] },
    },
  };
});

afterEach(() => {
  outbound.send = null;
  vi.unstubAllEnvs();
});

describe("a picture's size", () => {
  it("is read from the file Notion holds now", async () => {
    files["https://files.example/wide.png?sig=1"] = await png(1200, 800);
    files["https://files.example/tall.png?sig=1"] = await png(600, 900);
    expect(await measurePixelSize(ref("Desktop Image", 0))).toEqual({ width: 1200, height: 800 });
    expect(await measurePixelSize(ref("Desktop Image", 1))).toEqual({ width: 600, height: 900 });
    expect(asked).toEqual(["https://files.example/wide.png?sig=1", "https://files.example/tall.png?sig=1"]);
  });

  it("is read from an outside address as it is, without asking Notion", async () => {
    files["https://example.com/a.png"] = await png(300, 200);
    page.current = {};
    expect(await measurePixelSize(ref("Desktop Image", 0, { external: "https://example.com/a.png" }))).toEqual({ width: 300, height: 200 });
  });

  it("stands upright: a phone's photograph stored on its side is turned", async () => {
    files["https://files.example/wide.png?sig=1"] = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#000" } })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    expect(await measurePixelSize(ref("Desktop Image", 0))).toEqual({ width: 300, height: 400 });
  });

  it("is unknown for a file that is not a picture, or is gone", async () => {
    files["https://files.example/wide.png?sig=1"] = Buffer.from("%PDF-1.4 not a picture");
    expect(await measurePixelSize(ref("Desktop Image", 0))).toBeNull();
    expect(await measurePixelSize(ref("Desktop Image", 1))).toBeNull(); // 404
  });

  it("is not kept as unknown when the failure says nothing of the file", async () => {
    // Notion no longer lists it: the page that named it is about to be drawn again
    await expect(measurePixelSize(ref("Desktop Image", 5))).rejects.toThrow("no longer lists");
    // an address that may not be fetched (a private one) is refused, not measured
    await expect(measurePixelSize(ref("Desktop Image", 0, { external: "http://127.0.0.1/a.png" }))).rejects.toThrow("may not be fetched");
  });

  it("is unknown, and asked again later, when the host fails", async () => {
    files["https://files.example/wide.png?sig=1"] = 503;
    await expect(measurePixelSize(ref("Desktop Image", 0))).rejects.toThrow("503");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await cachedPixelSize(ref("Desktop Image", 0))).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("is not asked for at all without Notion", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    expect(await cachedPixelSize(ref("Desktop Image", 0))).toBeNull();
    expect(asked).toEqual([]);
  });
});

describe("a chapter's pictures set in Notion", () => {
  const art: Record<string, ArtPicture[]> = {
    dance: [
      { desktop: ref("Desktop Image", 0), mobile: ref("Mobile Image", 0), caption: "Giselle, 2009", alt: "Four dancers mid-leap" },
      { desktop: ref("Desktop Image", 1), caption: "Rehearsal", alt: null },
      { desktop: ref("Desktop Image", 2), caption: "", alt: null },
      { desktop: ref("Desktop Image", 3), caption: "A border", alt: "" },
    ],
  };

  it("are each a desktop picture, a phone's cut where there is one, its words and its shape", async () => {
    files["https://files.example/wide.png?sig=1"] = await png(1200, 800);
    files["https://files.example/tall.png?sig=1"] = await png(600, 900);
    files["https://files.example/phone.png?sig=1"] = await png(500, 1000);
    const pictures = await chapterPictures(art, "dance", (n) => `Dance: picture ${n}`);
    expect(pictures).toHaveLength(4);
    const [stage, rehearsal, unnamed, border] = pictures;
    expect(stage).toMatchObject({ desktop: { width: 1200, height: 800 }, mobile: { width: 500, height: 1000 }, caption: "Giselle, 2009", alt: "Four dancers mid-leap", shape: "wide" });
    expect(verifyMedia(stage.desktop.src.split("/")[2])).toMatchObject({ prop: "Desktop Image", index: 0 });
    expect(stage.desktop.src).toMatch(/\/dance-1$/);
    expect(stage.mobile?.src).toMatch(/\/dance-1-phone$/);
    // no alt text: its caption says what it is; with neither, the slot's words
    expect(rehearsal).toMatchObject({ alt: "Rehearsal", shape: "tall" });
    expect(rehearsal).not.toHaveProperty("mobile");
    // a file whose size can't be read has no shape, and no size to keep
    expect(unnamed).toMatchObject({ alt: "Dance: picture 3" });
    expect(unnamed).not.toHaveProperty("shape");
    expect(unnamed.desktop).not.toHaveProperty("width");
    // a picture marked as decoration stays so
    expect(border.alt).toBe("");
  });

  it("are none for a chapter its row gives none", async () => {
    expect(await chapterPictures(art, "fiction", () => "")).toEqual([]);
  });

  it("are told to search engines in place of the drawings, as they hang in their place", () => {
    type Collection = { hasPart: { "@type": string; name: string; image: string; description: string }[] };
    const [collection] = artJsonLd(
      {},
      {
        uploaded: [
          { desktop: { src: "/media/t.s/moth.png" }, caption: "The moth", alt: "A moth in coloured pencil" },
          { desktop: { src: "/media/u.v/owl.png" }, caption: "", alt: "An owl in ink" },
        ],
      },
    ) as unknown as [Collection];
    expect(collection.hasPart).toHaveLength(2);
    expect(collection.hasPart[0]).toMatchObject({ "@type": "VisualArtwork", name: "The moth", description: "A moth in coloured pencil", image: "https://denot.app/media/t.s/moth.png?w=1280" });
    // a picture with no caption is named by its alt text
    expect(collection.hasPart[1]).toMatchObject({ name: "An owl in ink", description: "An owl in ink" });
    // with none in Notion, the drawings are told
    const [drawings] = artJsonLd({}) as unknown as [Collection];
    expect(drawings.hasPart).toHaveLength(9);
    expect(drawings.hasPart[0].name).toBe("The black cat");
  });
});
