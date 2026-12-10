import { expect, test } from "@playwright/test";
import { banner, essentialOnly } from "./support/analytics";
import { frames, hydrated } from "./support/settle";
import { returning } from "./support/visitor";
import { html, bookmark, startsAgain, scrollDown, watchBookmark, noBookmark, bookmarkAnimated } from "./support/seasons";

/**
 * A first visit and a returning one: the site opens in autumn, and a
 * bookmark then offers today's season and Festive decorations, once.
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
    // the canvas is the paper, as the body's was; the slider's wash, autumn's orange
    const [canvas, veil] = await page.evaluate(() => [
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.querySelector(".xd-veil")!).backgroundImage,
    ]);
    expect(canvas).toBe("rgb(242, 228, 196)");
    expect(veil).toContain("rgba(246, 150, 84, 0.86)");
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

  test("in October the bookmark says the visitor is already in season", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.clock.install({ time: new Date("2026-10-20T10:00:00Z") });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page)).toContainText("You're already in season");
    await expect(bookmark(page).getByRole("switch", { name: "Update season" })).toBeDisabled();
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
    await returning(page, { "denot-season": "winter" });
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
    await returning(page, { "denot-season": "winter" });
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
    await returning(page, { "denot-season": "winter" });
    await page.goto("/");
    const panel = page.locator(".img-wrap.is-after");
    await panel.scrollIntoViewIfNeeded();
    const [fill, veil, words] = await panel.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el.querySelector(".xd-veil")!).backgroundImage,
      getComputedStyle(el.querySelector(".xd-words p")!).color,
    ]);
    expect(fill).toBe("rgba(200, 75, 67, 0.7)"); // #C84B43
    expect(veil).toContain("rgba(179, 55, 50, 0.86)"); // the same red, deepened for the words
    expect(words).toBe("rgb(246, 252, 253)");
  });

  for (const [season, panelRgb, title, label] of [
    ["spring", "229, 122, 109", "rgb(37, 50, 33)", "rgba(24, 38, 24, 0.88)"], // #E57A6D
    ["summer", "228, 126, 44", "rgb(31, 51, 29)", "rgba(19, 39, 21, 0.88)"], // #E47E2C
  ] as const) {
    test(`in ${season}, the slider's panel is the owner's colour, not a paler wash, and its label reads`, async ({ page }) => {
      await returning(page, { "denot-season": season });
      await page.goto("/");
      const panel = page.locator(".img-wrap.is-after");
      await panel.scrollIntoViewIfNeeded();
      const [fill, veil, titleColor, labelColor] = await panel.evaluate((el) => [
        getComputedStyle(el).backgroundColor,
        getComputedStyle(el.querySelector(".xd-veil")!).backgroundImage,
        getComputedStyle(el.querySelector(".xd-words p")!).color,
        // the label: the fleuron and its words
        getComputedStyle(el.querySelector(".xd-words .orn-fleuron")!.parentElement!).color,
      ]);
      expect(fill).toBe(`rgba(${panelRgb}, 0.7)`);
      expect(veil).toContain(`rgba(${panelRgb}, 0.86)`); // the wash is the panel's own colour
      expect(titleColor).toBe(title);
      expect(labelColor).toBe(label); // the slider's other colour, darkened to read
    });
  }

  test("an unknown stored value falls back to autumn", async ({ page }) => {
    await returning(page, { "denot-season": "monsoon" });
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
      await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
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
