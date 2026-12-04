import { expect, test } from "@playwright/test";
import { GA4_MEASUREMENT_ID, POSTHOG_KEY } from "../src/lib/analytics/config";
import {
  AnalyticsRecorder,
  GA_DROPPED_KEY,
  LIVE,
  acceptAll,
  analyticsCookies,
  banner,
  essentialOnly,
  gaDisabled,
  postHogStorage,
  stopLinkNavigation,
} from "./support/analytics";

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

test("counts a click to her YouTube or her Etsy shop on the Art page as social_clicked", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  // the new tab a click opens is stood in for: nothing reaches YouTube or Etsy
  await page.context().route(/^https:\/\/([a-z0-9-]+\.)*(youtube\.com|youtu\.be|etsy\.com)\//, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Elsewhere</title>" }),
  );
  await page.goto("/art");
  await acceptAll(page);
  for (const [id, name] of [
    ["youtube", "Watch on YouTube (opens in a new tab)"],
    ["etsy", "Shop on Etsy (opens in a new tab)"],
  ]) {
    const tab = page.context().waitForEvent("page");
    await page.locator(`section[aria-labelledby="${id}"]`).getByRole("link", { name }).click();
    await (await tab).close();
  }
  await expect.poll(() => rec.posthog.filter((e) => e.event === "social_clicked").map((e) => e.properties)).toMatchObject([
    { network: "youtube", location: "art" },
    { network: "etsy", location: "art" },
  ]);
  await expect.poll(() => rec.gaEvent("social_clicked")?.params.get("ep.network")).toBe("youtube");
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

test.describe("what a page sends as it goes (a reload, a link out)", () => {
  // Chromium sends it past page.route, so the run itself keeps it from
  // PostHog and GA4 (e2e/support/fake-posthog.mts, e2e/support/analytics.ts).
  test.skip(LIVE, "live runs send it to the real PostHog and GA4 on purpose");

  test("PostHog's reaches the stand-in PostHog, never the real one; GA4 is sent nothing", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/");
    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    // A GA4 hit the page tries as it goes; for a property that is not the
    // site's, should it ever get out.
    await page.evaluate(() =>
      addEventListener("pagehide", () =>
        navigator.sendBeacon("https://region1.google-analytics.com/g/collect?v=2&tid=G-E2EGUARD00&en=e2e_guard", "")
      )
    );
    await page.reload();

    await expect.poll(async () => (await rec.sentAsPagesWent()).map((e) => e.event)).toContain("$pageleave");
    const pageLeave = (await rec.sentAsPagesWent()).find((e) => e.event === "$pageleave")!;
    expect(pageLeave.properties.token).toBe(POSTHOG_KEY);
    expect(Number(await page.evaluate((key) => sessionStorage.getItem(key), GA_DROPPED_KEY))).toBeGreaterThanOrEqual(1);
  });
});
