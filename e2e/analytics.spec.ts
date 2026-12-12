import { get as httpGet } from "node:http";

import { expect, test, type Page } from "@playwright/test";
import { GA4_MEASUREMENT_ID, POSTHOG_KEY } from "../src/lib/analytics/config";
import {
  AnalyticsRecorder,
  FAKE_POSTHOG_URL,
  GA_DROPPED_KEY,
  LIVE,
  acceptAll,
  analyticsCookies,
  banner,
  essentialOnly,
  gaDisabled,
  postHogStorage,
  stopLinkNavigation,
  toGoogle,
} from "./support/analytics";
import type { HeardRequest } from "./support/fake-posthog.mts";
import { flushed, hydrated, risen } from "./support/settle";

test("sends nothing and sets no cookies before a choice is made", { tag: "@smoke" }, async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.clock.install();
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await flushed(page);

  expect(rec.requests.map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

/*
 * The first visit's banner is in the page's HTML, and CSS shows it to a
 * visitor the pre-paint script has marked undecided (src/lib/analytics/boot.ts,
 * globals.css "The cookie pop-up"): it does not wait for the page's script,
 * which on a slow phone made it the last thing to paint. So it comes up with
 * that script held back, sliding up as the page first paints; and never for
 * a visitor who has chosen.
 */
test("a first visit's banner slides up with the first paint, without waiting for the page's script", { tag: "@smoke" }, async ({ page }) => {
  let held = 0;
  await page.route(/\/_next\/static\/chunks\/.+\.js$/, (route) => {
    held++;
    return route.abort();
  });
  // when, from the first paint, the banner is first there to be seen (styled: its stylesheet in)
  await page.addInitScript(() => {
    const tick = () => {
      const el = document.querySelector('[data-testid="cookie-consent"]');
      if (el && getComputedStyle(el).position === "fixed" && el.checkVisibility({ visibilityProperty: true }))
        (window as Window & { bannerSeen?: number }).bannerSeen = performance.now();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-consent", "unset");
  await expect(banner(page)).toBeVisible({ timeout: 5000 });
  await expect(banner(page)).toHaveCSS("opacity", "1");
  // there from the first paint's frames on: no pause before it
  const after = await page.evaluate(() => {
    const painted = performance.getEntriesByName("first-contentful-paint")[0].startTime;
    return (window as Window & { bannerSeen?: number }).bannerSeen! - painted;
  });
  expect(after).toBeLessThan(500);
  // and it slides up as it did: the same slide, at once
  expect(await banner(page).evaluate((el) => {
    const style = getComputedStyle(el);
    return [style.animationName, style.animationDuration, style.animationDelay];
  })).toEqual(["cookie-in", "0.8s", "0s"]);
  await expect(banner(page).getByRole("button", { name: "Accept All" })).toBeVisible();
  expect(held, "the page's script was held back").toBeGreaterThan(0);
  expect(await page.evaluate(() => Object.keys(document.querySelector('[data-testid="cookie-consent"]')!).some((key) => key.startsWith("__react")))).toBe(false);

  // a visitor who has chosen: never, with script or without
  await page.addInitScript(() => window.localStorage.setItem("analytics-consent", "false"));
  await page.goto("/about");
  await expect(page.locator("html")).not.toHaveAttribute("data-consent", /.*/);
  // hidden, and no slide in waiting to bring it up
  expect(await banner(page).evaluate((el) => [getComputedStyle(el).display, el.getAnimations().length])).toEqual(["none", 0]);
  await page.unrouteAll();
  await page.goto("/");
  await hydrated(page);
  await expect(banner(page)).toHaveCount(0);
});

/*
 * The banner sits inside the window on the narrowest phone and the usual
 * one, 20px in from either side, and at most 500px wide and centred on a
 * computer: no button or edge of it past the screen.
 */
for (const width of [320, 390, 1440]) {
  test(`the banner fits a ${width}px window, 20px in from either side`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toHaveCSS("opacity", "1");
    const box = (await banner(page).boundingBox())!;
    const wide = Math.min(width - 40, 500);
    expect(Math.round(box.width)).toBe(wide);
    expect(Math.round(box.x)).toBe((width - wide) / 2);
    for (const name of ["Accept All", "Essential Only"]) {
      const button = (await banner(page).getByRole("button", { name }).boundingBox())!;
      expect(button.x, name).toBeGreaterThanOrEqual(0);
      expect(button.x + button.width, name).toBeLessThanOrEqual(width);
    }
  });
}

/*
 * On a slow phone the banner is up before the page's script, so the pre-paint
 * script answers its buttons until that script has it: the choice is kept,
 * the banner slides out, and nothing is sent until the page's script runs
 * and acts on it, as on a choice it took itself.
 */
for (const { choice, button, stored, smoke } of [
  { choice: "all", button: "Accept All", stored: ["all", "true"], smoke: true },
  { choice: "essential", button: "Essential Only", stored: ["essential", "false"], smoke: false },
]) {
  test(`${button}, tapped before the page's script runs, is kept and acted on once it does`, { tag: smoke ? "@smoke" : [] }, async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/_next\/static\/chunks\/.+\.js$/, async (route) => {
      await released;
      await route.continue();
    });
    await page.goto("/", { waitUntil: "commit" });
    await banner(page).getByRole("button", { name: button }).click({ timeout: 5000 });

    await expect(page.locator("html")).toHaveAttribute("data-consent", choice);
    await expect(banner(page)).toBeHidden();
    expect(await page.evaluate(() => ["cookie-consent", "analytics-consent"].map((key) => localStorage.getItem(key)))).toEqual(stored);
    // still the server's banner: the page's script has not run
    expect(await banner(page).evaluate((el) => Object.keys(el).some((key) => key.startsWith("__react")))).toBe(false);
    expect(rec.requests.map(String)).toEqual([]);

    release();
    await hydrated(page);
    await expect(banner(page)).toHaveCount(0);
    if (choice === "all") {
      await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
      await expect.poll(() => rec.gaEvent("page_view")).toBeTruthy();
    } else {
      await flushed(page);
      expect(rec.requests.map(String)).toEqual([]);
      expect(await analyticsCookies(page)).toEqual([]);
    }
  });
}

test("Accept All starts PostHog (first-party proxy) and GA4", { tag: "@smoke" }, async ({ page }) => {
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
  await hydrated(page);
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

test("counts a click to her YouTube, her Bandcamp or her Etsy shop on the Art page as social_clicked", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  // the new tab a click opens is stood in for: nothing reaches YouTube, Bandcamp or Etsy
  await page.context().route(/^https:\/\/([a-z0-9-]+\.)*(youtube\.com|youtu\.be|bandcamp\.com|etsy\.com)\//, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Elsewhere</title>" }),
  );
  await page.goto("/art");
  await acceptAll(page);
  for (const [id, name] of [
    // worded by the stand-in's YouTube Art row (ART_PLACE in e2e/support/fake-notion-data.mts)
    ["youtube", "Watch the films (opens in a new tab)"],
    ["music", "Listen on Bandcamp (opens in a new tab)"],
    ["etsy", "Shop on Etsy (opens in a new tab)"],
  ]) {
    const link = page.locator(`section[aria-labelledby="${id}"]`).getByRole("link", { name });
    await risen(link);
    const tab = page.context().waitForEvent("page");
    await link.click();
    await (await tab).close();
  }
  await expect.poll(() => rec.posthog.filter((e) => e.event === "social_clicked").map((e) => e.properties)).toMatchObject([
    { network: "youtube", location: "art" },
    { network: "bandcamp", location: "art" },
    { network: "etsy", location: "art" },
  ]);
  await expect.poll(() => rec.gaEvent("social_clicked")?.params.get("ep.network")).toBe("youtube");
  expect(rec.failures).toEqual([]);
});

test("Essential Only sends nothing, now or on later visits", { tag: "@smoke" }, async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.clock.install();
  await page.goto("/");
  await essentialOnly(page);
  await stopLinkNavigation(page);
  await page.locator('[data-track-location="hero"]').getByRole("link", { name: "Say hello!" }).click();
  await flushed(page);

  await page.reload();
  await flushed(page);
  await expect(banner(page)).toBeHidden();

  expect(rec.requests.map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("Cookie settings withdraws consent and removes cookies and storage, now and on later visits", { tag: "@smoke" }, async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.clock.install();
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

  await flushed(page); // anything already queued has gone
  const before = rec.requests.length;
  await stopLinkNavigation(page);
  await page.locator('[data-track-location="hero"]').getByRole("link", { name: "Say hello!" }).click();
  await flushed(page);

  expect(rec.requests.slice(before).map(String)).toEqual([]);
  expect(rec.posthogEvent("contact_clicked")).toBeUndefined();
  expect(rec.gaEvent("contact_clicked")).toBeUndefined();
  // Session replay and the session id used to write the cookie back by now.
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);

  // Later visit: still withdrawn, nothing loaded, nothing stored.
  const beforeReload = rec.requests.length;
  await page.reload();
  await flushed(page);
  await expect(banner(page)).toBeHidden();
  expect(rec.requests.slice(beforeReload).map(String)).toEqual([]);
  expect(await analyticsCookies(page)).toEqual([]);
  expect(await postHogStorage(page)).toEqual([]);
});

test("once consent is withdrawn the Google tag reaches Google no more, not even with reports on itself", { tag: "@smoke" }, async ({ page }) => {
  // gtag.js reports on itself to googletagmanager.com (/a as it handles an
  // event, /td on a timer and as the page goes), on one page load in two
  // hundred, by its own draw: ga-disable, which stops GA4's hits, does not
  // stop these. An address with gtm_latency in it makes gtag report every time.
  const rec = await AnalyticsRecorder.attach(page);
  await page.clock.install();
  await page.goto("/?gtm_latency=1");
  await acceptAll(page);
  await expect.poll(() => rec.gaEvent("page_view")).toBeTruthy();
  const tagReports = () => rec.requests.filter((url) => url.hostname.endsWith("googletagmanager.com") && /^\/(a|td)$/.test(url.pathname));
  await expect.poll(() => tagReports().length).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner(page)).toContainText("Analytics are currently on");
  await essentialOnly(page);
  const before = rec.requests.length;

  // What set it reporting with consent: a link clicked, its timers run, the page going.
  await stopLinkNavigation(page);
  await page.locator('[data-track-location="hero"]').getByRole("link", { name: "Say hello!" }).click();
  await flushed(page);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: false })));
  await flushed(page);

  // PostHog's last batch can still leave, with what was recorded before
  // "Essential Only" (that click among it): the site's own /ingest, not Google.
  expect(rec.requests.slice(before).filter(toGoogle).map(String)).toEqual([]);
});

test("withdrawing consent in one tab stops analytics in other open tabs", async ({ page, context }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/");
  await acceptAll(page);
  await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();

  const other = await context.newPage();
  const otherRec = await AnalyticsRecorder.attach(other);
  await other.clock.install();
  await other.goto("/privacy");
  await expect.poll(() => otherRec.posthogEvent("$pageview")).toBeTruthy();
  await expect.poll(() => otherRec.gaEvent("page_view")).toBeTruthy();
  // Session replay is running in the other tab too.
  await expect.poll(() => otherRec.requests.some((u) => u.pathname.includes("posthog-recorder"))).toBe(true);

  await page.getByRole("button", { name: "Cookie settings" }).click();
  await essentialOnly(page);
  await expect.poll(() => analyticsCookies(page)).toEqual([]);

  await expect.poll(() => gaDisabled(other)).toBe(true);
  await flushed(other); // anything already queued has gone
  const before = otherRec.requests.length;
  // Keep the other tab busy: replay and gtag would react to this.
  await other.mouse.move(200, 300);
  await other.mouse.wheel(0, 1_500);
  await stopLinkNavigation(other);
  await other.locator("h1").first().click();
  await flushed(other);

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

test.describe("the /ingest proxy passes on what posthog-js sends, and nothing else (next.config.ts)", { tag: "@smoke" }, () => {
  test.skip(LIVE, "the stand-in PostHog is where it is heard");

  /** A GET sent as written, `..` and all: a browser, and Playwright's own
   *  requests, resolve dot segments before sending. */
  const raw = (base: string, path: string) =>
    new Promise<number>((resolve, reject) => {
      const { hostname, port } = new URL(base);
      httpGet({ hostname, port, path }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      }).on("error", reject);
    });

  const heard = async () => ((await (await fetch(`${FAKE_POSTHOG_URL}/__requests`)).json()) as HeardRequest[]).map((r) => r.url);

  test("an event and the flags reach PostHog; its private API, another project's scripts and a path climbing out are the site's 404", async ({ request, baseURL }) => {
    const marker = `e2e-proxy-${Date.now()}`;
    // an event as posthog-js sends one, from a visitor no other test has
    const event = { event: "e2e_proxy_check", properties: { token: POSTHOG_KEY, distinct_id: marker } };
    const sent = await request.post(`/ingest/i/v0/e/?ip=0&_=${marker}`, { data: [event] });
    expect(sent.status()).toBe(200);
    expect((await request.post("/ingest/flags/?v=2", { data: { token: POSTHOG_KEY } })).status()).toBe(200);
    await expect.poll(heard).toContain(`/i/v0/e/?ip=0&_=${marker}`);

    for (const path of [
      "/ingest/api/users/@me/",
      "/ingest/api/projects/",
      "/ingest/login",
      "/ingest/array/phc_e2eSomeoneElse/config.js",
      "/ingest/flagsx/",
    ]) {
      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
    }
    for (const path of ["/ingest/e/../api/users/@me/", "/ingest/i/v0/../../api/projects/", "/ingest/static/../../api/projects/"]) {
      expect(await raw(baseURL!, path), path).toBe(404);
    }
    const reached = await heard();
    expect(reached.filter((url) => /\/api\/(users|projects)|\/login|e2eSomeoneElse|flagsx/.test(url))).toEqual([]);
  });
});

test.describe("a page that was reloaded says how it came about (page_reloaded)", () => {
  /** What a page going leaves for the one that loads next (src/lib/analytics/reloads.ts). */
  const leftWord = (page: Page) => page.evaluate(() => window.sessionStorage.getItem("denot-left"));

  /** A visitor who accepted analytics, on the home page, their first page view counted. */
  async function accepted(page: Page) {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/");
    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    return rec;
  }

  test("the browser's own reload, no key pressed: the page that loads says it was the browser's, in both tools", async ({ page }) => {
    const rec = await accepted(page);
    expect(rec.posthogEvent("page_reloaded")).toBeUndefined(); // a first load says nothing
    // As Chromium's reload button does it, or an extension, or the developer
    // tools: from outside the page, which hears no navigate event.
    await page.reload();
    await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
    const { properties } = rec.posthogEvent("page_reloaded")!;
    expect(properties).toMatchObject({
      left_by: "browser",
      pulled_down: false,
      reload_key: false,
      pointer: "in", // on "Accept All", where it was last pressed
      focused: expect.any(Boolean),
      visible: true,
      idle_ms: expect.any(Number),
      lived_ms: expect.any(Number),
    });
    expect(properties).not.toHaveProperty("left_from");
    await expect.poll(() => rec.gaEvent("page_reloaded")).toBeTruthy();
    expect(rec.gaEvent("page_reloaded")!.params.get("ep.left_by")).toBe("browser");
    // Said once, and what the page left is gone.
    expect(await leftWord(page)).toBeNull();
    expect(rec.posthog.filter((e) => e.event === "page_reloaded")).toHaveLength(1);
    expect(rec.failures).toEqual([]);
  });

  test("a reload the page's own code asked for comes with where it asked", async ({ page }) => {
    const rec = await accepted(page);
    const loaded = page.waitForEvent("load", { timeout: 20_000 });
    await page.evaluate(() => {
      function reloadsThePage() {
        location.reload();
      }
      setTimeout(reloadsThePage, 0);
    });
    await loaded;
    await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
    expect(rec.posthogEvent("page_reloaded")!.properties).toMatchObject({
      left_by: "script",
      left_as: "reload",
      left_from: expect.stringContaining("reloadsThePage"),
      reload_key: false,
    });
  });

  test("the visitor's own reload shows the key they pressed", async ({ page }) => {
    const rec = await accepted(page);
    // The key reaches the page first (the test's own does not go on to the
    // browser, so the browser's reload follows by hand).
    await page.keyboard.press("F5");
    await page.reload();
    await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
    expect(rec.posthogEvent("page_reloaded")!.properties).toMatchObject({ left_by: "browser", reload_key: true });
  });

  test("coming another way says nothing: a link to another page, then Back", async ({ page }) => {
    const rec = await accepted(page);
    await page.goto("/about");
    await expect.poll(() => rec.posthog.filter((e) => e.event === "$pageview").length).toBeGreaterThanOrEqual(2);
    expect(await leftWord(page)).toBeNull(); // what the home page left was not for this page
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    // The page come back has said what it says on arriving: page_reloaded
    // would go with its $pageview, as the reload tests above show. (No fake
    // clock: page_reloaded reads real time across the pages.)
    await expect.poll(() => rec.posthog.filter((e) => e.event === "$pageview").length).toBeGreaterThanOrEqual(3);
    expect(await leftWord(page)).toBeNull();
    expect(rec.posthogEvent("page_reloaded")).toBeUndefined();
    expect(rec.gaEvent("page_reloaded")).toBeUndefined();
  });

  test("without analytics accepted nothing is kept as a page goes, and nothing is said", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.addInitScript(() => addEventListener("pagehide", () => window.sessionStorage.setItem("e2e-left-at-pagehide", String(window.sessionStorage.getItem("denot-left")))));
    await page.goto("/");
    await page.reload(); // undecided
    expect(await page.evaluate(() => window.sessionStorage.getItem("e2e-left-at-pagehide"))).toBe("null");
    await essentialOnly(page);
    await page.reload(); // refused
    expect(await page.evaluate(() => window.sessionStorage.getItem("e2e-left-at-pagehide"))).toBe("null");
    // refused, analytics never loads: nothing waits to be sent once the page has run
    await hydrated(page);
    expect(rec.requests.map(String)).toEqual([]);
  });
});
