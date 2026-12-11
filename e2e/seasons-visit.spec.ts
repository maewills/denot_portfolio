import { expect, test, type Page } from "@playwright/test";
import { banner, essentialOnly } from "./support/analytics";
import { frames, hydrated } from "./support/settle";
import { returning } from "./support/visitor";
import { html, bookmark, startsAgain, scrollDown, watchBookmark, noBookmark, bookmarkAnimated, navControls, pick } from "./support/seasons";

/**
 * A first visit and a returning one: the site opens in autumn, and outside
 * autumn a bookmark then offers today's season, once. A visitor who changes
 * season (the bookmark's switch, or the picker) turns the seasons on: every
 * visit after opens in the season outside, turning with the calendar, and a
 * season picked with the picker is a preview for the rest of the visit.
 * Seasons: docs/seasons.md; shared helpers: e2e/support/seasons.ts.
 */

test.describe("a first visit", () => {
  test("opens in autumn, exactly as before, whatever the date", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(html(page)).toHaveAttribute("data-deco", "off");
    // Autumn's own night sky, footer strip and slider colours, to the digit.
    // a filter list is written with or without spaces between its functions,
    // as the CSS minifier chooses: both are read as one
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ["--night-rgb", "--strip", "--slider-after-rgb", "--hero-grade", "--color-paper", "--color-ink"].map((name) => style.getPropertyValue(name).replace(/\s+/g, " ").replace(/\)\s*(?=\w)/g, ") ").trim());
    });
    expect(tokens).toEqual(["21 12 42", "#4a3b32", "255 146 69", "contrast(1.05) saturate(1.1)", "#f2e4c4", "#1a0f02"]);
    // the canvas is the paper, as the body's was; the slider's page, autumn's
    // orange, solid: its wash under the words easing into the panel's colour
    const [canvas, panel] = await page.evaluate(() => [
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.querySelector(".img-wrap.is-after")!).backgroundImage,
    ]);
    expect(canvas).toBe("rgb(242, 228, 196)");
    expect(panel).toContain("rgb(246, 150, 84)");
    expect(panel).toContain("rgb(255, 146, 69)");
    expect(panel).not.toContain("rgba(");
    await expect(page.locator("#hero > div").first()).toHaveCSS("filter", "contrast(1.05) saturate(1.1)");
    await expect(page.locator(".hero-overlay")).toHaveCSS("background-image", /rgba\(21, 12, 42, 0\.85\).*rgba\(21, 12, 42, 0\.92\)/);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#ECDBA9");
    // No festive pieces and no seasonal drift: the leaves, as ever.
    await expect(page.locator(".season-scene")).toHaveCount(0);
    await expect(page.locator("canvas[data-season-particles]")).toHaveCount(0);
  });

  test("in December the bookmark offers winter, once", async ({ page }) => {
    await watchBookmark(page);
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    // It waits for the cookie banner to be answered.
    await expect(banner(page)).toBeVisible();
    await noBookmark(page);
    await essentialOnly(page);

    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page)).toContainText("Switch from autumn to winter");
    // One question: Festive is the lightbulb in the corner, not asked here.
    await expect(bookmark(page).getByRole("switch")).toHaveCount(1);
    await expect(bookmark(page)).not.toContainText(/festive/i);
    // It dropped: the leaf, then the unrolling.
    expect(await bookmarkAnimated(page)).toEqual(expect.arrayContaining(["season-guide", "bm-body", "bm-roll"]));

    // Winter answers it. The page starts again in winter, and the bookmark
    // does not drop again: no leaf, no unrolling.
    await startsAgain(page, () => bookmark(page).getByRole("switch", { name: "Update season" }).click());
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season-asked"))).toBe("1");
    await noBookmark(page);
    expect(await bookmarkAnimated(page)).toEqual([]);

    // The seasons are on, and winter is the season outside: nothing to preview.
    expect(await page.evaluate(() => [localStorage.getItem("denot-season"), sessionStorage.getItem("denot-season-preview")])).toEqual(["follow", null]);

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(html(page)).toHaveAttribute("data-deco", "off");
    await noBookmark(page);
  });

  test("in Sydney in December the bookmark offers summer", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Australia/Sydney" });
    const page = await context.newPage();
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page)).toContainText("Switch from autumn to summer");
    // Escape puts it away for good and leaves the season alone.
    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season-asked"))).toBe("1");
    await context.close();
  });

  test("in October no leaf and no bookmark: it waits, unasked, for the visitor's first visit in another season", async ({ page }) => {
    await watchBookmark(page);
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.clock.install({ time: new Date("2026-10-20T10:00:00Z") });
    await page.goto("/");
    await noBookmark(page);
    expect(await bookmarkAnimated(page)).toEqual([]);
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    expect(await page.evaluate(() => [localStorage.getItem("denot-season-asked"), localStorage.getItem("denot-season")])).toEqual([null, null]);
    // The same visitor, back in December: now it asks.
    await page.clock.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    await page.reload();
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page)).toContainText("Switch from autumn to winter");
  });

  test("in Sydney in April, autumn there, no bookmark either", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Australia/Sydney" });
    const page = await context.newPage();
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.clock.install({ time: new Date("2027-04-10T01:00:00Z") });
    await page.goto("/");
    await noBookmark(page);
    expect(await page.evaluate(() => localStorage.getItem("denot-season-asked"))).toBeNull();
    await context.close();
  });

  test("never to a visitor who has turned the seasons on with the picker", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("denot-season", "follow");
      } catch {}
    });
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await noBookmark(page);
  });

  test("the bookmark stays off other pages", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.clock.install();
    await page.goto("/field-notes");
    await noBookmark(page);
  });
});

test.describe("a returning visitor", () => {
  test("gets their season before anything paints, even with scripts blocked", async ({ page }) => {
    await returning(page, {}, { season: "winter" });
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    const [paper, night, strip] = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ["--color-paper", "--night-rgb", "--strip"].map((name) => style.getPropertyValue(name).trim());
    });
    expect([paper, night, strip]).toEqual(["#e9eef0", "21 29 33", "#151d21"]);
    // the browser's bars take the nav bar's colour, not the paper's
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#F6FCFD");
  });

  test("in winter, the browser, the nav bar and a phone's system bar are one colour", async ({ page }) => {
    await returning(page, {}, { season: "winter" });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    // Chrome on Android paints its system bar from the canvas
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe("rgb(246, 252, 253)");
    await scrollDown(page, 900);
    // the nav bar, once scrolled (it fades in over half a second)
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector("nav")!).backgroundColor)).toBe("rgb(246, 252, 253)");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#F6FCFD");
  });

  test("in winter, the slider's panel is the owner's red, its words snow-white, never pink", async ({ page }) => {
    await returning(page, {}, { season: "winter" });
    await page.goto("/");
    const panel = page.locator(".img-wrap.is-after");
    await panel.scrollIntoViewIfNeeded();
    const [fill, words] = await panel.evaluate((el) => [
      getComputedStyle(el).backgroundImage,
      // the band's title: the last of its heading's two lines
      getComputedStyle(el.querySelector(".xd-words h2 > span:last-child")!).color,
    ]);
    expect(fill).toContain("rgb(171, 47, 43)"); // under the words: the red, deepened for them
    expect(fill).toContain("rgb(200, 75, 67)"); // towards the edge: #C84B43 itself
    expect(fill).not.toContain("rgba(");
    expect(words).toBe("rgb(246, 252, 253)");
  });

  for (const [season, panelRgb, title, label] of [
    ["spring", "229, 122, 109", "rgb(39, 52, 35)", "rgba(25, 39, 25, 0.88)"], // #E57A6D
    ["summer", "228, 126, 44", "rgb(31, 51, 29)", "rgba(21, 41, 23, 0.88)"], // #E47E2C
  ] as const) {
    test(`in ${season}, the slider's panel is the owner's colour, not a paler wash, and its label reads`, async ({ page }) => {
      await returning(page, {}, { season });
      await page.goto("/");
      const panel = page.locator(".img-wrap.is-after");
      await panel.scrollIntoViewIfNeeded();
      const [fill, titleColor, labelColor] = await panel.evaluate((el) => [
        getComputedStyle(el).backgroundImage,
        // the band's title: the last of its heading's two lines
        getComputedStyle(el.querySelector(".xd-words h2 > span:last-child")!).color,
        // the label: the fleuron and its words
        getComputedStyle(el.querySelector(".xd-words .orn-fleuron")!.parentElement!).color,
      ]);
      // the wash is the panel's own colour, solid, from the words to the edge
      expect(fill.match(new RegExp(`rgb\\(${panelRgb}\\)`, "g"))).toHaveLength(3);
      expect(fill).not.toContain("rgba(");
      expect(titleColor).toBe(title);
      expect(labelColor).toBe(label); // the slider's other colour, darkened to read
    });
  }

  test("an unknown stored value falls back to autumn", async ({ page }) => {
    await returning(page, { "denot-season": "monsoon" });
    await page.addInitScript(() => {
      try {
        window.sessionStorage.setItem("denot-season-preview", "monsoon");
      } catch {}
    });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
  });

  // React owns <html>: a page that fails to hydrate is drawn again in the
  // browser, writing back the server's autumn over the visitor's season. On
  // denot.app the home page did, so a change of season there (which starts
  // the page again) came back as autumn.
  for (const path of ["/", "/about", "/work", "/field-notes"]) {
    test(`keeps their season and Festive on ${path}, which hydrates without a hitch`, async ({ page }) => {
      const failures: string[] = [];
      page.on("pageerror", (e) => failures.push(e.message));
      page.on("console", (m) => m.type() === "error" && /hydrat|did not match|#41[89]|#42[35]/i.test(m.text()) && failures.push(m.text()));
      await returning(page, { "denot-decorations": "on" }, { season: "winter" });
      await page.goto(path);
      // hydrated, and drawn a few times over: a redraw would have happened by now
      await expect.poll(() => page.evaluate(() => document.readyState)).toBe("complete");
      await hydrated(page);
      await frames(page, 5);
      expect(failures).toEqual([]);
      await expect(html(page)).toHaveAttribute("data-season", "winter");
      await expect(html(page)).toHaveAttribute("data-deco", "on");
    });
  }
});

test.describe("previewing, and following the seasons", () => {
  // Every visitor here is essential-cookies-only (returning()): what the site
  // remembers of the seasons is the same with or without analytics.
  test.use({ timezoneId: "Europe/London" });

  /** What the page shows: its season, and the browser bars' colour. */
  const shows = async (page: Page, season: string, bars: string) => {
    await expect(html(page)).toHaveAttribute("data-season", season);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", bars);
  };
  const kept = (page: Page) => page.evaluate(() => [localStorage.getItem("denot-season"), sessionStorage.getItem("denot-season-preview")]);
  /** The tab put away, as when the visitor switches to another, or back to it. */
  const putAway = (page: Page, hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);

  test("a visitor who never changed season stays in autumn, all year", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await returning(page);
    await page.goto("/field-notes");
    await shows(page, "autumn", "#ECDBA9");
    await page.clock.setSystemTime(new Date("2027-07-01T10:00:00Z"));
    await page.reload();
    await shows(page, "autumn", "#ECDBA9");
  });

  test("the picker previews a season for the rest of the visit; the next visit is the season outside", async ({ context }) => {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await returning(page);
    await page.goto("/field-notes");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await pick(page, "Summer");
    await shows(page, "summer", "#F3E6CD");
    expect(await kept(page)).toEqual(["follow", "summer"]);
    // nothing of the month a choice was once kept with
    expect(await page.evaluate(() => localStorage.getItem("denot-season-month"))).toBeNull();

    // the rest of the visit: another page, a reload
    await page.goto("/about");
    await shows(page, "summer", "#F3E6CD");
    await page.reload();
    await shows(page, "summer", "#F3E6CD");

    // the next visit, in a new tab: winter, the season outside
    const next = await context.newPage();
    await next.clock.install({ time: new Date("2026-12-12T10:00:00Z") });
    await next.goto("/field-notes");
    await shows(next, "winter", "#F6FCFD");
    // and on with the calendar
    await next.clock.setSystemTime(new Date("2027-03-15T10:00:00Z"));
    await next.reload();
    await shows(next, "spring", "#F6EFE0");
  });

  test("a preview holds while its page is on screen, and ends after more than 30 minutes away", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await returning(page);
    await page.goto("/field-notes");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await pick(page, "Summer");
    await shows(page, "summer", "#F3E6CD");

    // read for two hours, then reloaded: still the same visit
    await page.clock.setSystemTime(new Date("2026-12-10T12:00:00Z"));
    await page.reload();
    await shows(page, "summer", "#F3E6CD");

    // away 20 minutes: the visit goes on
    await putAway(page, true);
    await page.clock.setSystemTime(new Date("2026-12-10T12:20:00Z"));
    await putAway(page, false);
    await shows(page, "summer", "#F3E6CD");

    // away 31 minutes: the visit is over, and the page moves to winter, quietly
    await putAway(page, true);
    await page.clock.setSystemTime(new Date("2026-12-10T12:51:00Z"));
    await putAway(page, false);
    await shows(page, "winter", "#F6FCFD");
    await expect(page.locator(".season-night")).toBeHidden();
    await expect(navControls(page).getByRole("radio", { name: "Winter" })).toBeChecked();
    expect(await kept(page)).toEqual(["follow", null]);
  });

  test("picking the season outside ends a preview", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await returning(page, {}, { season: "spring" });
    await page.goto("/field-notes");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await shows(page, "spring", "#F6EFE0");
    await pick(page, "Winter");
    await shows(page, "winter", "#F6FCFD");
    expect(await kept(page)).toEqual(["follow", null]);
  });

  test("following the seasons, the season outside before anything paints, even with scripts blocked", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-03-15T10:00:00Z") });
    await returning(page, { "denot-season": "follow" });
    // the boot script alone: none of the site's own script runs
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await shows(page, "spring", "#F6EFE0");
  });

  test("in Sydney, the season there", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Australia/Sydney" });
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2027-03-15T10:00:00Z") });
    await returning(page, { "denot-season": "follow" });
    await page.goto("/field-notes");
    await shows(page, "autumn", "#ECDBA9");
    await context.close();
  });

  test("a choice kept before previews now follows the seasons", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-01-20T10:00:00Z") });
    await returning(page, { "denot-season": "summer", "denot-season-month": "2026-12" });
    await page.goto("/field-notes");
    await shows(page, "winter", "#F6FCFD");
    // read, never written over, until the visitor changes season
    expect(await page.evaluate(() => [localStorage.getItem("denot-season"), localStorage.getItem("denot-season-month")])).toEqual(["summer", "2026-12"]);
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await pick(page, "Spring");
    expect(await page.evaluate(() => [localStorage.getItem("denot-season"), localStorage.getItem("denot-season-month")])).toEqual(["follow", null]);
  });

  test("another open tab follows the seasons once they are on, but keeps its own preview", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Europe/London" });
    await context.clock.install({ time: new Date("2027-03-10T10:00:00Z") });
    const [first, second] = [await context.newPage(), await context.newPage()];
    for (const page of [first, second]) {
      await returning(page);
      await page.goto("/field-notes");
      await shows(page, "autumn", "#ECDBA9");
    }
    // winter, picked in the second: a preview there; the first follows the seasons, to spring
    await expect(navControls(second)).toBeVisible({ timeout: 15_000 });
    await pick(second, "Winter");
    await shows(second, "winter", "#F6FCFD");
    await shows(first, "spring", "#F6EFE0");
    await context.close();
  });

  test("a page left open as the season turns follows when the visitor comes back to it", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-02-28T22:00:00Z") });
    await returning(page, { "denot-season": "follow" });
    await page.goto("/field-notes");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await shows(page, "winter", "#F6FCFD");
    // the tab put away overnight, and back on 1 March
    await page.clock.setSystemTime(new Date("2027-03-01T09:00:00Z"));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await shows(page, "spring", "#F6EFE0");
    // the nav's picker says so too
    await expect(navControls(page).getByRole("radio", { name: "Spring" })).toBeChecked();
  });
});
