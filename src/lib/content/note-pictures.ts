/**
 * The pictures in a note's body, each with the size of its file, so the page
 * keeps its place before it arrives: Notion's API says nothing of a
 * picture's size, and a picture drawn without one is a line high until it
 * loads, then pushes everything under it down the screen.
 *
 * Each size is read from the file once and kept for as long as the file is
 * the same (src/lib/media/measured-size.ts, as the Art page's pictures are).
 * A picture whose size cannot be read yet is drawn as before, without one,
 * and the next render asks again.
 *
 * Server only: it fetches the files.
 */
import type { ReadBlock } from "@/lib/notion/blocks";
import { cachedPixelSize, type PixelSize } from "@/lib/media/measured-size";
import { payloadOf } from "@/lib/notion/payloads";
import type { MediaRef } from "@/lib/notion/types";

/** The blocks as they were, each picture's payload given its `size` where
 *  its file says it; pictures inside toggles, columns and callouts too. */
export async function withPictureSizes(blocks: ReadBlock[], measure: (ref: MediaRef) => Promise<PixelSize | null> = cachedPixelSize): Promise<ReadBlock[]> {
  return Promise.all(
    blocks.map(async (block) => {
      const image = block.type === "image" ? payloadOf(block, "image") : undefined;
      const [children, size] = await Promise.all([
        block.children ? withPictureSizes(block.children, measure) : undefined,
        image?.media ? measure(image.media) : null,
      ]);
      return {
        ...block,
        ...(children ? { children } : {}),
        ...(image && size ? { image: { ...image, size } } : {}),
      };
    }),
  );
}
