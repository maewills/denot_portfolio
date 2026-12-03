import { expect, test, type Page } from "@playwright/test";
import { AnalyticsRecorder, acceptAll, banner, essentialOnly } from "./support/analytics";

/**
 * Seasons (docs/seasons.md): the site always opens in autumn; a bookmark then
 * offers today's season and Festive decorations; the picker in the nav
 * changes season at any time and the choice is remembered.
 */

const html = (page: Page) => page.locator("html");
const bookmark = (page: Page) => page.getByRole("dialog", { name: /Autumn\s*is where/i });
const navControls = (page: Page) => page.locator('[data-season-controls="nav"]');
const pick = (page: Page, season: string) => navControls(page).getByRole("radio", { name: season }).click({ force: true });

/** A visitor who has answered the cookie banner and the bookmark already. */
async function returning(page: Page, stored: Record<string, string> = {}) {
  await page.addInitScript((entries) => {
    try {
      // Only on the first load of the test: a reload must keep what the page stored.
      if (window.sessionStorage.getItem("e2e-seeded")) return;
      window.sessionStorage.setItem("e2e-seeded", "1");
      window.localStorage.setItem("analytics-consent", "false");
      window.localStorage.setItem("cookie-consent", "essential");
      window.localStorage.setItem("denot-season-asked", "1");
      for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, value);
    } catch {}
  }, stored);
}

test.describe("a first visit", () => {
  test("opens in autumn, exactly as before, whatever the date", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(html(page)).toHaveAttribute("data-deco", "off");
    // Autumn's own night sky, footer strip and slider colours, to the digit.
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ["--night-rgb", "--strip", "--slider-after-rgb", "--hero-grade", "--color-paper", "--color-ink"].map((name) => style.getPropertyValue(name).replace(/\s+/g, " ").trim());
    });
    expect(tokens).toEqual(["21 12 42", "#4a3b32", "255 146 69", "contrast(1.05)saturate(1.1)", "#f2e4c4", "#1a0f02"]);
    await expect(page.locator("#hero > div").first()).toHaveCSS("filter", "contrast(1.05) saturate(1.1)");
    await expect(page.locator(".hero-overlay")).toHaveCSS("background-image", /rgba\(21, 12, 42, 0\.85\).*rgba\(21, 12, 42, 0\.92\)/);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#ECDBA9");
    // No festive pieces and no seasonal drift: the leaves, as ever.
    await expect(page.locator(".season-scene")).toHaveCount(0);
    await expect(page.locator("canvas[data-season-particles]")).toHaveCount(0);
  });

  test("in December the bookmark offers winter, once", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    // It waits for the cookie banner to be answered.
    await expect(banner(page)).toBeVisible();
    await page.waitForTimeout(7_000);
    await expect(bookmark(page)).toHaveCount(0);
    await essentialOnly(page);

    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page)).toContainText("Switch from autumn to winter");
    await expect(bookmark(page)).toContainText("Eyes, pumpkins and a bat");

    await bookmark(page).getByRole("switch", { name: "Update season" }).click();
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(bookmark(page)).toContainText("Christmas lights in the trees");
    await bookmark(page).getByRole("switch", { name: "Get festive" }).click();
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator('#hero .season-scene[data-scene="winter"] .season-twinkle').first()).toBeAttached();

    await bookmark(page).getByRole("button", { name: "Done" }).click();
    await expect(bookmark(page)).toHaveCount(0);

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await page.waitForTimeout(9_000);
    await expect(bookmark(page)).toHaveCount(0);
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
    await page.goto("/field-notes");
    await page.waitForTimeout(8_000);
    await expect(bookmark(page)).toHaveCount(0);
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
    expect([paper, night, strip]).toEqual(["#efe4d2", "21 29 33", "#151d21"]);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#EFE4D2");
  });

  test("an unknown stored value falls back to autumn", async ({ page }) => {
    await returning(page, { "denot-season": "monsoon" });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
  });
});

test.describe("the picker", () => {
  test("changes season through night, remembers it, and carries to Field Notes", async ({ page }) => {
    await returning(page);
    const blossoms: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/spring/")) blossoms.push(request.url());
    });
    await page.goto("/");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await expect(navControls(page).getByRole("radio", { name: "Autumn" })).toBeChecked();
    // Autumn downloads none of another season's artwork.
    expect(blossoms).toEqual([]);

    await pick(page, "Spring");
    // Dusk first: the season swaps under the dark, not before it.
    await expect(page.locator(".season-night")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator(".season-night")).toBeHidden({ timeout: 10_000 });
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season"))).toBe("spring");
    await expect(page.locator('canvas[data-season-particles="spring"]')).toBeAttached();
    // What falls in spring is the illustrated blossom and petals.
    await expect.poll(() => blossoms.some((url) => url.includes("blossom-")) && blossoms.some((url) => url.includes("petal-"))).toBe(true);
    // Autumn's leaf piles give way to the illustrated blossom piles.
    await expect(page.locator(".season-autumn-ground")).toHaveCSS("display", "none");
    await expect(page.locator('[data-ground="spring"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="spring"] img[src*="/seasons/spring/pile-"]').first()).toBeAttached();
    await expect(page.locator('[data-ground="winter"]')).toHaveCSS("display", "none");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(navControls(page).getByRole("radio", { name: "Spring" })).toBeChecked();

    await page.goto("/field-notes");
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator("main.fn-page")).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim())).toBe("#f6efe0");

    // And back to autumn: the piles return.
    await pick(page, "Autumn");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(page.locator('[data-ground="spring"]')).toHaveCSS("display", "none");
  });

  test("winter brings the illustrated snow: piles at the foot, snowballs and snowflakes falling", async ({ page }) => {
    await returning(page, { "denot-season": "winter" });
    const snow: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/winter/")) snow.push(request.url());
    });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(page.locator('canvas[data-season-particles="winter"]')).toBeAttached();
    await expect.poll(() => snow.some((url) => url.includes("snowball-")) && snow.some((url) => url.includes("snowflake-"))).toBe(true);
    await expect(page.locator('[data-ground="winter"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="winter"] img[src*="/seasons/winter/pile-"]').first()).toBeAttached();
    await expect(page.locator(".season-autumn-ground")).toHaveCSS("display", "none");
  });

  test("summer brings the illustrated grass, dandelions standing in it and seeds rising", async ({ page }) => {
    await returning(page, { "denot-season": "summer" });
    const art: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/summer/")) art.push(request.url());
    });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(page.locator('canvas[data-season-particles="summer"]')).toBeAttached();
    await expect.poll(() => art.some((url) => url.includes("seed-"))).toBe(true);
    await expect(page.locator('[data-ground="summer"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="summer"] img[src*="/seasons/summer/pile-"]').first()).toBeAttached();
    await expect(page.locator('[data-ground="summer"] img[src*="/seasons/summer/stem-"]')).toHaveCount(3);
    // tufts of grass along the front, over the footer; nothing is faded out with a mask
    await expect(page.locator('[data-ground="summer"] img[src*="/seasons/summer/front-"]')).toHaveCount(16);
    await expect(page.locator('[data-ground="summer"] .season-ground-piles')).toHaveCSS("mask-image", "none");
  });

  test("Festive is off by default, shows the season's pieces, and survives a reload and a change of season", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = navControls(page).getByRole("switch", { name: "Festive" });
    await expect(festive).toHaveAttribute("aria-checked", "false", { timeout: 15_000 });
    await expect(page.locator(".season-scene")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    // In every landscape on the page: the hero and the "How we work" band.
    await expect(page.locator('#hero .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(7);
    await expect(page.locator('#about .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(6);
    // Autumn also gets pumpkins on the ground of both pictures and a bat at the right edge.
    await expect(page.locator('#hero .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(3);
    await expect(page.locator('#about .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(2);
    const bat = page.locator('.season-bat img[src="/seasons/autumn/bat.webp"]');
    await expect(bat).toBeVisible();
    const width = page.viewportSize()!.width;
    // it slides in from the right, then stays: most of it on screen, the cut end of the branch off it
    await expect.poll(async () => (await page.locator(".season-bat").boundingBox())!.x, { timeout: 15_000 }).toBeLessThan(width - 60);
    const box = (await page.locator(".season-bat").boundingBox())!;
    expect(box.x).toBeGreaterThan(width * 0.75);
    expect(box.x + box.width).toBeGreaterThan(width);
    expect(await page.locator(".season-bat").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator("#hero .season-eyes").first()).toBeAttached({ timeout: 15_000 });

    await pick(page, "Summer");
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(page.locator('#hero .season-scene[data-scene="summer"] .season-firefly')).toHaveCount(46);
    await expect(page.locator(".season-eyes")).toHaveCount(0);
    await expect(page.locator(".season-pumpkin")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(page.locator(".season-scene")).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-decorations"))).toBeNull();
  });

  test("keeps festive pieces inside the hero at phone, tablet and desktop widths", async ({ page }) => {
    await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
    for (const [width, height] of [[390, 780], [820, 1000], [1280, 800], [1920, 1000]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const lights = page.locator("#hero .season-twinkle");
      await expect(lights.first()).toBeAttached({ timeout: 15_000 });
      const inside = await page.evaluate(() => {
        const hero = document.querySelector("#hero")!.getBoundingClientRect();
        return [...document.querySelectorAll("#hero .season-twinkle circle:nth-child(2)")].every((dot) => {
          const box = dot.getBoundingClientRect();
          // tree tops: the upper half of the hero, never over the lower text
          return box.left >= hero.left - 30 && box.right <= hero.right + 30 && box.top < hero.top + hero.height * 0.55;
        });
      });
      expect(inside, `${width}px`).toBe(true);
      expect(await lights.count(), `${width}px`).toBeGreaterThan(8);
      // nothing pushes the page sideways
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test("lives in the menu on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await returning(page);
    await page.goto("/");
    await expect(navControls(page)).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    const menu = page.locator('[data-season-controls="menu"]');
    await expect(menu).toBeVisible();
    const size = await menu.locator(".season-picker span").first().boundingBox();
    expect(size!.width).toBeGreaterThanOrEqual(44);
    await menu.getByRole("radio", { name: "Winter" }).click({ force: true });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    // Choosing a season leaves the menu open.
    await expect(menu).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("swaps at once, with no night, no flying leaf and nothing drifting", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.goto("/");
    // The bookmark simply appears.
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".season-guide")).toBeHidden();
    await bookmark(page).getByRole("button", { name: "Done" }).click();

    await pick(page, "Winter");
    await expect(html(page)).toHaveAttribute("data-season", "winter", { timeout: 400 });
    await expect(page.locator(".season-night")).toBeHidden();
    // The canvas is there but nothing is ever drawn on it.
    const blank = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-season-particles]");
      if (!canvas) return true;
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      return data.every((value) => value === 0);
    });
    expect(blank).toBe(true);
  });
});

test.describe("analytics", () => {
  test("season_changed and decorations_toggled are sent only after consent", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("denot-season-asked", "1");
      } catch {}
    });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    await pick(page, "Winter");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await page.waitForTimeout(2_000);
    expect(rec.requests.map(String)).toEqual([]);

    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    await pick(page, "Summer");
    await expect.poll(() => rec.posthogEvent("season_changed")).toBeTruthy();
    expect(rec.posthogEvent("season_changed")!.properties).toMatchObject({ season: "summer", from: "winter", source: "picker" });
    await expect.poll(() => rec.gaEvent("season_changed")).toBeTruthy();

    await navControls(page).getByRole("switch", { name: "Festive" }).click();
    await expect.poll(() => rec.posthogEvent("decorations_toggled")).toBeTruthy();
    expect(rec.posthogEvent("decorations_toggled")!.properties).toMatchObject({ on: true, season: "summer" });
    expect(rec.failures).toEqual([]);
  });
});
