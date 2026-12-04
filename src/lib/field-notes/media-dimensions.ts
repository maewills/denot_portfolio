/**
 * How big a picture in Notion is, standing upright: its width and height.
 *
 * Notion's API says nothing of a file's size, and a page that places a
 * picture well needs it: the Art page frames a landscape and a portrait
 * differently, and keeps a picture's place on the page while it loads. So
 * the file is fetched once, here on the server, as the media route fetches
 * it (src/app/media/[...parts]/route.ts), and its header read with `sharp`.
 *
 * The answer is kept as long as the file is the same: the key carries the
 * file's version (MediaRef.v), which a new upload changes. A failure to
 * reach Notion or the file is not kept, so the next render asks again; a
 * file that is not a picture `sharp` can read is kept as unknown.
 *
 * Server only: it asks Notion, and fetches.
 */
import { unstable_cache } from "next/cache"

import { MAX_RESIZE_BYTES } from "@/lib/field-notes/media-resize"
import { fetchPublic } from "@/lib/field-notes/outbound"
import { retrievePage } from "@/lib/notion/client"
import { notionApiBaseUrl, notionConfigured } from "@/lib/notion/config"
import type { MediaRef } from "@/lib/notion/types"

export type PixelSize = { width: number; height: number }

type FileValue = { type?: string; file?: { url?: string }; external?: { url?: string } }

/** The file's address now: an outside one as it is, Notion's asked for afresh. */
async function addressOf(ref: MediaRef): Promise<string | undefined> {
  if (ref.external) return ref.external
  if (ref.owner !== "page" || ref.field !== "prop" || !ref.prop) return undefined
  const page = (await retrievePage(ref.id)) as { properties?: Record<string, { files?: FileValue[] } | undefined> }
  const file = page.properties?.[ref.prop]?.files?.[ref.index ?? 0]
  return file?.type === "external" ? file.external?.url : file?.file?.url
}

/** The size a header says, turned upright when the picture is stored on its
 *  side (EXIF orientations 5 to 8, as a phone's photographs are). */
async function sizeOf(bytes: Buffer): Promise<PixelSize | null> {
  const sharp = await import("sharp").then(
    (module) => (module as { default?: typeof import("sharp").default }).default ?? (module as unknown as typeof import("sharp").default),
    () => null,
  )
  if (!sharp) return null
  try {
    // the header only: nothing is decoded
    const { width, height, orientation } = await sharp(bytes, { failOn: "none" }).metadata()
    if (!width || !height) return null
    return orientation && orientation >= 5 ? { width: height, height: width } : { width, height }
  } catch {
    return null
  }
}

/** Enough of a picture to read its size: a header comes first, so the head
 *  is tried before the whole is read (at most MAX_RESIZE_BYTES). */
async function read(body: ReadableStream<Uint8Array>): Promise<PixelSize | null> {
  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  let tried = false
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (value) {
        chunks.push(value)
        size += value.length
      }
      if (done || size > MAX_RESIZE_BYTES) return done ? sizeOf(Buffer.concat(chunks)) : null
      if (!tried && size >= 256 * 1024) {
        tried = true
        const head = await sizeOf(Buffer.concat(chunks))
        if (head) return head
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
}

/** The picture's size, or null when it is not a picture that can be read.
 *  Throws when Notion or the file's host could not be reached. */
export async function measurePicture(ref: MediaRef): Promise<PixelSize | null> {
  const address = await addressOf(ref)
  if (!address) return null
  const response = await fetchPublic(
    address,
    { headers: { Accept: "image/*" }, signal: AbortSignal.timeout(20_000), cache: "no-store" },
    // a stand-in Notion under test (e2e/support/fake-notion.mts); production has none
    { standIn: notionApiBaseUrl() },
  )
  if (!response) return null
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {})
    if (response.status === 404 || response.status === 415) return null
    throw new Error(`the file's host answered ${response.status}`)
  }
  return read(response.body)
}

/** The picture's size, kept for as long as the file is the same; null when
 *  it is not known (yet). */
export async function pictureSize(ref: MediaRef): Promise<PixelSize | null> {
  if (!ref.external && !notionConfigured()) return null
  const key = ["picture-size-v1", ref.owner, ref.id, ref.field, ref.prop ?? "", String(ref.index ?? 0), ref.v, ref.external ?? ""]
  try {
    return await unstable_cache(() => measurePicture(ref), key, { revalidate: false })()
  } catch (error) {
    console.warn(`[media] a picture's size could not be read: ${error instanceof Error ? error.message : String(error)}`)
    return null
  }
}
