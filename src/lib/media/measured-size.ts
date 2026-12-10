/**
 * How big a picture in Notion is, standing upright: its width and height in
 * pixels, measured from the file itself (`measurePixelSize`) and kept for as
 * long as the file is the same (`cachedPixelSize`). (The widths a picture is
 * displayed at are ./display-widths.ts.)
 *
 * Notion's API says nothing of a file's size, and a page that places a
 * picture well needs it: the Art page frames a landscape and a portrait
 * differently, and keeps a picture's place on the page while it loads. So
 * the file is fetched once, here on the server, as the media route fetches
 * it (src/app/media/[...parts]/route.ts), and its header read with `sharp`.
 *
 * The answer is kept as long as the file is the same: the key carries the
 * file's version (MediaRef.v), which a new upload changes. Only an answer
 * about the file itself is kept: its size, or unknown for a file that is not
 * a picture `sharp` can read (or is gone, a 404). A failure that says nothing
 * of the file (Notion or its host not reached, the fetch refused, Notion no
 * longer listing it, `sharp` not loading) is not kept, so the next render
 * asks again.
 *
 * Server only: it asks Notion, and fetches.
 */
import { unstable_cache } from "next/cache";

import { loadSharp, MAX_RESIZE_BYTES } from "@/lib/media/media-resize";
import { fetchPublic } from "@/lib/http/outbound";
import { notionApiBaseUrl, notionConfigured } from "@/lib/notion/config";
import { orElse } from "@/lib/notion/next-signal";
import type { MediaRef } from "@/lib/notion/types";
import { currentUpstream } from "./media-upstream";
import { errorText, logFor } from "@/lib/log/log";

const log = logFor("media");

export type PixelSize = { width: number; height: number };

/** The size a header says, turned upright when the picture is stored on its
 *  side (EXIF orientations 5 to 8, as a phone's photographs are). */
async function sizeOf(bytes: Buffer): Promise<PixelSize | null> {
  const sharp = await loadSharp();
  // says nothing of the picture, so it throws, and the size is asked for again
  if (!sharp) throw new Error("sharp could not be loaded");
  try {
    // the header only: nothing is decoded
    const { width, height, orientation } = await sharp(bytes, { failOn: "none" }).metadata();
    if (!width || !height) return null;
    return orientation && orientation >= 5 ? { width: height, height: width } : { width, height };
  } catch (error) {
    // bytes sharp cannot read: no size, kept as none (the file is the same
    // file next time), with the cause left in the log
    log.warn(`A picture's size could not be read from its file: ${errorText(error)}`);
    return null;
  }
}

/** Enough of a picture to read its size: a header comes first, so the head
 *  is tried before the whole is read (at most MAX_RESIZE_BYTES). */
async function read(body: ReadableStream<Uint8Array>): Promise<PixelSize | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let tried = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (value) {
        chunks.push(value);
        size += value.length;
      }
      if (done || size > MAX_RESIZE_BYTES) return done ? sizeOf(Buffer.concat(chunks)) : null;
      if (!tried && size >= 256 * 1024) {
        tried = true;
        const head = await sizeOf(Buffer.concat(chunks));
        if (head) return head;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/** The picture's pixel size, measured now from its file (fetched, every
 *  call), or null when it is not a picture that can be read. Throws for anything that says nothing of the file itself (the header
 *  comment lists them), so `cachedPixelSize` never keeps it. */
export async function measurePixelSize(ref: MediaRef): Promise<PixelSize | null> {
  // as Notion gives it this moment: an address kept for another request may be
  // near its hour. Read during a render, so the kept answer is left be.
  const address = await currentUpstream(ref);
  if (!address) throw new Error("Notion no longer lists the file");
  const fetched = await fetchPublic(
    address,
    { headers: { Accept: "image/*" }, signal: AbortSignal.timeout(20_000), cache: "no-store" },
    // a stand-in Notion under test (e2e/support/fake-notion.mts); production has none
    { standIn: notionApiBaseUrl() },
  );
  if (fetched.kind === "refused") throw new Error("the file's address may not be fetched");
  if (fetched.kind === "unreachable") throw fetched.error;
  const { response } = fetched;
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {});
    if (response.status === 404 || response.status === 415) return null;
    throw new Error(`the file's host answered ${response.status}`);
  }
  return read(response.body);
}

/** The picture's pixel size, measured once and cached for as long as the
 *  file is the same; null when it is not known (yet). What pages use. */
export async function cachedPixelSize(ref: MediaRef): Promise<PixelSize | null> {
  if (!ref.external && !notionConfigured()) return null;
  const key = ["picture-size-v1", ref.owner, ref.id, ref.field, ref.prop ?? "", String(ref.index ?? 0), ref.v, ref.external ?? ""];
  return orElse(unstable_cache(() => measurePixelSize(ref), key, { revalidate: false }), null, log, "a picture's size could not be read");
}
