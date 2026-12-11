/**
 * `/media/<token>/<name>`: a picture or file from Notion, served from this
 * site. With `?w=<width>`, a picture at that width (src/lib/media/display-widths.ts).
 *
 * The token is signed by src/lib/media/media.ts when a page is rendered, so
 * this serves only files the site printed. It asks Notion for the file's
 * current address (Notion's expire after an hour), fetches it here, and
 * sends it on, so a reader's browser never contacts Notion's file host or
 * an image's outside host. The token changes whenever the file does, so the
 * answer is cached for a year, by the browser and by the host's CDN
 * (`s-maxage`).
 *
 * Where the file is now, and how long Notion's answer is kept, is
 * src/lib/media/media-upstream.ts's to say. A file host that refuses an
 * address anyway (Notion's says 403 once one has expired), or can't be
 * reached, is tried once more, with an address Notion is asked for afresh
 * (`fetchWithRetry`).
 *
 * The file is fetched as src/lib/http/outbound.ts allows: https, a public host,
 * every redirect checked the same way, and each connection made to the
 * address that was checked.
 */
import type { NextRequest } from "next/server";

import { captionType } from "@/lib/media/captions";
import { verifyMedia } from "@/lib/media/media";
import { MAX_RESIZE_BYTES, RESIZABLE, resizeToWebp, sourceAt } from "@/lib/media/media-resize";
import { mediaWidth } from "@/lib/media/display-widths";
import { upstreamForRoute } from "@/lib/media/media-upstream";
import { fetchPublic, type Fetched } from "@/lib/http/outbound";
import { rateLimit } from "@/lib/http/rate-limit";
import { isNotionNotFound, notionApiBaseUrl, notionErrorText } from "@/lib/notion/config";
import type { MediaRef } from "@/lib/notion/types";
import { errorText, logFor } from "@/lib/log/log";
import { decodedOrRaw, parseUrl } from "@/lib/site-url";

const log = logFor("media");

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The largest file passed on, 100 MB: one that says it is larger is refused,
 *  and a body that runs past it is cut off there. */
const MAX_BYTES = 100 * 1024 * 1024;

/** Shown in the browser rather than downloaded. */
const INLINE = /^(image\/(png|jpe?g|gif|webp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)|video\/|audio\/|application\/pdf$|text\/vtt$)/i;

/** Never served as themselves from this origin: they could run as a page. */
const DANGEROUS = /^(text\/html|application\/(xhtml\+xml|javascript|ecmascript|x-javascript)|text\/(javascript|ecmascript|xml)|application\/xml)/i;

/** Whether a file host's answer is worth one more try: it could not be
 *  reached, refused an address (expired, or signed for another moment), or
 *  failed on its side. A 404 is an answer, and so is a fetch not allowed. */
function retryable(fetched: Fetched): boolean {
  if (fetched.kind === "unreachable") return true;
  const status = fetched.kind === "answer" ? fetched.response.status : 0;
  return status === 403 || status === 400 || status >= 500;
}

/** A host, for a log line: never the address, whose query holds a signature. */
function logHost(url: string): string {
  return parseUrl(url)?.host.replace(/[^\w.:-]/g, "") ?? "(no host)";
}

/** A refusal, which nothing may cache: the next request may be answered. */
const refuse = (status: number, words: string) => new Response(words, { status, headers: { "Cache-Control": "no-store" } });
const notFound = () => refuse(404, "Not found");
const badGateway = () => refuse(502, "Bad gateway");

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

/** A file name safe inside a quoted header: letters, digits, dots, dashes. */
function safeName(raw: string): string {
  return decodedOrRaw(raw).replace(/[^\w.-]+/g, "-").slice(0, 80) || "file";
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

/**
 * A picture at `width`: read whole (it said it was small enough) and made a
 * WebP, or sent as it came when it cannot be. One that runs past
 * MAX_RESIZE_BYTES after all comes back as `rest`, the whole file again, to be
 * streamed on; one that stops arriving is a 502.
 */
async function resized(body: ReadableStream<Uint8Array>, width: number, type: string, filename: string): Promise<Response | { rest: ReadableStream<Uint8Array> }> {
  const read = await readWhole(body, MAX_RESIZE_BYTES).catch((error: unknown) => {
    log.warn(`a picture stopped arriving from its host: ${errorText(error)}`);
    return null;
  });
  if (!read) return badGateway();
  if ("rest" in read) return read;
  const made = await resizeToWebp(read.whole, width);
  const headers = made ? fileHeaders("image/webp", `${filename.replace(/\.[a-z0-9]+$/i, "")}.webp`) : fileHeaders(type, filename);
  const bytes = made ?? read.whole;
  headers.set("Content-Length", String(bytes.length));
  return new Response(new Uint8Array(bytes), { status: 200, headers });
}

/** A file to send on: an answer that is ok, with a body. */
type Sendable = Response & { body: ReadableStream<Uint8Array> };

/**
 * Where Notion says the file is (`url`; none when Notion no longer lists
 * it), or the refusal to send instead. A page or block Notion no longer has
 * is a quiet 404: its file is gone too. Anything else that stops Notion
 * answering is a 502, and said in the log. `replace`: asked afresh, after a
 * host refused the address Notion gave before.
 */
async function askNotion(ref: MediaRef, replace: boolean): Promise<{ url: string | undefined } | { refusal: Response }> {
  try {
    return { url: await upstreamForRoute(ref, { replace }) };
  } catch (error) {
    if (isNotionNotFound(error)) return { refusal: notFound() };
    log.error(`Notion could not be asked${replace ? " again" : ""} for a file: ${notionErrorText(error, ref.owner)}`);
    return { refusal: badGateway() };
  }
}

/**
 * What the host's last answer comes to: the file to send on, or the refusal
 * to send instead. A failure is said in the log, with how many times the
 * host was `tried`; a 404 is the host's answer (the file is gone), and that
 * is not worth a line.
 */
function settle(fetched: Fetched, asked: string, tried: "once" | "twice"): { file: Sendable } | { refusal: Response } {
  // an address, or a redirect from it, that may not be fetched
  if (fetched.kind === "refused") return { refusal: notFound() };
  if (fetched.kind === "answer" && fetched.response.ok && fetched.response.body) return { file: fetched.response as Sendable };
  const gone = fetched.kind === "answer" && fetched.response.status === 404;
  if (!gone) {
    const what = fetched.kind === "unreachable" ? `could not be reached (${fetched.error.name})` : `answered ${fetched.response.status}`;
    log.warn(`the file's host ${what}, ${tried}: ${logHost(asked)}`);
  }
  if (fetched.kind === "answer") void drop(fetched.response);
  return { refusal: gone ? notFound() : badGateway() };
}

/**
 * The file from its host, tried once more when the first answer is
 * `retryable` (an address past its time answers 403), with the address as
 * Notion gives it now. Either the answer to send on (`file`) or the refusal
 * to send instead.
 */
async function fetchWithRetry(ref: MediaRef, url: string, fetchFrom: (address: string) => Promise<Fetched>): Promise<{ file: Sendable } | { refusal: Response }> {
  const first = await fetchFrom(url);
  if (!retryable(first)) return settle(first, url, "once");
  // an outside address does not expire: the same one is tried again
  let again: string | undefined = url;
  if (!ref.external) {
    const asked = await askNotion(ref, true);
    if ("refusal" in asked && asked.refusal.status === 404) {
      if (first.kind === "answer") void drop(first.response);
      return asked;
    }
    again = "url" in asked ? asked.url : undefined;
  }
  // Notion could not say where the file is now: the first answer stands
  if (!again) return settle(first, url, "once");
  if (first.kind === "answer") void drop(first.response);
  return settle(await fetchFrom(again), again, "twice");
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ parts: string[] }> }) {
  const limited = rateLimit(req, { key: "media", max: 600, windowMs: 60_000 });
  if (limited) return limited;

  const [token, name = "file"] = (await params).parts ?? [];
  const ref = token ? verifyMedia(token) : null;
  if (!ref) return notFound();

  const asked = await askNotion(ref, false);
  if ("refusal" in asked) return asked.refusal;
  if (!asked.url) return notFound();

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
    );

  const fetched = await fetchWithRetry(ref, asked.url, fetchFrom);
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
  // a film's captions, which a host that does not know .vtt calls a download
  type = captionType(type, filename);

  // A picture at the width asked for. Only a whole picture of a known,
  // bounded size is read into memory; anything else is streamed as it is.
  let body: ReadableStream<Uint8Array> = upstream.body;
  if (width && !range && upstream.status === 200 && RESIZABLE.test(type) && length <= MAX_RESIZE_BYTES) {
    const made = await resized(upstream.body, width, type, filename);
    if (made instanceof Response) return made;
    // larger than it said, or than it should be: sent on as it is
    body = made.rest;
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
