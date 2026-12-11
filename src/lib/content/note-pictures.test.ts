// @vitest-environment node
/**
 * A note's pictures given their files' sizes (./note-pictures.ts), wherever
 * in the body they stand, and only where a size was read.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn, revalidateTag: () => {} }));

import type { ReadBlock } from "@/lib/notion/blocks";
import type { MediaRef } from "@/lib/notion/types";
import { withPictureSizes } from "./note-pictures";

const media = (id: string): MediaRef => ({ owner: "block", id, field: "block", v: "v1" });
const picture = (id: string): ReadBlock => ({ id, type: "image", image: { caption: [], media: media(id) } });
const words = (id: string, children?: ReadBlock[]): ReadBlock => ({ id, type: "toggle", toggle: { rich_text: [] }, ...(children ? { children } : {}) });

/** Sizes by block: what each picture's file would say. */
const SIZES: Record<string, { width: number; height: number } | null> = { wide: { width: 1600, height: 900 }, tall: { width: 900, height: 1600 }, unread: null };
const measure = vi.fn(async (ref: MediaRef) => SIZES[ref.id] ?? null);

describe("withPictureSizes", () => {
  it("gives each picture its file's size, inside toggles and columns too, and leaves every other block as it was", async () => {
    const blocks = [picture("wide"), words("a", [words("b", [picture("tall")])]), words("c")];
    const sized = await withPictureSizes(blocks, measure);
    expect(sized[0].image).toEqual({ caption: [], media: media("wide"), size: { width: 1600, height: 900 } });
    expect(sized[1].children![0].children![0].image).toMatchObject({ size: { width: 900, height: 1600 } });
    expect(sized[2]).toEqual(words("c"));
    // the blocks it was given are not changed
    expect(blocks[0].image).not.toHaveProperty("size");
  });

  it("draws a picture whose size could not be read as before, without one", async () => {
    const [unread] = await withPictureSizes([picture("unread")], measure);
    expect(unread).toEqual(picture("unread"));
  });

  it("asks nothing for a note without pictures, or a picture block without a file", async () => {
    measure.mockClear();
    await withPictureSizes([words("a", [words("b")]), { id: "gone", type: "image", image: { caption: [] } }], measure);
    expect(measure).not.toHaveBeenCalled();
  });
});
