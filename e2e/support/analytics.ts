import { expect, type Page, type Request } from "@playwright/test";
import { gunzipSync } from "node:zlib";

/**
 * Shared by the end-to-end specs: records and decodes every analytics request
 * a page makes, and answers the cookie question.
 */
export const LIVE = process.env.E2E_LIVE === "1";

type PostHogEvent = { event: string; properties: Record<string, unknown> };
type GAHit = { en: string; tid: string; params: URLSearchParams };

/** Records every analytics request a page makes, decoded. */
export class AnalyticsRecorder {
  requests: URL[] = [];
  posthog: PostHogEvent[] = [];
  ga: GAHit[] = [];
  failures: string[] = [];

  static async attach(page: Page): Promise<AnalyticsRecorder> {
    const rec = new AnalyticsRecorder();

    // PostHog ignores bots: it checks navigator.webdriver and the
    // "HeadlessChrome" brand. Present as a regular desktop Chrome.
    await page.addInitScript(() => {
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
}

function isAnalytics(url: URL) {
  return (
    url.pathname.startsWith("/ingest") ||
    url.hostname.endsWith("posthog.com") ||
    url.hostname.endsWith("googletagmanager.com") ||
    url.hostname.endsWith("google-analytics.com") ||
    url.hostname.endsWith("doubleclick.net")
  );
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
  let raw = url.searchParams.get("compression") === "gzip-js" ? gunzipSync(body) : body;
  let text = raw.toString("utf8");
  if (text.startsWith("data=")) {
    raw = Buffer.from(decodeURIComponent(text.slice(5)), "base64");
    text = raw.toString("utf8");
  }
  const json = JSON.parse(text);
  return Array.isArray(json) ? json : (json.batch ?? [json]);
}

/** Conversion links open mail clients / new tabs — keep the test on this page. */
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
