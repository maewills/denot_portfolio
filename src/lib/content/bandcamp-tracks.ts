/**
 * A chapter's tracks on Bandcamp, ready to hang in their frames on the Art
 * page (src/app/art, src/components/art/ArtTrack.tsx).
 *
 * Bandcamp's player is addressed by a track's number, which only the track's
 * own page says (src/lib/media/bandcamp.ts). So the page is fetched here, on
 * the server, as the media route fetches an outside picture
 * (src/lib/http/outbound.ts: https, a public host, every redirect checked),
 * and what it says is kept for a day. A track put in Notion plays as soon as
 * the Art page is next drawn, with nothing to look up by hand.
 *
 * Its cover is passed on through this site's media route, signed as an
 * outside picture in Notion is (src/lib/media/media.ts), so the visitor's
 * browser contacts nobody but this site until play is pressed.
 *
 * A page that says the track is gone (404, 410) is kept as that for the day;
 * a failure that says nothing of the track (Bandcamp not reached, an error
 * on its side) is not kept, so the next drawing asks again. Either way the
 * frame still leads to the track: a card with its name, opening it on
 * Bandcamp.
 *
 * Server only: it fetches.
 */
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";

import { fetchPublic } from "@/lib/http/outbound";
import { mediaUrl } from "@/lib/media/media";
import { bandcampPlayerUrl, bandcampTrackFor, readBandcampPage, slugWords, type BandcampPage, type BandcampTrackAddress } from "@/lib/media/bandcamp";
import { orElse } from "@/lib/notion/next-signal";
import type { ChapterTrack } from "@/lib/site/art";
import { logFor } from "@/lib/log/log";

const log = logFor("bandcamp");

/** A track as its frame shows it. */
export type FramedTrack = {
  /** its page on Bandcamp: where the frame leads when its player cannot be shown */
  url: string;
  /** the caption under its frame: its slot's words, else its name on Bandcamp, else its address's */
  caption: string;
  /** Bandcamp's player for it, once its number is known */
  player?: string;
  /** its cover, from this site, shown until play is pressed */
  cover?: string;
  /** its words, line by line, when its page on Bandcamp gives them: shown under its frame */
  lyrics?: string;
};

/**
 * A stand-in Bandcamp under test (e2e/support/fake-notion.mts serves one): a
 * track's page is asked for at `<stand-in>/<host>/track/<name>`. Production
 * has none.
 */
export const bandcampStandIn = (): string | undefined => process.env.BANDCAMP_STAND_IN?.trim().replace(/\/+$/, "") || undefined;

/** The most of a page read: Bandcamp's are a few hundred kilobytes, and what is wanted is in the head. */
const MAX_PAGE_BYTES = 3 * 1024 * 1024;

/** A day: how long a track's page is taken at its word. */
const DAY = 24 * 60 * 60;

/** The start of a page, as text: at most MAX_PAGE_BYTES, the rest let go. */
async function headOf(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (size < MAX_PAGE_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_PAGE_BYTES));
}

/**
 * What a track's page on Bandcamp says of it, fetched now; null when Bandcamp
 * says there is no such track, or its page does not say its number. Throws
 * for anything that says nothing of the track, so it is never kept.
 */
export async function fetchBandcampPage(track: BandcampTrackAddress): Promise<BandcampPage | null> {
  const standIn = bandcampStandIn();
  const address = standIn ? `${standIn}/${track.host}/track/${track.slug}` : track.url;
  const fetched = await fetchPublic(
    address,
    // a plain request for the page, as a browser's link preview makes
    { headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (compatible; link preview)" }, signal: AbortSignal.timeout(10_000), cache: "no-store" },
    { standIn },
  );
  if (fetched.kind === "refused") throw new Error("the track's address may not be fetched");
  if (fetched.kind === "unreachable") throw fetched.error;
  const { response } = fetched;
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {});
    if (response.status === 404 || response.status === 410) return null;
    throw new Error(`Bandcamp answered ${response.status}`);
  }
  return readBandcampPage(await headOf(response.body), address) ?? null;
}

/** What a track's page says, fetched once and kept for a day; null while it is not known. */
export function cachedBandcampPage(track: BandcampTrackAddress): Promise<BandcampPage | null> {
  return orElse(
    unstable_cache(() => fetchBandcampPage(track), ["bandcamp-track-v2", track.url, bandcampStandIn() ?? ""], { revalidate: DAY }),
    null,
    log,
    `Bandcamp's page for ${track.url} could not be read`,
  );
}

const digest = (text: string) => createHash("sha256").update(text).digest("hex");

/** A track's cover, as an address on this site (the media route), signed as an outside picture in Notion is. */
export function coverUrl(cover: string, track: BandcampTrackAddress): string {
  const hash = digest(cover);
  return mediaUrl({ owner: "block", id: hash.slice(0, 32), field: "block", v: hash.slice(32, 48), external: cover, name: `${track.slug}.jpg` });
}

/** A track ready for its frame, from what its page says (`page`, null while not known). */
export function framedTrack(track: ChapterTrack, page: BandcampPage | null): FramedTrack {
  const address = bandcampTrackFor(track.url)!;
  return {
    url: address.url,
    caption: track.caption || page?.title || slugWords(address.slug),
    ...(page ? { player: bandcampPlayerUrl(page.id) } : {}),
    ...(page?.cover ? { cover: coverUrl(page.cover, address) } : {}),
    ...(page?.lyrics ? { lyrics: page.lyrics } : {}),
  };
}

/** A chapter's tracks (src/lib/site/art.ts, chapterTracks), each with its player and its cover once Bandcamp has said them. */
export async function framedTracks(tracks: readonly ChapterTrack[]): Promise<FramedTrack[]> {
  return Promise.all(
    tracks.map(async (track) => {
      const address = bandcampTrackFor(track.url);
      if (!address) throw new Error(`not a Bandcamp track: ${track.url}`);
      return framedTrack(track, await cachedBandcampPage(address));
    }),
  );
}
