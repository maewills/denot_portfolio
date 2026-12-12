import { expect, type Page, type Request } from "@playwright/test";
import { gunzipSync } from "node:zlib";
import { GA4_MEASUREMENT_ID } from "../../src/lib/analytics/config";
import { isPostHogStorageKey } from "../../src/lib/analytics/posthog-storage";
import type { HeardRequest } from "./fake-posthog.mts";

/**
 * Shared by the end-to-end specs: records and decodes every analytics request
 * a page makes, answers the cookie question, and reports what analytics left
 * in the browser (cookies, PostHog storage, GA4's disable flag).
 */
export const LIVE = process.env.E2E_LIVE === "1";

/**
 * The stand-in PostHog (e2e/support/fake-posthog.mts) the e2e build's
 * /ingest goes to unless LIVE; playwright.config.ts starts it.
 */
export const FAKE_POSTHOG_PORT = 3198;
export const FAKE_POSTHOG_URL = `http://127.0.0.1:${FAKE_POSTHOG_PORT}`;

type PostHogEvent = { event: string; uuid?: string; properties: Record<string, unknown> };
type GAHit = { en: string; tid: string; params: URLSearchParams };

/** Records every analytics request a page makes, decoded. */
export class AnalyticsRecorder {
  requests: URL[] = [];
  posthog: PostHogEvent[] = [];
  ga: GAHit[] = [];
  failures: string[] = [];

  static async attach(page: Page): Promise<AnalyticsRecorder> {
    const rec = new AnalyticsRecorder();

    // PostHog ignores bots: it checks navigator.webdriver, the user agent
    // and the "HeadlessChrome" brand. Present as a regular desktop Chrome.
    // The user agent is pinned too: headless Chromium applies the project's
    // user agent to the page loading next, so while a page goes (pagehide,
    // where a reload's left_page is said) its navigator.userAgent turns back
    // into "HeadlessChrome" and PostHog drops the event as a bot's. A real
    // browser's user agent never changes like that.
    await page.addInitScript(() => {
      const userAgent = navigator.userAgent.replace("HeadlessChrome", "Chrome");
      Object.defineProperty(Navigator.prototype, "userAgent", { get: () => userAgent });
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
      Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
    });

    page.on("request", (req) => rec.onRequest(req));
    page.on("response", (res) => {
      const url = new URL(res.url());
      if (isPostHogData(url) || isGACollect(url)) {
        if (res.status() >= 300) rec.failures.push(`${res.status()} ${url.href}`);
      }
    });

    if (!LIVE) {
      // What a page sends as it goes (a reload, a link out: sendBeacon and
      // keepalive fetches) Chromium hands to the network past page.route.
      // PostHog's reach the stand-in PostHog, through the build's /ingest
      // rewrite (sentAsPagesWent). GA4's would reach Google, so once a page
      // is going (from pagehide, which this hears first: Chromium fires it
      // before the page turns hidden) it sends GA4 nothing. How many it did
      // not send is kept in the page's sessionStorage, for the tests.
      await page.addInitScript((key) => {
        let going = false;
        addEventListener("pagehide", () => (going = true), true);
        addEventListener("pageshow", () => (going = false), true); // back from the back/forward cache
        const isGA = (url: string) => {
          try {
            return /(^|\.)(google-analytics\.com|analytics\.google\.com|doubleclick\.net)$/.test(new URL(url, location.href).hostname);
          } catch {
            return false;
          }
        };
        const dropped = (url: string) => {
          if (!going || !isGA(url)) return false;
          try {
            sessionStorage.setItem(key, String(Number(sessionStorage.getItem(key) ?? 0) + 1));
          } catch {}
          return true;
        };
        const sendBeacon = navigator.sendBeacon.bind(navigator);
        navigator.sendBeacon = (url, data) => dropped(String(url)) || sendBeacon(url, data);
        const fetch = window.fetch;
        window.fetch = function (input, init) {
          const url = input instanceof Request ? input.url : String(input);
          return dropped(url) ? Promise.resolve(new Response(null, { status: 204 })) : fetch.call(this, input, init);
        };
      }, GA_DROPPED_KEY);

      // Scripts and remote config still load for real; everything that carries
      // visitor data (events, flags, session replay) is answered locally.
      await page.route(
        (url) => isPostHogData(url),
        (route) =>
          route.fulfill({
            status: 200,
            contentType: "application/json",
            body: new URL(route.request().url()).pathname.startsWith("/ingest/flags")
              ? '{"flags":{}}'
              : '{"status":"Ok"}',
          })
      );
      await page.route((url) => isGACollect(url), (route) => route.fulfill({ status: 204 }));
    }
    return rec;
  }

  private onRequest(req: Request) {
    const url = new URL(req.url());
    if (!isAnalytics(url)) return;
    this.requests.push(url);

    if (isPostHogCapture(url)) {
      this.posthog.push(...decodePostHog(url, req.postDataBuffer()));
    } else if (isGACollect(url)) {
      // One hit per body line (batched) or the query string itself (single hit).
      const body = req.postData();
      const lines = body ? body.split("\n").filter(Boolean) : [""];
      for (const line of lines) {
        const params = new URLSearchParams(url.search);
        new URLSearchParams(line).forEach((value, key) => params.set(key, value));
        this.ga.push({ en: params.get("en") ?? "", tid: params.get("tid") ?? "", params });
      }
    }
  }

  posthogEvent(name: string) {
    return this.posthog.find((e) => e.event === name);
  }

  gaEvent(name: string) {
    return this.ga.find((hit) => hit.en === name);
  }

  /**
   * The PostHog events this visitor's pages sent as they went (a reload, a
   * link out, the tab closed). Chromium sends those past page.route, so
   * they are heard by the stand-in PostHog instead, which every test shares:
   * this visitor's are told apart by their distinct_id, seen in what
   * page.route recorded. None when LIVE: they went to the real PostHog.
   */
  async sentAsPagesWent(): Promise<PostHogEvent[]> {
    if (LIVE) return [];
    const visitors = new Set(this.posthog.map((e) => e.properties.distinct_id).filter(Boolean));
    const heard = (await (await fetch(`${FAKE_POSTHOG_URL}/__requests`)).json()) as HeardRequest[];
    return heard
      // Events come only in a POST (posthog-js's fetch, a beacon). A GET to
      // the same path is a test checking the proxy (site-pages.spec.ts), and
      // has no body to read.
      .filter((request) => request.method === "POST")
      .map((request) => ({ url: new URL(`/ingest${request.url}`, FAKE_POSTHOG_URL), body: Buffer.from(request.body, "base64") }))
      .filter(({ url }) => isPostHogCapture(url))
      .flatMap(({ url, body }) => decodePostHog(url, body))
      .filter((e) => visitors.has(e.properties?.distinct_id));
  }

  /**
   * Every PostHog event this visitor sent, each once: what page.route heard
   * and what pages sent as they went. One event can be in both: a request
   * still unanswered as the page goes is sent again by PostHog, by beacon.
   * PostHog keeps one event per uuid, and so does this.
   */
  async everySent(): Promise<PostHogEvent[]> {
    const seen = new Set<string>();
    return [...this.posthog, ...(await this.sentAsPagesWent())].filter((e) => {
      if (!e.uuid) return true;
      if (seen.has(e.uuid)) return false;
      seen.add(e.uuid);
      return true;
    });
  }
}

/** sessionStorage: how many GA4 requests a going page did not send (unless LIVE). */
export const GA_DROPPED_KEY = "e2e-ga4-dropped-as-page-went";

function isAnalytics(url: URL) {
  return url.pathname.startsWith("/ingest") || url.hostname.endsWith("posthog.com") || toGoogle(url);
}

/** A request to Google's tag (gtag.js and its reports on itself) or to GA4. */
export function toGoogle(url: URL) {
  return /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net)$/.test(url.hostname);
}

/** Any PostHog request except library scripts and remote config. */
function isPostHogData(url: URL) {
  return url.pathname.startsWith("/ingest/") && !/^\/ingest\/(static|array)\//.test(url.pathname);
}

function isPostHogCapture(url: URL) {
  return url.pathname.startsWith("/ingest/e") || url.pathname.startsWith("/ingest/i/v0/e");
}

function isGACollect(url: URL) {
  return url.hostname.endsWith("google-analytics.com") && url.pathname.endsWith("/g/collect");
}

function decodePostHog(url: URL, body: Buffer | null): PostHogEvent[] {
  if (!body) return [];
  // gzip is told by its first two bytes: posthog-js names it in the query
  // (compression=gzip-js) only in older releases, and PostHog reads the body.
  const gzipped = url.searchParams.get("compression") === "gzip-js" || (body[0] === 0x1f && body[1] === 0x8b);
  let text = (gzipped ? gunzipSync(body) : body).toString("utf8");
  // base64, sent as a form (data=…) by fetch, or bare by a beacon
  // (compression=base64 in the query)
  if (text.startsWith("data=")) text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString("utf8");
  else if (url.searchParams.get("compression") === "base64") text = Buffer.from(text, "base64").toString("utf8");
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`the stand-in PostHog could not read what ${url.pathname} was sent: ${text.slice(0, 200)}`);
  }
  return Array.isArray(json) ? json : (json.batch ?? [json]);
}

/** Conversion links open mail clients / new tabs: keep the test on this page. */
export async function stopLinkNavigation(page: Page) {
  await page.evaluate(() => {
    document.addEventListener("click", (e) => {
      if ((e.target as Element).closest?.('a[href^="mailto:"], a[href="/portfolio"]')) e.preventDefault();
    });
  });
}

export const banner = (page: Page) => page.getByTestId("cookie-consent");

export async function acceptAll(page: Page) {
  await banner(page).getByRole("button", { name: "Accept All" }).click();
  await expect(banner(page)).toBeHidden();
}

export async function essentialOnly(page: Page) {
  await banner(page).getByRole("button", { name: "Essential Only" }).click();
  await expect(banner(page)).toBeHidden();
}

export async function analyticsCookies(page: Page) {
  const cookies = await page.context().cookies();
  return cookies
    .map((c) => c.name)
    .filter((name) => name.startsWith("_ga") || (name.startsWith("ph_") && name.endsWith("_posthog")));
}

/** PostHog's localStorage and sessionStorage keys, e.g. "local:ph_<key>_posthog". */
export async function postHogStorage(page: Page) {
  const keys = await page.evaluate(() =>
    (["localStorage", "sessionStorage"] as const).flatMap((area) =>
      Object.keys(window[area]).map((key) => `${area === "localStorage" ? "local" : "session"}:${key}`)
    )
  );
  return keys.filter((entry) => isPostHogStorageKey(entry.slice(entry.indexOf(":") + 1)));
}

/** GA4's own kill switch (window["ga-disable-<id>"]), set when consent is withdrawn. */
export const gaDisabled = (page: Page) =>
  page.evaluate((id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`], GA4_MEASUREMENT_ID);
