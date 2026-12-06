import type { NextRequest } from "next/server";

import { verifyMedia } from "@/lib/media/media";
import { MAX_RESIZE_BYTES, RESIZABLE, resizeToWebp, sourceAt } from "@/lib/media/media-resize";
import { mediaWidth } from "@/lib/media/media-sizes";
import { upstreamFor } from "@/lib/media/media-upstream";
import { fetchPublic } from "@/lib/http/outbound";
import { rateLimit } from "@/lib/http/rate-limit";
import { notionApiBaseUrl, notionRefusal } from "@/lib/notion/config";
import type { MediaRef } from "@/lib/notion/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * `/media/<token>/<name>`: a picture or file from Notion, served from this
 * site. With `?w=<width>`, a picture at that width (src/lib/media/media-sizes.ts).
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, app/media/[...parts]/route.ts).
 *
 * The token is signed by src/lib/media/media.ts when a page is rendered, so
 * this serves only files the site printed. It asks Notion for the file's
 * current address (Notion's expire after an hour), fetches it here, and
 * sends it on, so a reader's browser never contacts Notion's file host or
 * an image's outside host. The token changes whenever the file does, so the
 * answer is cached for a year, by the browser and by the host's CDN
 * (`s-maxage`).
 *
 * Where the file is now is src/lib/media/media-upstream.ts's to say.
 * Notion is asked once per page or block, not once per picture: one answer
 * holds the address of every file the page has (its cover, its icon, its
 * gallery), whatever each one's version, is shared by requests that arrive
 * together, and is used for 50
 * minutes of Notion's hour and never longer, nor past the minute before the
 * soonest `expiry_time` Notion gave with it. A file host that refuses an
 * address anyway (Notion's says 403 once one has expired), or can't be
 * reached, is tried once more, with an address Notion is asked for afresh
 * (`fetchWithRetry`).
 *
 * The file is fetched as src/lib/http/outbound.ts allows: https, a public host,
 * every redirect checked the same way, and each connection made to the
 * address that was checked.
 */
const MAX_BYTES = 100 * 1024 * 1024;

/** Shown in the browser rather than downloaded. */
const INLINE = /^(image\/(png|jpe?g|gif|webp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)|video\/|audio\/|application\/pdf$)/i;

/** Never served as themselves from this origin: they could run as a page. */
const DANGEROUS = /^(text\/html|application\/(xhtml\+xml|javascript|ecmascript|x-javascript)|text\/(javascript|ecmascript|xml)|application\/xml)/i;

/** Whether a file host's answer is worth one more try: it could not be
 *  reached, refused an address (expired, or signed for another moment), or
 *  failed on its side. A 404 is an answer, and so is a fetch not allowed. */
function retryable(upstream: Response | Error | null): boolean {
  if (upstream instanceof Error) return true;
  return upstream !== null && (upstream.status === 403 || upstream.status === 400 || upstream.status >= 500);
}

/** A host, for a log line: never the address, whose query holds a signature. */
function logHost(url: string): string {
  try {
    return new URL(url).host.replace(/[^\w.:-]/g, "");
  } catch {
    return "(no host)";
  }
}

/** A refusal, which nothing may cache: the next request may be answered. */
const refuse = (status: number, words: string) => new Response(words, { status, headers: { "Cache-Control": "no-store" } });

/** An answer that will not be read: let its connection go. */
const drop = (response: Response) => response.body?.cancel().catch(() => {});

/**
 * A file passed on as it arrives, and cut off past `max` bytes. A host need
 * not say how long its answer is, and may say less than it sends, so the
 * limit is counted, not taken on trust.
 */
function capped(body: ReadableStream<Uint8Array>, max: number): ReadableStream<Uint8Array> {
  let sent = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        sent += chunk.length;
        if (sent > max) controller.error(new Error("the file is larger than this site serves"));
        else controller.enqueue(chunk);
      },
    }),
  );
}
const notFound = () => refuse(404, "Not found");
const badGateway = () => refuse(502, "Bad gateway");

/** A file name safe inside a quoted header: letters, digits, dots, dashes. */
function safeName(raw: string): string {
  let name = raw;
  try {
    name = decodeURIComponent(raw);
  } catch {
    // a name that is not valid percent-encoding is used as it came
  }
  return name.replace(/[^\w.-]+/g, "-").slice(0, 80) || "file";
}

/** What every file is sent with, whatever it is. */
function fileHeaders(type: string, filename: string): Headers {
  return new Headers({
    "Content-Type": type,
    "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    "Content-Disposition": `${INLINE.test(type) ? "inline" : "attachment"}; filename="${filename}"`,
    "X-Content-Type-Options": "nosniff",
    // an SVG or a PDF opened on its own runs nothing from this origin
    "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
}

/**
 * A file read into memory, if it is no more than `max` bytes. A host need
 * not say how long its answer is, so the length is found by reading: past
 * `max` the reading stops, and `rest` is the whole file again, what was
 * read and then what was not, to be streamed on.
 */
async function readWhole(body: ReadableStream<Uint8Array>, max: number): Promise<{ whole: Buffer } | { rest: ReadableStream<Uint8Array> }> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size <= max) {
    const { done, value } = await reader.read();
    if (done) return { whole: Buffer.concat(chunks) };
    chunks.push(value);
    size += value.length;
  }
  return {
    rest: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
      },
      async pull(controller) {
        const { done, value } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      },
      cancel(reason) {
        return reader.cancel(reason);
      },
    }),
  };
}

/** What went wrong asking Notion, in words: what to do about a refusal, or else its message. */
const notionSaid = (error: unknown) => notionRefusal(error) ?? (error instanceof Error ? error.message : String(error));

/**
 * The file from its host, tried once more when the first answer is
 * `retryable`, with the address as Notion gives it now. Either the answer to
 * send on (`file`: ok, with a body) or the refusal to send instead.
 */
async function fetchWithRetry(
  ref: MediaRef,
  url: string,
  fetchFrom: (address: string) => Promise<Response | Error | null>,
): Promise<{ file: Response & { body: ReadableStream<Uint8Array> } } | { refusal: Response }> {
  let tries = 1;
  let asked = url;
  let upstream = await fetchFrom(url);
  // refused (an address past its time answers 403), failing, or out of reach
  if (retryable(upstream)) {
    if (upstream instanceof Response) void drop(upstream);
    let again: string | undefined = url;
    if (!ref.external) {
      try {
        again = await upstreamFor(ref, "replace");
      } catch (error) {
        console.error(`[media] Notion could not be asked again for a file: ${notionSaid(error)}`);
        again = undefined;
      }
    }
    if (again) {
      tries = 2;
      asked = again;
      upstream = await fetchFrom(again);
    }
  }
  // an address, or a redirect from it, that may not be fetched
  if (upstream === null) return { refusal: notFound() };
  if (upstream instanceof Response && upstream.ok && upstream.body) return { file: upstream as Response & { body: ReadableStream<Uint8Array> } };
  // a 404 is the host's answer: the file is gone, and that is not worth a line
  const gone = upstream instanceof Response && upstream.status === 404;
  if (!gone) {
    const what = upstream instanceof Error ? `could not be reached (${upstream.name})` : `answered ${upstream.status}`;
    console.warn(`[media] the file's host ${what}, ${tries === 2 ? "twice" : "once"}: ${logHost(asked)}`);
  }
  if (upstream instanceof Response) void drop(upstream);
  return { refusal: gone ? notFound() : badGateway() };
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ parts: string[] }> }) {
  const limited = rateLimit(req, { key: "media", max: 600, windowMs: 60_000 });
  if (limited) return limited;

  const [token, name = "file"] = (await params).parts ?? [];
  const ref = token ? verifyMedia(token) : null;
  if (!ref) return notFound();

  let url: string | undefined;
  try {
    url = await upstreamFor(ref);
  } catch (error) {
    // the page or block is gone from Notion: so is its file
    if ((error as { status?: number }).status === 404) return notFound();
    console.error(`[media] Notion could not be asked for a file: ${notionSaid(error)}`);
    return badGateway();
  }
  if (!url) return notFound();

  const range = req.headers.get("range");
  // the width asked for, if any: a host that sizes its own pictures is asked
  // for it, so the original never crosses the network
  const width = mediaWidth(Number(req.nextUrl.searchParams.get("w") ?? ""));
  const fetchFrom = (address: string) =>
    fetchPublic(
      range ? address : sourceAt(address, width),
      { headers: { Accept: "*/*", ...(range ? { Range: range } : {}) }, signal: AbortSignal.timeout(20_000), cache: "no-store" },
      // a stand-in Notion under test (e2e/support/fake-notion.mts); production has none
      { standIn: notionApiBaseUrl() },
    ).catch((error: unknown) => (error instanceof Error ? error : new Error(String(error))));

  const fetched = await fetchWithRetry(ref, url, fetchFrom);
  if ("refusal" in fetched) return fetched.refusal;
  const upstream = fetched.file;

  const length = Number(upstream.headers.get("content-length") ?? "0");
  if (length > MAX_BYTES) {
    void drop(upstream);
    return refuse(413, "Too large");
  }

  let type = (upstream.headers.get("content-type") ?? "application/octet-stream").split(";")[0].trim().toLowerCase();
  if (DANGEROUS.test(type)) type = "application/octet-stream";
  const filename = safeName(name);

  // A picture at the width asked for. Only a whole picture of a known,
  // bounded size is read into memory; anything else is streamed as it is.
  let body: ReadableStream<Uint8Array> = upstream.body;
  if (width && !range && upstream.status === 200 && RESIZABLE.test(type) && length <= MAX_RESIZE_BYTES) {
    const read = await readWhole(upstream.body, MAX_RESIZE_BYTES).catch((error: unknown) => {
      console.warn(`[media] a picture stopped arriving from its host: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    });
    if (!read) return badGateway();
    if ("whole" in read) {
      const made = await resizeToWebp(read.whole, width);
      const headers = made ? fileHeaders("image/webp", `${filename.replace(/\.[a-z0-9]+$/i, "")}.webp`) : fileHeaders(type, filename);
      const bytes = made ?? read.whole;
      headers.set("Content-Length", String(bytes.length));
      return new Response(new Uint8Array(bytes), { status: 200, headers });
    }
    // larger than it said, or than it should be: sent on as it is
    body = read.rest;
  }

  // fetch has already undone a host's compression, so the length it gave
  // is of bytes that are not the ones sent on
  const packed = upstream.headers.has("content-encoding");
  const passed = [...(packed ? [] : ["content-length"]), "content-range", "accept-ranges", "last-modified", "etag"];
  const headers = fileHeaders(type, filename);
  for (const header of passed) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  return new Response(capped(body, MAX_BYTES), { status: upstream.status, headers });
}
