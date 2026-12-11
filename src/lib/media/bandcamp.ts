/**
 * Recognising a track on Bandcamp, and the player that plays it in a frame on
 * the Art page (src/components/art/ArtTrack.tsx).
 *
 * Bandcamp's player is addressed by the track's number, and a track's
 * address (`https://<artist>.bandcamp.com/track/<name>`) does not hold it.
 * The track's own page says it: in its properties (`bc-page-properties`)
 * and in the player it offers sites that show it (`og:video`).
 * `readBandcampPage` reads it there, with the track's name and its cover;
 * src/lib/content/bandcamp-tracks.ts fetches the page, on the server, at
 * most once a day.
 *
 * Plain functions of their arguments, so they are tested without the network.
 */
import { parseUrl } from "@/lib/site-url";

/** A track's address on Bandcamp, tidied: https, no query, no fragment. */
export type BandcampTrackAddress = { url: string; host: string; slug: string };

/** A track's page as the player needs it. */
export type BandcampPage = {
  /** the track's number on Bandcamp: what its player is addressed by */
  id: string;
  /** its name, as the page gives it */
  title?: string;
  /** whose it is, as the page gives it */
  artist?: string;
  /** its cover's address, when it is Bandcamp's own picture (or the page's own host's) */
  cover?: string;
  /** its words, line by line, when its page gives them: the text a song is heard as (WCAG 1.2.1) */
  lyrics?: string;
};

/** An artist's own address on Bandcamp: `<artist>.bandcamp.com`. */
const ARTIST_HOST = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\.bandcamp\.com$/;

/** A track's name in its address. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/i;

/**
 * The Bandcamp track an address names, or undefined for anything else: an
 * album, an artist's page, another site. Copied with Bandcamp's own tags
 * (`?from=embed`, `?t=1`) or without https, it is the same track.
 */
export function bandcampTrackFor(raw: string | undefined): BandcampTrackAddress | undefined {
  const url = parseUrl((raw ?? "").trim());
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.port) return undefined;
  const host = url.hostname.toLowerCase();
  if (!ARTIST_HOST.test(host) || host === "www.bandcamp.com") return undefined;
  const [, kind, slug, ...rest] = url.pathname.replace(/\/+$/, "").split("/");
  if (kind !== "track" || !slug || !SLUG.test(slug) || rest.length) return undefined;
  const name = slug.toLowerCase();
  return { url: `https://${host}/track/${name}`, host, slug: name };
}

/** Whether `raw` is the address of a Bandcamp track. */
export const isBandcampTrack = (raw: string | undefined): boolean => bandcampTrackFor(raw) !== undefined;

/**
 * The artist's home page on Bandcamp (`https://<artist>.bandcamp.com`) for
 * any https address of theirs there, a track, an album or their music page;
 * undefined for anything else (`bandcamp.com` itself, another site).
 */
export function bandcampArtistHome(raw: string | undefined): string | undefined {
  const url = parseUrl((raw ?? "").trim());
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
  const host = url.hostname.toLowerCase();
  return ARTIST_HOST.test(host) && host !== "www.bandcamp.com" ? `https://${host}` : undefined;
}

/** A track's name in words, from its address alone: `tonights-a-drum`, "Tonights a drum". */
export function slugWords(slug: string): string {
  const words = slug.replace(/-+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "";
}

/** The few entities a page's attributes are written with, undone. */
function unescapeHtml(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|quot|apos|amp|lt|gt|nbsp);/gi, (whole, entity: string) => {
    const name = entity.toLowerCase();
    if (name.startsWith("#x")) return safeChar(parseInt(name.slice(2), 16), whole);
    if (name.startsWith("#")) return safeChar(parseInt(name.slice(1), 10), whole);
    return { quot: '"', apos: "'", amp: "&", lt: "<", gt: ">", nbsp: " " }[name] ?? whole;
  });
}

const safeChar = (code: number, whole: string): string => (Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole);

/** A tag's attributes, by name in lower case, their values unescaped. */
function attributesOf(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, name, double, single, bare] of tag.matchAll(/([a-z_:][-a-z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
    out[name.toLowerCase()] ??= unescapeHtml(double ?? single ?? bare ?? "");
  }
  return out;
}

/** Every `<meta>` in the page, by its `name` or `property`: the first of each. */
function metasOf(html: string): Map<string, string> {
  const metas = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributesOf(tag);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (key && attrs.content !== undefined && !metas.has(key)) metas.set(key, attrs.content);
  }
  return metas;
}

/** A track's number in the address of Bandcamp's player. */
const PLAYER_TRACK = /\/EmbeddedPlayer\/(?:[^?#]*\/)?track=(\d{1,20})(?:\/|$|[?#])/i;

/** The track's number, from the page's properties, or else from the player it offers. */
function trackNumber(metas: Map<string, string>): string | undefined {
  const properties = metas.get("bc-page-properties");
  if (properties) {
    try {
      const said = JSON.parse(properties) as { item_type?: unknown; item_id?: unknown };
      // "t" a track; an album's page ("a") is not a track's
      if (said.item_type === "t" && (typeof said.item_id === "number" || typeof said.item_id === "string") && /^\d{1,20}$/.test(String(said.item_id))) {
        return String(said.item_id);
      }
      if (said.item_type !== undefined && said.item_type !== "t") return undefined;
    } catch {
      // not what Bandcamp writes there: the player's address may still say it
    }
  }
  for (const key of ["og:video:secure_url", "og:video", "og:video:url", "twitter:player"]) {
    const id = PLAYER_TRACK.exec(metas.get(key) ?? "")?.[1];
    if (id) return id;
  }
  return undefined;
}

/** A cover the site may pass on: Bandcamp's own picture host (`*.bcbits.com`), over https, or the page's own host. */
function coverFrom(raw: string | undefined, page: URL | undefined): string | undefined {
  const url = parseUrl((raw ?? "").trim());
  if (!url) return undefined;
  const bandcamps = url.protocol === "https:" && (url.hostname === "bcbits.com" || url.hostname.endsWith(".bcbits.com"));
  return bandcamps || (page && url.origin === page.origin) ? url.toString() : undefined;
}

/** The most of a song's words kept: a long song's run to a few thousand characters. */
const MAX_LYRICS = 20_000;

/** Words as lines: each line's spaces closed up, no blank line at either end, no more than one blank line between verses. */
function asLines(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[\t ]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_LYRICS);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " " };
const unescape = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });

/**
 * A song's words, as its page gives them: in its structured data (a
 * recording of a composition whose lyrics are the text), or else in the
 * page's own block of them (`lyricsText`). Undefined when it gives none,
 * as an instrumental's page does.
 */
function lyricsOf(html: string): string | undefined {
  for (const [, json] of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const said = JSON.parse(json) as { recordingOf?: { lyrics?: { text?: unknown } } };
      const text = said?.recordingOf?.lyrics?.text;
      if (typeof text === "string" && text.trim()) return asLines(text);
    } catch {
      // not data this reads; the page's own block may still say them
    }
  }
  const block = /<div[^>]*class=["'][^"']*\blyricsText\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(html)?.[1];
  if (!block) return undefined;
  const text = asLines(unescape(block.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")));
  return text || undefined;
}

/**
 * What a track's page on Bandcamp says of it: its number, its name and whose
 * it is (its share title, "<name>, by <artist>"), its cover, and its words
 * when it has them. Undefined when the page is not a track's, or does not
 * say its number.
 * `pageUrl`: where the page was fetched from, whose own pictures may be its cover.
 */
export function readBandcampPage(html: string, pageUrl?: string): BandcampPage | undefined {
  const metas = metasOf(html);
  const id = trackNumber(metas);
  if (!id) return undefined;
  const shared = (metas.get("og:title") ?? metas.get("title") ?? "").replace(/\s+/g, " ").trim();
  const by = shared.lastIndexOf(", by ");
  const title = (by > 0 ? shared.slice(0, by) : shared).trim();
  const artist = by > 0 ? shared.slice(by + 5).trim() : "";
  const cover = coverFrom(metas.get("og:image"), parseUrl(pageUrl ?? "") ?? undefined);
  const lyrics = lyricsOf(html);
  return { id, ...(title ? { title } : {}), ...(artist ? { artist } : {}), ...(cover ? { cover } : {}), ...(lyrics ? { lyrics } : {}) };
}

/**
 * Bandcamp's colours for a player in a frame: the frame's cream paper, which
 * shows through it (`transparent`) and sets the words dark, and its links in
 * the site's pumpkin. Fixed, as the frames' wood is: the player cannot read
 * the season.
 */
export const PLAYER_PAPER = "fbf3dc";
export const PLAYER_LINK = "c4520a";

/**
 * Bandcamp's large player for a track: its cover, then its name, whose it
 * is, play, and where it has got to. As wide as it is hung; its words take
 * up to 120 pixels under the cover (src/app/site-pages.css, `.pg-track`).
 */
export function bandcampPlayerUrl(id: string): string {
  if (!/^\d{1,20}$/.test(id)) throw new Error(`not a Bandcamp track number: ${id}`);
  return `https://bandcamp.com/EmbeddedPlayer/track=${id}/size=large/bgcol=${PLAYER_PAPER}/linkcol=${PLAYER_LINK}/tracklist=false/transparent=true/`;
}
