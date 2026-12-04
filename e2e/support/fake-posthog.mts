/**
 * A stand-in for PostHog's ingestion host (eu.i.posthog.com), for the
 * end-to-end tests. playwright.config.ts starts it and builds the site with
 * POSTHOG_INGEST_STAND_IN pointing here, so the build's /ingest rewrite
 * (next.config.ts) sends nothing a test page says to the real project.
 *
 * In the browser, page.route answers a test page's analytics requests
 * (e2e/support/analytics.ts), so this mostly hears what page.route never
 * sees: what a page sends as it goes (a reload, a link out, the tab closed).
 * Chromium hands those (sendBeacon, keepalive fetches) to the network past
 * page.route and page.on("request"), so before this stand-in they reached
 * the real PostHog: $pageleave, session replay, the bookmark's left_page.
 *
 * It answers as the recorder does (no feature flags, everything else
 * accepted) and keeps every request raw, for GET /__requests. The recorder
 * decodes them as it decodes what page.route sees.
 *
 *     node e2e/support/fake-posthog.mts [port]     # listens on 3198
 *
 * Plain Node (type stripping), so only erasable TypeScript here.
 */
import { createServer, type IncomingMessage, type Server } from "node:http";

/** One request as it reached the stand-in: its path and query (PostHog's,
 *  without the site's /ingest), and its body in base64 (often gzip). */
export type HeardRequest = { method: string; url: string; body: string };

export type FakePostHog = {
  url: string;
  server: Server;
  heard: HeardRequest[];
  close: () => Promise<void>;
};

/** The most requests kept: the oldest go first. A whole run sends far fewer. */
export const HEARD_LIMIT = 10_000;

/** What PostHog answers, as the recorder gives it: no flags; anything else accepted. */
export function answer(pathname: string): string {
  return pathname.startsWith("/flags") ? '{"flags":{}}' : '{"status":"Ok"}';
}

const readBody = (req: IncomingMessage) =>
  new Promise<Buffer>((resolve) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });

export async function startFakePostHog({ port = 0, limit = HEARD_LIMIT }: { port?: number; limit?: number } = {}): Promise<FakePostHog> {
  const heard: HeardRequest[] = [];

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://fake");
    const body = await readBody(req);
    res.setHeader("content-type", "application/json");
    if (req.method === "GET" && url.pathname === "/__requests") {
      res.end(JSON.stringify(heard));
      return;
    }
    heard.push({ method: req.method ?? "GET", url: url.pathname + url.search, body: body.toString("base64") });
    if (heard.length > limit) heard.splice(0, heard.length - limit);
    res.end(answer(url.pathname));
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${typeof address === "object" && address ? address.port : port}`;
  return { url, server, heard, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}

// run on its own: `node e2e/support/fake-posthog.mts [port]`
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.argv[2] ?? process.env.FAKE_POSTHOG_PORT ?? 3198);
  startFakePostHog({ port }).then((fake) => {
    console.log(`[fake-posthog] ${fake.url}  POSTHOG_INGEST_STAND_IN=${fake.url}`);
  });
}
