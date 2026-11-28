import { expect, test, type Page, type Request } from "@playwright/test";
import { gunzipSync } from "node:zlib";
import { GA4_MEASUREMENT_ID, POSTHOG_KEY } from "../src/lib/analytics/config";
import { isPostHogStorageKey } from "../src/lib/analytics/posthog-storage";

const LIVE = process.env.E2E_LIVE === "1";

type PostHogEvent = { event: string; properties: Record<string, unknown> };
type GAHit = { en: string; tid: string; params: URLSearchParams };

/** Records every analytics request a page makes, decoded. */
class AnalyticsRecorder {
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
async function stopLinkNavigation(page: Page) {
  await page.evaluate(() => {
    document.addEventListener("click", (e) => {
      if ((e.target as Element).closest?.('a[href^="mailto:"], a[href="/portfolio"]')) e.preventDefault();
    });
  });
}

const banner = (page: Page) => page.getByTestId("cookie-consent");

async function acceptAll(page: Page) {
  await banner(page).getByRole("button", { name: "Accept All" }).click();
  await expect(banner(page)).toBeHidden();
}

async function essentialOnly(page: Page) {
  await banner(page).getByRole("button", { name: "Essential Only" }).click();
  await expect(banner(page)).toBeHidden();
}

async function analyticsCookies(page: Page) {
  const cookies = await page.context().cookies();
  return cookies
    .map((c) => c.name)
    .filter((name) => name.startsWith("_ga") || (name.startsWith("ph_") && name.endsWith("_posthog")));
}

/** PostHog's localStorage and sessionStorage keys, e.g. "local:ph_<key>_posthog". */
async function postHogStorage(page: Page) {
  const keys = await page.evaluate(() =>
    (["localStorage", "sessionStorage"] as const).flatMap((area) =>
      Object.keys(window[area]).map((key) => `${area === "localStorage" ? "local" : "session"}:${key}`)
    )
  );
  return keys.filter((entry) => isPostHogStorageKey(entry.slice(entry.indexOf(":") + 1)));
}

const gaDisabled = (page: Page) =>
  page.evaluate((id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`], GA4_MEASUREMENT_ID);

test("sends nothing and sets no cookies before a choice is made", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await page.waitForTimeout(3_000);

  expect(rec.requests.map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("Accept All starts PostHog (first-party proxy) and GA4", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);

  // PostHog: initial $pageview, sent with this project's key, through /ingest.
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
  expect(rec.posthogEvent("$pageview")!.properties.token).toBe(POSTHOG_KEY);
  expect(rec.requests.filter((u) => u.hostname.endsWith("posthog.com"))).toEqual([]);

  // GA4: gtag.js for this property, then a page_view hit.
  expect(rec.requests.some((u) => u.pathname === "/gtag/js" && u.searchParams.get("id") === GA4_MEASUREMENT_ID)).toBe(
    true
  );
  await expect.poll(() => rec.gaEvent("page_view")).toBeTruthy();
  const pageView = rec.gaEvent("page_view")!;
  expect(pageView.tid).toBe(GA4_MEASUREMENT_ID);
  // Consent Mode v2 state: analytics granted, ads denied (gcs=G1<ad><analytics>).
  expect(pageView.params.get("gcs")).toBe("G101");

  await expect.poll(() => analyticsCookies(page)).toEqual(
    expect.arrayContaining(["_ga", `_ga_${GA4_MEASUREMENT_ID.slice(2)}`, `ph_${POSTHOG_KEY}_posthog`])
  );
  expect(rec.failures).toEqual([]);
});

test("remembers consent on the next visit", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();

  rec.posthog = [];
  rec.ga = [];
  await page.goto("/privacy");
  await page.waitForTimeout(1_500);
  await expect(banner(page)).toBeHidden();
  await expect.poll(() => rec.posthog.find((e) => e.event === "$pageview" && String(e.properties.$current_url).endsWith("/privacy"))).toBeTruthy();
  await expect.poll(() => rec.gaEvent("page_view")).toBeTruthy();
});

test("tracks Say hello and Portfolio clicks in both tools", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await stopLinkNavigation(page);

  const hero = page.locator('[data-track-location="hero"]');
  await hero.getByRole("link", { name: "Say hello!" }).click();
  await hero.getByRole("link", { name: "Portfolio" }).click();

  await expect.poll(() => rec.posthogEvent("contact_clicked")?.properties).toMatchObject({
    method: "email",
    location: "hero",
    label: "Say hello!",
  });
  await expect.poll(() => rec.posthogEvent("portfolio_opened")?.properties).toMatchObject({ location: "hero" });

  await expect.poll(() => rec.gaEvent("contact_clicked")?.params.get("ep.location")).toBe("hero");
  await expect.poll(() => rec.gaEvent("portfolio_opened")?.params.get("ep.location")).toBe("hero");
  expect(rec.failures).toEqual([]);
});

test("Essential Only sends nothing, now or on later visits", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await essentialOnly(page);
  await stopLinkNavigation(page);
  await page.locator('[data-track-location="hero"]').getByRole("link", { name: "Say hello!" }).click();
  await page.waitForTimeout(2_000);

  await page.reload();
  await page.waitForTimeout(3_000);
  await expect(banner(page)).toBeHidden();

  expect(rec.requests.map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("Cookie settings withdraws consent and removes cookies and storage, now and on later visits", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
  await expect.poll(() => analyticsCookies(page)).not.toEqual([]);
  expect(await postHogStorage(page)).not.toEqual([]);

  // Scrolling down to the footer fires GA4's 90% scroll event, which GA sends
  // in a batch a few seconds later. Let it go out while consent is still given
  // so it isn't mistaken for a hit sent after withdrawal.
  const settings = page.getByRole("button", { name: "Cookie settings" });
  await settings.scrollIntoViewIfNeeded();
  await expect.poll(() => rec.gaEvent("scroll")).toBeTruthy();

  await settings.click();
  await expect(banner(page)).toContainText("Analytics are currently on");
  await essentialOnly(page);

  await expect.poll(() => analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
  expect(await gaDisabled(page)).toBe(true);

  await page.waitForTimeout(3_000); // let anything already queued flush
  const before = rec.requests.length;
  await stopLinkNavigation(page);
  await page.locator('[data-track-location="hero"]').getByRole("link", { name: "Say hello!" }).click();
  await page.waitForTimeout(5_000);

  expect(rec.requests.slice(before).map(String)).toEqual([]);
  expect(rec.posthogEvent("contact_clicked")).toBeUndefined();
  expect(rec.gaEvent("contact_clicked")).toBeUndefined();
  // Session replay and the session id used to write the cookie back by now.
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);

  // Later visit: still withdrawn, nothing loaded, nothing stored.
  const beforeReload = rec.requests.length;
  await page.reload();
  await page.waitForTimeout(3_000);
  await expect(banner(page)).toBeHidden();
  expect(rec.requests.slice(beforeReload).map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("withdrawing consent in one tab stops analytics in other open tabs", async ({ page, context }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();

  const other = await context.newPage();
  const otherRec = await AnalyticsRecorder.attach(other);
  await other.goto("/privacy");
  await expect.poll(() => otherRec.posthogEvent("$pageview")).toBeTruthy();
  await expect.poll(() => otherRec.gaEvent("page_view")).toBeTruthy();
  // Session replay is running in the other tab too.
  await expect.poll(() => otherRec.requests.some((u) => u.pathname.includes("posthog-recorder"))).toBe(true);

  await page.getByRole("button", { name: "Cookie settings" }).click();
  await essentialOnly(page);
  await expect.poll(() => analyticsCookies(page)).toEqual([]);

  await expect.poll(() => gaDisabled(other)).toBe(true);
  await other.waitForTimeout(3_000); // let anything already queued flush
  const before = otherRec.requests.length;
  // Keep the other tab busy: replay and gtag would react to this.
  await other.mouse.move(200, 300);
  await other.mouse.wheel(0, 1_500);
  await stopLinkNavigation(other);
  await other.locator("h1").first().click();
  await other.waitForTimeout(5_000);

  expect(otherRec.requests.slice(before).map(String)).toEqual([]);
  expect(await analyticsCookies(other)).toEqual([]);
  expect(await postHogStorage(other)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("accepting again on a later visit counts that page view", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await essentialOnly(page);

  await page.goto("/privacy");
  rec.posthog = [];
  rec.ga = [];
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner(page)).toContainText("Analytics are currently off");
  await acceptAll(page);

  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
  await expect.poll(() => rec.gaEvent("page_view")).toBeTruthy();
  expect(rec.failures).toEqual([]);
});
