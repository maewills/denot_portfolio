import { devices, expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { DEFAULT_COPY } from "../src/lib/copy/site-copy";
import { CIRCUITS, LIGHT_CYCLE, levelAt, lightAnimation } from "../src/lib/season/scene/lights";
import { ACTION_GAP_MS, AFTER_BANNER_MS, PROMPT_AFTER_MS, STAY_MS } from "../src/lib/season/bookmark-stay";
import { SEED_DRIFT_MS } from "../src/lib/season/scene/drift";
import { READ_MS } from "../src/lib/season/storage";
import { AnalyticsRecorder, LIVE, acceptAll, banner, essentialOnly } from "./support/analytics";
import { animationsDone, frames, hydrated, jumpBy, runPast, scrollRest } from "./support/settle";
import { returning, starsGone } from "./support/visitor";

/**
 * Seasons (docs/seasons.md): the site always opens in autumn; a bookmark then
 * offers today's season and Festive decorations; the picker in the nav
 * changes season at any time and the choice is remembered.
 */

const html = (page: Page) => page.locator("html");
const bookmark = (page: Page) => page.getByRole("dialog", { name: /Autumn\s*is where/i });
const navControls = (page: Page) => page.locator('[data-season-controls="nav"]');
const pick = (page: Page, season: string) => navControls(page).getByRole("radio", { name: season }).click({ force: true });
/** Festive: the lightbulb in the bottom right-hand corner. */
const bulb = (page: Page) => page.locator("[data-festive-button]");

/**
 * Runs `change` and waits for the page to start again: on the home page a
 * change of season reloads it, at the very top, so its opening plays again.
 */
async function startsAgain(page: Page, change: () => Promise<unknown>) {
  await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
  const loaded = page.waitForEvent("load", { timeout: 20_000 });
  await change();
  await loaded;
  const after = await page.evaluate(() => ({ sameVisit: "__sameVisit" in window, path: location.pathname, top: window.scrollY }));
  expect(after).toEqual({ sameVisit: false, path: "/", top: 0 });
}

/** Scrolls down and waits for the smooth scrolling to come to rest; returns where. */
async function scrollDown(page: Page, by: number) {
  await page.mouse.wheel(0, by);
  let last = -1;
  await expect
    .poll(async () => {
      const now = await page.evaluate(() => window.scrollY);
      const still = now === last && now > by / 2;
      last = now;
      return still;
    }, { intervals: [250] })
    .toBe(true);
  return last;
}

/**
 * Records, on every page load, what of the bookmark animated: the leaf
 * ("season-guide"), the unrolling ("bm-body", "bm-roll") and the sheet's
 * swing ("season-bookmark"). A page where it does not drop records nothing.
 */
async function watchBookmark(page: Page) {
  await page.addInitScript(() => {
    const animated: string[] = [];
    Object.assign(window, { __bookmarkAnimated: animated });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
      const name = typeof this.className === "string" ? this.className.split(" ")[0] : "";
      if (/^(season-guide|season-bookmark|bm-)/.test(name)) animated.push(name);
      return animate.apply(this, args);
    };
  });
}
/**
 * The bookmark has not come, nor its leaf flown: the page's clock (it must be
 * installed) run on past the opening, the banner's pause and the leaf's
 * flight, which would have set the leaf flying at once.
 */
async function noBookmark(page: Page) {
  await runPast(page, PROMPT_AFTER_MS + AFTER_BANNER_MS + 2_500);
  await expect(bookmark(page)).toHaveCount(0);
  const flying = await page.locator(".season-guide").evaluateAll((leaves) => leaves.reduce((n, leaf) => n + leaf.getAnimations().length, 0));
  expect(flying).toBe(0);
}
const bookmarkAnimated = (page: Page) => page.evaluate(() => (window as unknown as { __bookmarkAnimated: string[] }).__bookmarkAnimated);

test.describe("a first visit", () => {
  test("opens in autumn, exactly as before, whatever the date", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(html(page)).toHaveAttribute("data-deco", "off");
    // Autumn's own night sky, footer strip and slider colours, to the digit.
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return ["--night-rgb", "--strip", "--slider-after-rgb", "--hero-grade", "--color-paper", "--color-ink"].map((name) => style.getPropertyValue(name).replace(/\s+/g, " ").replace(/\) ?(?=\w)/g, ") ").trim());
    });
    // how the minifier spaces a list of filters is not the site's choice: one space between each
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
        getComputedStyle(el.querySelector(".xd-words .space-y-8 > div")!).color,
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

test.describe("the picker", () => {
  test("on the home page, falls to night and starts the page again from the top, in the new season", async ({ page }) => {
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
    // Smooth scrolling may still be moving when the season is picked: the page starts at the top all the same.
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400);

    await startsAgain(page, async () => {
      await pick(page, "Spring");
      // Dusk first: the page goes only once it is dark.
      await expect(page.locator(".season-night")).toBeVisible();
    });
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(navControls(page).getByRole("radio", { name: "Spring" })).toBeChecked({ timeout: 15_000 });
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season"))).toBe("spring");
    // The opening plays again: the hero starts in spring's night (black, never green) and breaks into day.
    const overlay = page.locator(".hero-overlay");
    await expect(overlay).toHaveCSS("background-image", /rgba\(11, 12, 16, 0\.85\)/);
    await expect.poll(() => overlay.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 10_000 }).toBeLessThan(0.05);
    await expect(page.locator(".season-night")).toBeHidden();
    await expect(page.locator('canvas[data-season-particles="spring"]')).toBeAttached();
    // What falls in spring is the illustrated blossom and petals.
    await expect.poll(() => blossoms.some((url) => url.includes("blossom-")) && blossoms.some((url) => url.includes("petal-"))).toBe(true);
    // Autumn's leaf piles give way to the illustrated blossom piles.
    await expect(page.locator(".season-autumn-ground")).toHaveCSS("display", "none");
    await expect(page.locator('[data-ground="spring"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="spring"] img[src*="/seasons/spring/pile-"]').first()).toBeAttached();
    await expect(page.locator('[data-ground="winter"]')).toHaveCSS("display", "none");

    await page.goto("/field-notes");
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator("main.page-frame")).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim())).toBe("#f6efe0");
  });

  test("elsewhere, changes season through night in place, where the visitor is", async ({ page }) => {
    await returning(page, { "denot-season": "spring" });
    await page.goto("/about");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    const scrolled = await scrollDown(page, 900);
    await page.evaluate(() => Object.assign(window, { __sameVisit: true }));

    await pick(page, "Autumn");
    await expect(page.locator(".season-night")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(page.locator(".season-night")).toBeHidden({ timeout: 10_000 });
    // No reload, and the page has not moved.
    expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrolled)).toBeLessThan(2);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season"))).toBe("autumn");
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
    // no piles: the tufts are the ground, single clocks standing sparsely in it
    await expect(page.locator('[data-ground="summer"] .season-ground-piles img')).toHaveCount(0);
    await expect(page.locator('[data-ground="summer"] img.season-ground-standing')).toHaveCount(11);
    // whole clocks only, alone or with two seeds drifting off: none half blown, which looked cut off
    const clocks = await page.locator('[data-ground="summer"] img.season-ground-standing').evaluateAll((all) => all.map((img) => img.getAttribute("src")));
    expect(new Set(clocks)).toEqual(new Set(["/seasons/summer/stem-1.webp", "/seasons/summer/stem-seeds.webp"]));
    // thick grass behind the clocks, tufts along the front over the footer;
    // nothing is faded out with a mask
    await expect(page.locator('[data-ground="summer"] img.season-ground-behind')).toHaveCount(6);
    await expect(page.locator('[data-ground="summer"] img.season-ground-front')).toHaveCount(26);
    // the owner's olive tufts among them, both pictures
    const olive = await page.locator('[data-ground="summer"] img.season-ground-front[src*="/front-tuft-"]').evaluateAll((all) => all.map((img) => img.getAttribute("src")));
    expect(olive).toHaveLength(10);
    expect(new Set(olive)).toEqual(new Set(["/seasons/summer/front-tuft-1.webp", "/seasons/summer/front-tuft-2.webp"]));
    const layers = await page.locator('[data-ground="summer"]').evaluate((ground) => {
      const z = (selector: string) => Number(getComputedStyle(ground.querySelector(selector)!).zIndex);
      return { stems: z("img.season-ground-standing"), behind: z("img.season-ground-behind"), piles: z(".season-ground-piles"), front: z("img.season-ground-front") };
    });
    expect(layers.behind).toBeLessThan(layers.piles);
    expect(layers.behind).toBeGreaterThanOrEqual(layers.stems);
    expect(layers.front).toBeGreaterThan(layers.piles);
    await expect(page.locator('[data-ground="summer"] .season-ground-piles')).toHaveCSS("mask-image", "none");
  });

  test("summer's dandelions stand sparsely across the whole width, never over the closing words", async ({ page }) => {
    await returning(page, { "denot-season": "summer" });
    // short windows and tall: the words are centred in a section as tall as the window
    const windows = [[390, 664], [390, 844], [600, 900], [767, 600], [767, 1024], [1024, 600], [1024, 768], [1280, 800], [1440, 700], [1440, 900], [1920, 1080]];
    for (const [width, height] of windows) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const ground = page.locator('[data-ground="summer"]');
      await ground.scrollIntoViewIfNeeded();
      await expect(ground.locator("img.season-ground-standing").first()).toBeVisible();
      // every piece loaded (they are lazy): one not yet in is no height at all
      await expect
        .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
        .toBe(true);
      const seen = await page.evaluate(() => {
        const box = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        const closing = [...document.querySelectorAll("p")].find((p) => p.textContent!.includes("kind of work gets built"))!;
        // every line of the words in that column, the closing line and those above it
        const lines = [...closing.parentElement!.querySelectorAll("p")].flatMap((p) => {
          const range = document.createRange();
          range.selectNodeContents(p);
          return [...range.getClientRects()].map((line) => ({ ...box(line), text: p.textContent!.slice(0, 30) }));
        });
        const ground = document.querySelector('[data-ground="summer"]')!;
        return {
          lines,
          clocks: [...ground.querySelectorAll("img.season-ground-standing")].map((img) => box(img.getBoundingClientRect())),
          // where the grass behind the clocks comes to, at its lowest
          grassTop: Math.max(...[...ground.querySelectorAll("img.season-ground-behind")].map((img) => img.getBoundingClientRect().top)),
        };
      });
      const where = `${width} x ${height}`;
      expect(seen.clocks, where).toHaveLength(width < 768 ? 5 : 11);
      // from one edge to the other, with no stretch bare of them
      const centres = seen.clocks.map((clock) => (clock.left + clock.right) / 2 / width).sort((a, b) => a - b);
      expect(centres[0], where).toBeLessThan(width < 768 ? 0.12 : 0.08);
      expect(centres[centres.length - 1], where).toBeGreaterThan(width < 768 ? 0.85 : 0.9);
      for (let i = 1; i < centres.length; i++) expect(centres[i] - centres[i - 1], where).toBeLessThan(width < 768 ? 0.27 : 0.15);
      const wordsRight = Math.max(...seen.lines.map((line) => line.right));
      for (const clock of seen.clocks) {
        // under the words, never taller than the grass, in any window
        if (clock.left < wordsRight) expect(clock.top, `${where}: a clock under the words`).toBeGreaterThanOrEqual(seen.grassTop - 1);
        // and in a window of usual height, clear of every line of them
        if (height < 768) continue;
        for (const line of seen.lines) {
          const over = clock.left < line.right && clock.right > line.left && clock.top < line.bottom && clock.bottom > line.top;
          expect(over, `${where}: a clock over "${line.text}"`).toBe(false);
        }
      }
    }
  });

  test("every summer clock shows its head above the grass, on a phone and a desktop", async ({ page }) => {
    // the rising seeds hold still, so two pictures of the page differ only in the grass
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, { "denot-season": "summer" });
    for (const width of [390, 600, 767, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const ground = page.locator('[data-ground="summer"]');
      await ground.scrollIntoViewIfNeeded();
      await expect
        .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
        .toBe(true);
      // and the clocks have come to rest: below 768 px the footer first draws
      // the desktop's arrangement and swaps to the phone's once script has run
      // (Footer.tsx, isMobile), so they are measured once two looks a quarter
      // of a second apart agree, each clock's picture in
      let last = "";
      await expect
        .poll(
          async () => {
            const now = await ground.locator("img.season-ground-standing").evaluateAll((all) =>
              JSON.stringify(
                all.map((img) => {
                  const box = img.getBoundingClientRect();
                  return [(img as HTMLImageElement).naturalWidth > 0, ...[box.left, box.top, box.width, box.height].map(Math.round)];
                }),
              ),
            );
            const still = now === last && !now.includes("false");
            last = now;
            return still;
          },
          { intervals: [250] },
        )
        .toBe(true);
      // the top 30 % of each clock's box holds its head
      const heads = await ground.locator("img.season-ground-standing").evaluateAll((all) =>
        all.map((img) => {
          const box = img.getBoundingClientRect();
          return { x: Math.round(box.left), y: Math.round(box.top), w: Math.round(box.width), h: Math.round(0.3 * box.height) };
        }),
      );
      // the white of each head on screen: bright and near neutral, where grass and page are not
      const white = async () => {
        const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
        return heads.map(({ x, y, w, h }) => {
          let count = 0;
          for (let row = Math.max(0, y); row < Math.min(info.height, y + h); row++) {
            for (let col = Math.max(0, x); col < Math.min(info.width, x + w); col++) {
              const at = (row * info.width + col) * info.channels;
              const [lo, hi] = [Math.min(data[at], data[at + 1], data[at + 2]), Math.max(data[at], data[at + 1], data[at + 2])];
              if (lo >= 200 && hi - lo <= 30) count++;
            }
          }
          return count;
        });
      };
      // a count once two looks a quarter of a second apart agree: a picture
      // taken straight after the grass is hidden can still show it
      const settledWhite = async () => {
        let last = "";
        let counts: number[] = [];
        await expect
          .poll(
            async () => {
              counts = await white();
              const now = JSON.stringify(counts);
              const still = now === last;
              last = now;
              return still;
            },
            { intervals: [250] },
          )
          .toBe(true);
        return counts;
      };
      const shown = await settledWhite();
      await ground.locator("img.season-ground-behind, img.season-ground-front").evaluateAll((all) => all.forEach((img) => ((img as HTMLElement).style.visibility = "hidden")));
      const whole = await settledWhite();
      for (const [i, count] of whole.entries()) {
        expect(count, `${width} px, clock ${i}: its head is on screen`).toBeGreaterThan(40);
        expect(shown[i] / count, `${width} px, clock ${i}: how much of its head shows`).toBeGreaterThan(0.5);
      }
    }
  });

  /** Goes to `path` in summer in a `width` x `height` window, at the foot of the page with every piece of the ground in. */
  async function summerFoot(page: Page, path: string, width: number, height: number) {
    await page.setViewportSize({ width, height });
    await page.goto(path);
    const ground = page.locator('[data-ground="summer"]');
    await ground.scrollIntoViewIfNeeded();
    await expect
      .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
      .toBe(true);
    // the phone's arrangement once script has run (Footer.tsx, isMobile)
    await expect(ground.locator("img.season-ground-standing")).toHaveCount(width < 768 ? 5 : 11);
    return ground;
  }

  type Clip = { x: number; y: number; width: number; height: number };
  /** The mean colour of a strip of the window, as [red, green, blue]. */
  async function meanColour(page: Page, clip: Clip) {
    const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i += info.channels) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    return sum.map((total) => total / (data.length / info.channels));
  }
  /** The mean colours of strips of the window once the page has come to rest:
   *  the opening's stars have gone from over it (they hold still until they
   *  go, so looks alone cannot tell), and, as its colours fade in while it
   *  opens, two looks a quarter of a second apart agree. */
  async function restingColours(page: Page, clips: Clip[]) {
    await starsGone(page);
    const look = () => Promise.all(clips.map((clip) => meanColour(page, clip)));
    let last = await look();
    await expect
      .poll(
        async () => {
          const now = await look();
          const still = now.every((rgb, i) => rgb.every((value, c) => Math.abs(value - last[i][c]) < 0.1));
          last = now;
          return still;
        },
        { intervals: [250] },
      )
      .toBe(true);
    return last;
  }

  test("summer's grass and clocks glow softly, the same on a phone and a desktop, from the footer's edge to above every head", async ({ page }) => {
    // the rising seeds hold still, so two pictures of the page differ only in the glow
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, { "denot-season": "summer" });
    const lift: number[] = [];
    for (const [width, height] of [[390, 844], [1440, 900], [1920, 1080]]) {
      const ground = await summerFoot(page, "/", width, height);
      const where = `${width} px`;
      const glow = ground.locator(".season-ground-glow");
      await expect(glow, where).toHaveCount(1);
      await expect(glow, where).toBeVisible();
      const seen = await page.evaluate(() => {
        const ground = document.querySelector('[data-ground="summer"]')!;
        const glow = ground.querySelector<HTMLElement>(".season-ground-glow")!;
        const clocks = [...ground.querySelectorAll("img.season-ground-standing")];
        return {
          glow: glow.getBoundingClientRect().toJSON() as DOMRect,
          footerTop: ground.closest("footer")!.getBoundingClientRect().top,
          heads: clocks.map((img) => img.getBoundingClientRect().toJSON() as DOMRect),
          glowZ: Number(getComputedStyle(glow).zIndex),
          clockZ: Number(getComputedStyle(clocks[0]).zIndex),
          events: getComputedStyle(glow).pointerEvents,
          layers: getComputedStyle(glow).backgroundImage,
          capped: glow.getBoundingClientRect().height < parseFloat(getComputedStyle(glow).height) - 1,
          halos: clocks.map((img) => getComputedStyle(img).filter),
          grassTop: Math.min(...[...ground.querySelectorAll("img.season-ground-behind")].map((img) => img.getBoundingClientRect().top)),
        };
      });
      // its foot on the footer's top edge: nothing glows on the footer
      expect(Math.abs(seen.glow.bottom - seen.footerTop), where).toBeLessThanOrEqual(1);
      // from edge to edge, up past every clock's head
      expect(seen.glow.left, where).toBeLessThanOrEqual(0);
      expect(seen.glow.right, where).toBeGreaterThanOrEqual(width);
      for (const head of seen.heads) expect(head.top - seen.glow.top, where).toBeGreaterThanOrEqual(30);
      // the grass's tips two fifths of the way up it, on a phone as on a
      // desktop, in a window tall enough that the nav does not cut it short
      expect(seen.capped, where).toBe(false);
      const tips = (seen.glow.bottom - seen.grassTop) / seen.glow.height;
      expect(tips, where).toBeGreaterThan(0.36);
      expect(tips, where).toBeLessThan(0.44);
      // behind the clocks and the grass, and never in the way of a click
      expect(seen.glowZ, where).toBeLessThan(seen.clockZ);
      expect(seen.events, where).toBe("none");
      expect(seen.layers, where).toContain("radial-gradient");
      // each clock wears a halo of it, two fifths or so of its head across
      for (const [i, halo] of seen.halos.entries()) {
        const blur = Number(/drop-shadow\(.*?\) 0px 0px ([\d.]+)px\)/.exec(halo)?.[1]);
        const head = 0.25 * seen.heads[i].height;
        expect(blur / head, `${where}, clock ${i}: ${halo}`).toBeGreaterThan(0.25);
        expect(blur / head, `${where}, clock ${i}: ${halo}`).toBeLessThan(0.6);
      }

      // and it is there to see: just above the grass the page is lighter and
      // warmer with it than without it
      const band = { x: 0, y: Math.round(seen.glow.top + (seen.grassTop - seen.glow.top) * 0.8), width, height: 12 };
      const [lit] = await restingColours(page, [band]);
      await glow.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
      const unlit = await meanColour(page, band);
      const light = (rgb: number[]) => rgb[0] + rgb[1] + rgb[2];
      lift.push(light(lit) - light(unlit));
      expect(light(lit) - light(unlit), `${where}: lighter`).toBeGreaterThan(30);
      // warm, golden rather than a cold white: it adds more green than blue
      expect(lit[1] - unlit[1], `${where}: warmer`).toBeGreaterThan(lit[2] - unlit[2]);
    }
    // as plain on a desktop as on a phone
    expect(Math.min(...lift) / Math.max(...lift)).toBeGreaterThan(0.4);
    // a light of summer's evenings only
    await expect(page.locator('[data-ground="spring"] .season-ground-glow, [data-ground="winter"] .season-ground-glow')).toHaveCount(0);
  });

  test("summer's glow keeps clear of words: they read exactly as without it, on the home page and the others", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, { "denot-season": "summer" });
    // windows of a laptop's height, where the closing words come down into
    // the glow, and wide ones, where it rises to a page's last lines
    const visits: [string, number, number][] = [
      ["/", 390, 844], ["/", 1024, 768], ["/", 1280, 720], ["/", 1366, 768], ["/", 1440, 900],
      ["/about", 1920, 1080], ["/sponsor", 1920, 1080], ["/work", 1920, 1080],
    ];
    let inside = 0;
    for (const [path, width, height] of visits) {
      const ground = await summerFoot(page, path, width, height);
      const where = `${path} at ${width} x ${height}`;
      // every line of words reaching into the glow's box
      const lines = await page.evaluate(() => {
        const glow = document.querySelector('[data-ground="summer"] .season-ground-glow')!.getBoundingClientRect();
        const found: { x: number; y: number; width: number; height: number; text: string }[] = [];
        for (const root of document.querySelectorAll("[data-ground-clear]")) {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent!.trim() || node.parentElement!.closest('[aria-hidden="true"]')) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const line of range.getClientRects()) {
              const top = Math.max(line.top, glow.top, 0);
              const bottom = Math.min(line.bottom, glow.bottom, window.innerHeight);
              if (line.width < 1 || bottom - top < 4 || line.right <= 0 || line.left >= window.innerWidth) continue;
              // the part of it in the glow, and not under the grass, whose tips come to the glow's two fifths
              if (top > glow.bottom - 0.4 * glow.height) continue;
              found.push({ x: Math.max(0, Math.floor(line.left)), y: Math.floor(top), width: Math.ceil(Math.min(line.right, window.innerWidth) - Math.max(0, line.left)), height: Math.ceil(bottom - top), text: node.textContent!.trim().slice(0, 30) });
            }
          }
        }
        return found;
      });
      inside += lines.length;
      const lit = await restingColours(page, lines);
      await ground.locator(".season-ground-glow").evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
      const unlit = await Promise.all(lines.map((line) => meanColour(page, line)));
      for (const [i, line] of lines.entries()) {
        const change = Math.max(...lit[i].map((value, c) => Math.abs(value - unlit[i][c])));
        expect(change, `${where}: "${line.text}"`).toBeLessThan(1.5);
      }
    }
    // the windows do bring words into the glow's box: the test is not idle
    expect(inside).toBeGreaterThan(5);
  });

  test("summer's glow never rises behind the nav, scrolled to the foot of a short window", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, { "denot-season": "summer" });
    for (const [path, width, height] of [["/", 1440, 700], ["/", 1024, 600], ["/about", 1366, 768], ["/", 390, 664]] as const) {
      await summerFoot(page, path, width, height);
      // as far down as the page goes
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              window.scrollTo(0, document.documentElement.scrollHeight);
              return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            }),
          { intervals: [250] },
        )
        .toBe(true);
      const seen = await page.evaluate(() => ({
        glow: document.querySelector('[data-ground="summer"] .season-ground-glow')!.getBoundingClientRect().top,
        bar: document.querySelector("[data-ground-ceiling]")!.getBoundingClientRect().bottom,
      }));
      expect(seen.glow, `${path} at ${width} x ${height}`).toBeGreaterThanOrEqual(seen.bar);
    }
  });

  test("Festive is off by default, shows the season's pieces, and survives a reload and a change of season", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toHaveAttribute("aria-checked", "false", { timeout: 15_000 });
    await expect(page.locator(".season-scene")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    // In every landscape on the page: the hero and the "How we work" band.
    // One pair of eyes, in the hero's trees; none in the band.
    await expect(page.locator('#hero .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(1);
    await expect(page.locator('#about .season-scene[data-scene="autumn"]')).toBeAttached();
    await expect(page.locator('#about .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(0);
    // Autumn also gets pumpkins on the ground of both pictures and a bat at the right edge.
    await expect(page.locator('#hero .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(3);
    await expect(page.locator('#about .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(2);
    // each a jack-o'-lantern: its face lit from inside, the light it throws, flickering as a candle
    await expect(page.locator('#hero .season-pumpkin image.season-lantern[href="/seasons/autumn/pumpkin-glow.webp"]')).toHaveCount(3);
    await expect(page.locator("#hero .season-pumpkin .season-lantern-light")).toHaveCount(3);
    await expect(page.locator("#hero .season-lantern").first()).toHaveCSS("animation-name", "season-candle");
    await expect(page.locator("#hero .season-lantern-light").first()).toHaveCSS("animation-name", "season-candle");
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

    await startsAgain(page, () => pick(page, "Summer"));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator('#hero .season-scene[data-scene="summer"] .season-firefly')).toHaveCount(46, { timeout: 15_000 });
    await expect(page.locator(".season-eyes")).toHaveCount(0);
    await expect(page.locator(".season-pumpkin")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(page.locator(".season-scene")).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-decorations"))).toBeNull();
  });

  test("Festive is an easter egg: a lightbulb, small, in the bottom right-hand corner of the home page and not in the nav", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toBeVisible({ timeout: 15_000 });
    // A switch named Festive, with no words of its own; its tooltip says what the season brings out.
    await expect(page.getByRole("switch", { name: "Festive", exact: true })).toHaveCount(1);
    await expect(page.locator("nav").getByRole("switch")).toHaveCount(0);
    await expect(festive).toHaveAttribute("title", DEFAULT_COPY["nav.season.festive.autumn"]);
    await expect(festive).toHaveText("");
    // the owner's drawing, loaded
    const picture = festive.locator("img");
    await expect(picture).toHaveAttribute("alt", "");
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await picture.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain("festive%2Flightbulb.png");

    // Where a chat helper sits: in the corner, small, and there wherever the page is scrolled
    const { width, height } = page.viewportSize()!;
    const at = (await festive.boundingBox())!;
    expect(at.width).toBeLessThanOrEqual(56);
    expect(at.width).toBeGreaterThanOrEqual(44);
    expect(width - (at.x + at.width)).toBeGreaterThanOrEqual(12);
    expect(width - (at.x + at.width)).toBeLessThanOrEqual(28);
    expect(height - (at.y + at.height)).toBeGreaterThanOrEqual(12);
    expect(height - (at.y + at.height)).toBeLessThanOrEqual(28);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
    expect(await festive.boundingBox()).toEqual(at);

    // On: the bulb flickers alight in a warm glow with the season's colour round it, and throws sparkles.
    const halo = festive.locator(".festive-ring");
    await expect(halo).toHaveCSS("box-shadow", "none");
    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(festive.locator(".festive-sparks i")).toHaveCount(8);
    // The outer glow is the season's colour, mixed exactly as the stylesheet mixes it.
    const accent = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "color-mix(in srgb, var(--season-accent) 38%, transparent)";
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect.poll(() => halo.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(accent);
    await expect(festive.locator("img")).toHaveCSS("animation-name", "festive-flicker");
    // The keyboard turns it off again.
    await festive.focus();
    await page.keyboard.press("Space");
    await expect(festive).toHaveAttribute("aria-checked", "false");
    await expect(html(page)).toHaveAttribute("data-deco", "off");

    await expect(page.locator(".season-night")).toBeHidden();

    // The home page only, where the Festive pieces are: no bulb on any other page.
    for (const path of ["/about", "/work", "/field-notes"]) {
      await page.goto(path);
      await expect(page.locator("nav").first(), path).toBeVisible({ timeout: 15_000 });
      await expect(bulb(page), path).toHaveCount(0);
    }
  });

  test("the bulb pulses twice once the visitor has scrolled past the storybook, and not before", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toBeVisible({ timeout: 15_000 });
    const storybook = page.locator("#work");
    await expect(storybook).toHaveAttribute("data-festive-nudge", "");
    // reading the storybook: still
    await storybook.scrollIntoViewIfNeeded();
    await jumpBy(page, 1); // a scroll the page hears, then the frame its watcher looks in
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");
    // past it: two pulses, then rest
    await page.evaluate(() => {
      const book = document.querySelector("#work")!;
      window.scrollBy({ top: book.getBoundingClientRect().bottom + 40, behavior: "instant" });
    });
    await expect(festive).toHaveAttribute("data-nudging", "");
    // the nudge, twice, after the bulb's entrance clock, which it keeps running
    // (seasons.css; docs/entrances.md)
    await expect(festive).toHaveCSS("animation-name", "enter-anyway, festive-nudge");
    await expect(festive).toHaveCSS("animation-iteration-count", "1, 2");
    await expect(festive).not.toHaveAttribute("data-nudging", { timeout: 5_000 });
    // once a page: back up and past it again, it stays still
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");

    // With Festive already on, there is nothing to point out.
    await festive.click();
    await page.reload();
    await expect(festive).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
    await hydrated(page);
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");
  });

  test("in spring, Festive puts one tree in heavy blossom, soft and a little see-through, lit as for yozakura with paper lanterns, and dew that glitters", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
    await expect(festive).toHaveAttribute("title", DEFAULT_COPY["nav.season.festive.spring"]);

    // The owner's blossom, thick on the one crown right of the words, and nowhere else.
    const tree = page.locator("#hero .season-blossom-tree image");
    await expect.poll(() => tree.count(), { timeout: 15_000 }).toBeGreaterThan(60);
    const crown = await page.evaluate(() => {
      const hero = document.querySelector("#hero")!.getBoundingClientRect();
      const boxes = [...document.querySelectorAll("#hero .season-blossom-tree image")].map((el) => el.getBoundingClientRect());
      const left = Math.min(...boxes.map((b) => b.left));
      const right = Math.max(...boxes.map((b) => b.right));
      const top = Math.min(...boxes.map((b) => b.top));
      const bottom = Math.max(...boxes.map((b) => b.bottom));
      const sources = new Set([...document.querySelectorAll("#hero .season-blossom-tree image")].map((el) => el.getAttribute("href")));
      return { left: left / hero.width, right: right / hero.width, top: (top - hero.top) / hero.height, bottom: (bottom - hero.top) / hero.height, sources: [...sources] };
    });
    expect(crown.left).toBeGreaterThan(0.5);
    expect(crown.right).toBeLessThan(0.75);
    expect(crown.right - crown.left).toBeLessThan(0.22);
    expect(crown.top).toBeGreaterThan(0.02);
    expect(crown.bottom).toBeLessThan(0.36);
    // the owner's flowers, and loose petals among them
    expect(crown.sources.every((src) => /^\/seasons\/spring\/(blossom-[123]|petal-[1-7])\.webp$/.test(src!))).toBe(true);
    expect(crown.sources.some((src) => src!.includes("/petal-"))).toBe(true);
    await expect.poll(() => tree.first().evaluate((img: SVGImageElement) => img.getBBox().width)).toBeGreaterThan(0);
    // soft: every flower drawn through a blur, and the whole crown a little see-through
    expect(await page.locator("#hero .season-blossom-tree image").evaluateAll((all) => all.every((img) => /url\(#.+-(far|near)\)/.test(img.parentElement!.getAttribute("filter") ?? "")))).toBe(true);
    expect(Number(await page.locator("#hero .season-blossom-tree").getAttribute("opacity"))).toBeLessThan(1);

    // Dew, mostly in the grass and a little on the leaves; nothing in the sky, no beams.
    // (the two sparkle shapes, kept in <defs> for the drops to use, draw nothing themselves)
    await expect(page.locator("#hero .season-beam, #hero .season-cloud, #hero .season-glint, #hero .season-glisten, #hero .season-scene path:not(defs path)")).toHaveCount(0);
    await expect(page.locator("#hero .season-scene defs path")).toHaveCount(2);
    const inGrass = await page.locator('#hero .season-dewdrop[data-on="grass"]').count();
    const onLeaves = await page.locator('#hero .season-dewdrop[data-on="leaf"]').count();
    expect(onLeaves).toBeGreaterThan(0);
    expect(inGrass).toBeGreaterThan(onLeaves * 2.5);
    // Each drop glitters at its own random moments: two patterns of spark, every drop on its own cycle.
    const glitter = page.locator("#hero .season-glitter");
    expect(await glitter.count()).toBe(inGrass + onLeaves);
    const timings = await glitter.evaluateAll((all) => all.map((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, cycle: style.animationDuration, opacity: style.opacity };
    }));
    expect(new Set(timings.map((t) => t.name))).toEqual(new Set(["season-glitter", "season-glitter-alt"]));
    expect(new Set(timings.map((t) => t.cycle)).size).toBeGreaterThan(timings.length * 0.8);
    // dark between sparks, so most are out at any moment
    expect(timings.filter((t) => Number(t.opacity) < 0.05).length).toBeGreaterThan(timings.length * 0.8);
    // at its spark, a drop is fully lit, and a moment later dark again
    const spark = await glitter.first().evaluate((el) => {
      const [animation] = el.getAnimations();
      animation.pause();
      const timing = animation.effect!.getTiming();
      const cycle = Number(timing.duration);
      const at = el.classList.contains("season-glitter-alt") ? 0.642 : 0.012;
      const seek = (share: number) => {
        // a CSS animation's current time counts from before its (negative) delay
        animation.currentTime = Number(timing.delay) + cycle * (1 + share);
        return Number(getComputedStyle(el).opacity);
      };
      return { peak: seek(at), after: seek(at + 0.05) };
    });
    expect(spark.peak).toBeGreaterThan(0.95);
    expect(spark.after).toBe(0);

    // Small paper lanterns hung at random in the leaves, right of the words
    // and above the library stamp, no line between them, each lit and
    // swaying in its own time.
    const lanterns = page.locator("#hero .season-paper-lantern");
    expect(await lanterns.count()).toBeGreaterThanOrEqual(3);
    expect(await lanterns.count()).toBeLessThanOrEqual(12);
    await expect(page.locator("#hero .season-lantern-line, #hero .season-scene polyline:not(defs polyline)")).toHaveCount(0);
    const hung = await page.evaluate(() => {
      const hero = document.querySelector("#hero")!.getBoundingClientRect();
      const boxes = [...document.querySelectorAll("#hero .season-paper-sway use")].map((el) => el.getBoundingClientRect());
      return {
        left: Math.min(...boxes.map((b) => b.left)) / hero.width,
        bottom: Math.max(...boxes.map((b) => b.bottom)) / hero.height,
        tops: boxes.map((b) => b.top),
        tallest: Math.max(...boxes.map((b) => b.height)),
        slim: boxes.every((b) => b.height > b.width * 1.5),
      };
    });
    // right of the words, which end before the middle of the hero
    expect(hung.left).toBeGreaterThan(0.5);
    expect(hung.bottom).toBeLessThan(0.42);
    // small: a lantern with its strip of paper is under 32 px tall on a laptop, and taller than wide
    expect(hung.tallest).toBeLessThan(32);
    expect(hung.tallest).toBeGreaterThan(16);
    expect(hung.slim).toBe(true);
    // at many heights, not in a row
    expect(Math.max(...hung.tops) - Math.min(...hung.tops)).toBeGreaterThan(40);
    // and a soft light in the trees under the signature
    await expect(page.locator("#hero .season-soft-glow")).toHaveCount(1);
    const sways = await page.locator("#hero .season-paper-sway").evaluateAll((all) => all.map((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, cycle: style.animationDuration };
    }));
    expect(sways.every((sway) => sway.name === "season-paper-sway")).toBe(true);
    expect(new Set(sways.map((sway) => sway.cycle)).size).toBeGreaterThanOrEqual(sways.length - 1);
    // every lantern is drawn (the one drawing they share has a size on the page)
    expect(await page.locator("#hero .season-paper-sway use").evaluateAll((all) => all.every((use) => (use as SVGUseElement).getBBox().width > 0))).toBe(true);
    await expect(page.locator("#hero .season-paper-bloom").first()).toHaveCSS("animation-name", "season-paper-breathe");
    // The trees glow: light in the tree tops behind the blossom, the crown lit, a pool and two lamps at its foot.
    expect(await page.locator("#hero .season-tree-tops circle").count()).toBeGreaterThan(8);
    await expect(page.locator("#hero .season-crown-glow")).toHaveCount(1);
    await expect(page.locator("#hero .season-ground-lamp")).toHaveCount(2);
    const lit = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const [crown, glow, pool] = [box("#hero .season-blossom-tree"), box("#hero .season-crown-glow"), box("#hero .season-ground-pool")];
      return { round: glow.left < crown.left && glow.right > crown.right, under: pool.top > crown.top + crown.height * 0.9 };
    });
    expect(lit).toEqual({ round: true, under: true });
    // nothing pushes the page sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // The "How we work" band: its tree by the river and the six others chosen
    // to flower with it, lanterns in their leaves, and dew on its banks.
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator("#about .season-blossom-tree image").count()).toBeGreaterThan(40);
    await expect(page.locator("#about .season-blossom-tree")).toHaveCount(7);
    expect(await page.locator("#about .season-blossom-tree").evaluateAll((all) => all.every((tree) => tree.querySelectorAll("image").length > 3))).toBe(true);
    await expect(page.locator("#about .season-crown-glow")).toHaveCount(7);
    expect(await page.locator("#about .season-paper-lantern").count()).toBeGreaterThanOrEqual(3);
    // the two trees in flower behind the words glow softly
    await expect(page.locator("#about .season-soft-glow")).toHaveCount(2);
    expect(await page.locator("#about .season-dewdrop").count()).toBeGreaterThan(15);
    await expect(page.locator("#about .season-dewdrop").first()).toBeVisible();

    // Off: all of it goes.
    await festive.click();
    await expect(page.locator(".season-scene")).toHaveCount(0);
  });

  test("on a phone, the band's dew stays hidden under the words", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    await expect(page.locator("#hero .season-blossom-tree image").first()).toBeAttached({ timeout: 15_000 });
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.locator("#about .season-scene")).toBeAttached();
    expect(await page.locator("#about .season-dewdrop").evaluateAll((all) => all.every((el) => getComputedStyle(el).display === "none"))).toBe(true);
    // the hero's dew is still there
    await expect(page.locator("#hero .season-dewdrop").first()).toHaveCSS("display", "inline");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("keeps festive pieces inside the hero at phone, tablet and desktop widths", async ({ page }) => {
    await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
    for (const [width, height] of [[390, 780], [820, 1000], [1280, 800], [1920, 1000]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const lights = page.locator("#hero .season-light");
      await expect(lights.first()).toBeAttached({ timeout: 15_000 });
      const inside = await page.evaluate(() => {
        const hero = document.querySelector("#hero")!.getBoundingClientRect();
        // each bulb's glass
        return [...document.querySelectorAll("#hero .season-light > circle:first-child")].every((dot) => {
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

  test("winter's Christmas lights blink in a pattern: each circuit's bulbs in step, running the program", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
    await page.goto("/");
    const lit = page.locator("#hero .season-light-lit");
    await expect(lit.first()).toBeAttached({ timeout: 15_000 });
    // every bulb wired to one of the circuits, and every circuit with bulbs
    const wired = await lit.evaluateAll((els) => els.map((el) => Number(el.getAttribute("data-circuit"))));
    expect(wired.length).toBeGreaterThan(20);
    expect(new Set(wired)).toEqual(new Set([...Array(CIRCUITS).keys()]));
    // each bulb runs its circuit's part of the program, and every bulb keeps one clock
    const clocks = await page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        if (!target?.matches("#hero .season-light-lit")) return [];
        return [[target.getAttribute("data-circuit"), (animation as CSSAnimation).animationName, Number(animation.currentTime), getComputedStyle(target).animationDuration]];
      }),
    );
    expect(clocks).toHaveLength(wired.length);
    for (const [circuit, name, , duration] of clocks) {
      expect(name).toBe(lightAnimation(Number(circuit)));
      expect(duration).toBe(`${LIGHT_CYCLE}s`);
    }
    const times = clocks.map(([, , time]) => Number(time));
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(20);
    // stopped at moments through the program, every bulb is as bright as its circuit should be:
    // the flash both ways, the chase, the fill's first circuit, all lit, and the low glow
    for (const seconds of [0.35, 1.05, 5.775, 8.65, 10.6, 12.9]) {
      const seen = await page.evaluate((ms) => {
        const els = [...document.querySelectorAll("#hero .season-light-lit")];
        for (const animation of document.getAnimations()) {
          if (!els.includes((animation.effect as KeyframeEffect | null)?.target as Element)) continue;
          animation.pause();
          animation.currentTime = ms;
        }
        return els.map((el) => [Number(el.getAttribute("data-circuit")), Number(getComputedStyle(el).opacity)]);
      }, seconds * 1000);
      for (const [circuit, opacity] of seen) expect(opacity, `circuit ${circuit} at ${seconds}s`).toBeCloseTo(levelAt(circuit, seconds), 2);
      // the glass is always there, lit or not
      await expect(page.locator("#hero .season-light > circle:first-child").first()).toHaveCSS("opacity", "1");
    }
  });

  test("sits in the bar on a phone, just left of the menu button, and not in the menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await returning(page);
    await page.goto("/about");
    const controls = navControls(page);
    await expect(controls).toBeVisible();
    const [picker, button] = await Promise.all([controls.boundingBox(), page.getByRole("button", { name: "Open menu" }).boundingBox()]);
    expect(picker!.x + picker!.width).toBeLessThan(button!.x);
    // each season 44 px tall to tap
    const target = await controls.getByRole("radio", { name: "Winter" }).boundingBox();
    expect(target!.height).toBeGreaterThanOrEqual(44);
    // One tap, with no menu to open first.
    await controls.getByRole("radio", { name: "Winter" }).click({ force: true });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    await expect(page.locator("#nav-menu [data-season-controls]")).toHaveCount(0);
    // With the menu open it is still there, in the bar; away from the home
    // page, choosing a season leaves the menu open.
    await controls.getByRole("radio", { name: "Spring" }).click({ force: true });
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator("#nav-menu")).toBeVisible();
    // Festive is not in the menu, and away from the home page there is no bulb at all.
    await expect(page.locator("#nav-menu").getByRole("switch")).toHaveCount(0);
    await expect(bulb(page)).toHaveCount(0);

    // On the home page the bulb stays in its corner, under the menu while it is open.
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    await expect(page.locator("#nav-menu").getByRole("switch")).toHaveCount(0);
    await expect(bulb(page)).toHaveAttribute("inert", "");
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(bulb(page)).not.toHaveAttribute("inert");
    await bulb(page).click();
    await expect(html(page)).toHaveAttribute("data-deco", "on");

    // There, choosing a season starts the page again, from the top.
    await startsAgain(page, () => controls.getByRole("radio", { name: "Summer" }).click({ force: true }));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
  });
});

/**
 * The "How we work" band's picture (seasons.css): one layer fixed to the
 * screen and clipped to the band, in every season and at every width. On a
 * phone the band is several screens tall; when the picture covered the whole
 * band it was blown up five to twelve times and looked low resolution.
 */
test.describe("the \"How we work\" band's picture", () => {
  test.use({ reducedMotion: "reduce" });

  const PHONE = { width: 390, height: 844 };
  /** The band's picture alone: its words, the nav and the lightbulb hidden. */
  const pictureOnly = (page: Page) =>
    page.addStyleTag({ content: ".season-band-content, header, nav, [data-festive-button] { visibility: hidden !important; }" });
  const pixels = async (page: Page, clip: { x: number; y: number; width: number; height: number }) =>
    (await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true })).data;
  /** The share of channel values that differ by more than a rounding error. */
  const differ = (a: Buffer, b: Buffer) => {
    let off = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 3) off++;
    return off / a.length;
  };
  /** Two frames, so the page has painted as it now is. */
  const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const scrollTo = async (page: Page, y: number) => {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(Math.round(y));
    await frames(page);
  };
  /** The picture loaded and decoded, so a screenshot has it. */
  const pictureReady = (page: Page) =>
    page.evaluate(async () => {
      const picture = new Image();
      picture.src = "/scenes/autumn-river-flipped.png";
      await picture.decode();
    });
  /** Where the band starts on the page, once the page has stopped moving. */
  const bandTop = async (page: Page) => {
    await page.evaluate(() => document.fonts.ready);
    const top = () => page.locator("#about").evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
    let last = -1;
    await expect
      .poll(async () => {
        const now = await top();
        const still = now === last;
        last = now;
        return still;
      }, { intervals: [250] })
      .toBe(true);
    return last;
  };

  for (const season of ["autumn", "spring"] as const) {
    for (const [device, viewport] of [["a phone", PHONE], ["a desktop", { width: 1280, height: 800 }]] as const) {
      test(`on ${device} in ${season}, it covers the screen, never the whole band`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await returning(page, { "denot-season": season });
        await page.goto("/");
        const band = page.locator("#about");
        const picture = band.locator(".season-band-bg");
        await expect(picture).toBeVisible();
        // the band draws no picture of its own: there is one, on its layer
        await expect(band).toHaveCSS("background-image", "none");
        await expect(picture).toHaveCSS("background-image", /scenes\/autumn-river-flipped\.png/);
        await expect(picture).toHaveCSS("position", "fixed");
        // autumn is the picture as drawn; the other seasons regrade it
        if (season === "autumn") await expect(picture).toHaveCSS("filter", "none");
        else await expect(picture).not.toHaveCSS("filter", "none");

        await band.scrollIntoViewIfNeeded();
        const { box, screen } = await picture.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return {
            box: { x: r.left, y: r.top, width: r.width, height: r.height },
            screen: { x: 0, y: 0, width: document.documentElement.clientWidth, height: window.innerHeight },
          };
        });
        expect(box).toEqual(screen);
        if (device === "a phone") {
          // the case that went wrong: a band far taller than the screen
          const tall = await band.evaluate((el) => el.getBoundingClientRect().height);
          expect(tall).toBeGreaterThan(1.5 * viewport.height);
        }
      });
    }
  }

  test("on a phone, it holds still as the words scroll over it", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await returning(page, { "denot-season": "spring" });
    await page.goto("/");
    await pictureOnly(page);
    await pictureReady(page);
    const clip = { x: 0, y: 120, width: PHONE.width, height: 600 };
    // retried while the page is still settling; a picture that scrolls never passes
    await expect(async () => {
      const top = await bandTop(page);
      await scrollTo(page, top + 150);
      const first = await pixels(page, clip);
      await scrollTo(page, top + 550);
      const later = await pixels(page, clip);
      expect(differ(first, later)).toBeLessThan(0.001);
    }).toPass({ timeout: 30_000 });
  });

  test("on a phone, it shows only inside the band", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await returning(page, { "denot-season": "autumn" });
    await page.goto("/");
    await pictureOnly(page);
    await pictureReady(page);
    const band = page.locator("#about");
    const picture = band.locator(".season-band-bg");
    const upper = { x: 0, y: 120, width: PHONE.width, height: 280 };
    const lower = { x: 0, y: 440, width: PHONE.width, height: 280 };
    // the band's top edge halfway down the screen, then its bottom edge
    for (const edge of ["top", "bottom"] as const) {
      const [inside, outside] = edge === "top" ? [lower, upper] : [upper, lower];
      // retried while the page is still settling; a picture past the edge never passes
      await expect(async () => {
        const top = await bandTop(page);
        const height = await band.evaluate((el) => el.getBoundingClientRect().height);
        await scrollTo(page, (edge === "top" ? top : top + height) - PHONE.height / 2);
        const shown = { inside: await pixels(page, inside), outside: await pixels(page, outside) };
        await picture.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
        await frames(page);
        const hidden = { inside: await pixels(page, inside), outside: await pixels(page, outside) };
        await picture.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
        await frames(page);
        // drawn in the band...
        expect(differ(shown.inside, hidden.inside)).toBeGreaterThan(0.2);
        // ...and nowhere past its edge (a leak would be a fifth or more)
        expect(differ(shown.outside, hidden.outside)).toBeLessThan(0.001);
      }).toPass({ timeout: 30_000 });
    }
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
    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);

    // On the home page: starts again at once, with no night.
    await startsAgain(page, async () => {
      await pick(page, "Winter");
      await expect(page.locator(".season-night")).toBeHidden();
    });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(page.locator(".season-night")).toBeHidden();
    // The canvas is there but nothing is ever drawn on it.
    const blank = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-season-particles]");
      if (!canvas) return true;
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      return data.every((value) => value === 0);
    });
    expect(blank).toBe(true);

    // Elsewhere: swaps at once, in place.
    await page.goto("/about");
    await pick(page, "Spring");
    await expect(html(page)).toHaveAttribute("data-season", "spring", { timeout: 400 });
    await expect(page.locator(".season-night")).toBeHidden();
  });
});

test.describe("the Festive lightbulb with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("autumn's jack-o'-lanterns stay lit, steady, with no candle flicker", async ({ page }) => {
    await returning(page, { "denot-season": "autumn", "denot-decorations": "on" });
    await page.goto("/");
    const face = page.locator("#hero .season-lantern").first();
    await expect(face).toBeAttached({ timeout: 15_000 });
    for (const lit of [face, page.locator("#hero .season-lantern-light").first()]) {
      await expect(lit).toHaveCSS("animation-name", "none");
      await expect(lit).toHaveCSS("opacity", "1");
    }
  });

  test("winter's Christmas lights stay lit, steady, with no blinking", async ({ page }) => {
    await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
    await page.goto("/");
    const lit = page.locator("#hero .season-light-lit");
    await expect(lit.first()).toBeAttached({ timeout: 15_000 });
    const all = await lit.evaluateAll((els) => els.map((el) => [getComputedStyle(el).animationName, getComputedStyle(el).opacity]));
    expect(all.length).toBeGreaterThan(8);
    expect(new Set(all.map(([name, opacity]) => `${name} ${opacity}`))).toEqual(new Set(["none 1"]));
  });

  test("turns Festive on with no flicker and no sparkles", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await bulb(page).click({ timeout: 15_000 });
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(bulb(page).locator("img")).toHaveCSS("animation-name", "none");
    await expect(bulb(page).locator(".festive-sparks")).toBeHidden();
  });

  test("spring's dew holds still: there with its point of light, but not glittering", async ({ page }) => {
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    for (const on of ["leaf", "grass"]) {
      const drop = page.locator(`#hero .season-dewdrop[data-on="${on}"]`).first();
      await expect(drop).toBeAttached({ timeout: 15_000 });
      await expect(drop).toHaveCSS("display", "inline");
      const glitter = drop.locator(".season-glitter");
      await expect(glitter).toHaveCSS("animation-name", "none");
      await expect(glitter).toHaveCSS("opacity", "0");
    }
  });

  test("spring's lanterns and its light hold still: lit, hanging straight, steady", async ({ page }) => {
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    await expect(page.locator("#hero .season-paper-lantern").first()).toBeAttached({ timeout: 15_000 });
    for (const piece of [".season-paper-sway", ".season-paper-bloom", ".season-crown-glow", ".season-soft-glow", ".season-uplight"]) {
      const first = page.locator(`#hero ${piece}`).first();
      await expect(first).toHaveCSS("animation-name", "none");
      await expect(first).toHaveCSS("opacity", "1");
    }
    await expect(page.locator("#hero .season-paper-sway").first()).toHaveCSS("transform", "none");
  });

  test("never pulses", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await expect(bulb(page)).toBeVisible({ timeout: 15_000 });
    await hydrated(page);
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(bulb(page)).not.toHaveAttribute("data-nudging");
  });
});

test.describe("the bookmark and the keyboard", () => {
  test.use({ reducedMotion: "reduce" });

  test("takes focus itself, rings a switch only when Tab reaches it, and Escape puts it away", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
      } catch {}
    });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
    // The bookmark is focused, not a switch: no ring is drawn round anything.
    await expect(bookmark(page)).toBeFocused();
    await expect(bookmark(page)).toHaveCSS("outline-style", "none");

    await page.keyboard.press("Tab");
    const first = bookmark(page).getByRole("switch", { name: "Update season" });
    await expect(first).toBeFocused();
    // The ring goes round the track, as round as the switch, never a box round the button.
    await expect(first).toHaveCSS("outline-style", "none");
    const track = first.locator("i");
    await expect(track).toHaveCSS("outline-style", "solid");
    await expect(track).toHaveCSS("border-radius", "999px");

    // Its switch is all there is to press: no button to put it away.
    await expect(bookmark(page).getByRole("button")).toHaveCount(0);
    await expect(bookmark(page).getByRole("switch")).toHaveCount(1);
    await expect(bookmark(page)).not.toContainText(/\bdone\b/i);

    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);
  });
});

test.describe("the bookmark hangs from the top of the page", () => {
  test.use({ reducedMotion: "reduce" });

  /** A first visitor in December who has answered the cookie banner. */
  async function firstVisit(page: Page) {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
      } catch {}
    });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
  }

  /** Where the ribbon, its stitched headband, the sheet and the nav sit. */
  const layout = (page: Page) =>
    page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, middle: rect.left + rect.width / 2 };
      };
      const picker = document.querySelector('[data-season-controls="nav"] .season-picker')!.getBoundingClientRect();
      return {
        ribbon: box(".season-bookmark .bm-ribbon"),
        headband: box(".season-bookmark .bm-headband"),
        paper: box(".season-bookmark .bm-paper"),
        nav: box("nav"),
        picker: picker.width > 0 ? { middle: picker.left + picker.width / 2 } : null,
      };
    });

  test("sewn in at the top, threaded through the picker, its clasp while it is out", async ({ page }) => {
    await firstVisit(page);
    const at = await layout(page);
    // Sewn in at the very top of the page, behind a stitched headband.
    expect(at.ribbon.top).toBe(0);
    expect(at.headband.top).toBe(0);
    // Threaded through the middle of the picker, its clasp.
    expect(Math.abs(at.ribbon.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.headband.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
    // The sheet hangs just below the nav bar; the ribbon's tail hangs below the sheet.
    expect(at.paper.top).toBeGreaterThanOrEqual(at.nav.bottom - 1);
    expect(at.ribbon.bottom).toBeGreaterThan(at.paper.bottom);
    // The picker is the clasp: a band of slip paper.
    await expect(navControls(page).locator(".season-picker")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    // Once it is put away, the picker is a picker again.
    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);
    await expect(navControls(page).locator(".season-picker")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  for (const width of [1440, 390]) {
    test(`its question stands centred, its switch centred below it, clear of the corner sprigs, at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await firstVisit(page);
      const at = await bookmark(page).evaluate((card) => {
        const box = (selector: string) => card.querySelector(selector)!.getBoundingClientRect();
        const middle = (rect: DOMRect) => rect.left + rect.width / 2;
        const paper = box(".bm-paper");
        const pieces = { question: box(".bm-row b"), line: box(".bm-row small"), switch: box('.bm-row [role="switch"]') };
        const corners = [box(".bm-corner-bl"), box(".bm-corner-br")];
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return {
          offCentre: Object.values(pieces).map((rect) => Math.abs(middle(rect) - middle(paper))),
          textAlign: getComputedStyle(card.querySelector(".bm-row")!).textAlign,
          switchBelow: pieces.switch.top - pieces.line.bottom,
          onASprig: Object.entries(pieces).filter(([, rect]) => corners.some((corner) => meets(rect, corner))).map(([name]) => name),
        };
      });
      for (const off of at.offCentre) expect(off).toBeLessThanOrEqual(1);
      expect(at.textAlign).toBe("center");
      expect(at.switchBelow).toBeGreaterThanOrEqual(8);
      expect(at.onASprig).toEqual([]);
    });
  }

  for (const width of [390, 320]) {
    test(`on a phone ${width} px wide too, it is threaded through the picker in the bar, the whole sheet on screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await firstVisit(page);
      const at = await layout(page);
      expect(at.picker).not.toBeNull(); // in the bar, not in a menu
      expect(Math.abs(at.ribbon.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
      expect(Math.abs(at.headband.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
      expect(at.ribbon.top).toBe(0);
      expect(at.paper.top).toBeGreaterThanOrEqual(at.nav.bottom - 1);
      const sheet = await bookmark(page).boundingBox();
      expect(sheet!.x).toBeGreaterThanOrEqual(0);
      expect(sheet!.x + sheet!.width).toBeLessThanOrEqual(width);
    });
  }
});

/** How many pixels of a season's drift canvas have anything drawn on them. */
const inked = (page: Page, season = "summer") =>
  page.evaluate((season) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`canvas[data-season-particles="${season}"]`)!;
    const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) count++;
    return count;
  }, season);

test.describe("summer's dandelion seeds", () => {
  test("drift for about nine seconds, then fade away for good", async ({ page }) => {
    await returning(page, { "denot-season": "summer" });
    // The drift keeps its own time by the frames it draws: the page's clock
    // runs it on, frame by frame.
    await page.clock.install();
    await page.goto("/");
    const canvas = page.locator('canvas[data-season-particles="summer"]');
    await expect(canvas).toBeAttached();
    // Drifting: seeds are drawn.
    await expect.poll(() => inked(page)).toBeGreaterThan(0);
    // A second short of the end, it is still drifting.
    await page.clock.runFor(SEED_DRIFT_MS - 1_000);
    await expect(canvas).not.toHaveAttribute("data-drift", "over");
    expect(await inked(page)).toBeGreaterThan(0);
    // Then over, with nothing left on the canvas.
    await page.clock.runFor(1_500);
    await expect(canvas).toHaveAttribute("data-drift", "over");
    expect(await inked(page)).toBe(0);
    // And it stays over.
    await page.clock.runFor(5_000);
    expect(await inked(page)).toBe(0);
  });

});

test.describe("the ground stays under all that floats over the page", () => {
  /**
   * What is drawn on top at a point, were everything there to take clicks:
   * the ground and the bat take none, so each is first made to.
   */
  const onTop = (page: Page, at: { x: number; y: number }, owners: string[]) =>
    page.evaluate(({ at, owners }) => {
      for (const el of document.querySelectorAll<HTMLElement>("footer *, .season-bat, .season-bat *")) el.style.pointerEvents = "auto";
      const top = document.elementFromPoint(at.x, at.y);
      return owners.find((owner) => top?.closest(owner)) ?? top?.tagName ?? null;
    }, { at, owners });

  const SITE_NAV = "nav[data-entrance]";
  const STRIP = "footer + section";

  /** What is drawn on top in the middle of the footer strip's top edge, which the pile lies across. */
  async function onTopOfThePile(page: Page) {
    const strip = page.locator(STRIP);
    await strip.scrollIntoViewIfNeeded();
    await expect(page.locator('footer img[src*="/seasons/autumn/pile-"]').first()).toBeInViewport();
    const at = await strip.evaluate((el) => ({ x: innerWidth / 2, y: el.getBoundingClientRect().top + 8 }));
    return onTop(page, at, [SITE_NAV, "footer", STRIP]);
  }

  test("the leaf pile is over the footer strip, and under the phone menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await returning(page);
    await page.goto("/about");
    await expect.poll(() => onTopOfThePile(page)).toBe("footer");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator(".nav-menu")).toBeVisible();
    await expect.poll(() => onTopOfThePile(page)).toBe(SITE_NAV);
  });

  test("the leaf pile is under the bookmark, the Festive bulb and the bat", async ({ page }) => {
    await returning(page, { "denot-decorations": "on" });
    await page.goto("/");
    const bat = page.locator(".season-bat");
    await expect(bat).toBeVisible();
    // every layer, as numbers: the ground between the footer strip and what floats
    const layers = await page.evaluate(() => {
      const z = (selector: string) => Number(getComputedStyle(document.querySelector(selector)!).zIndex);
      return { strip: z("footer + section"), ground: z("footer"), bat: z(".season-bat"), bulb: z("[data-festive-button]"), nav: z("nav[data-entrance]") };
    });
    expect(layers.ground).toBeGreaterThan(layers.strip);
    for (const floating of [layers.bat, layers.bulb, layers.nav]) expect(floating).toBeGreaterThan(layers.ground);
    // and as drawn: the pile scrolled up to where the bat hangs
    await expect.poll(() => bat.evaluate((el) => el.getAnimations().every((a) => a.playState === "finished"))).toBe(true);
    const hang = (await bat.boundingBox())!;
    const at = { x: hang.x + hang.width * 0.4, y: hang.y + hang.height * 0.6 };
    await page.evaluate((y) => {
      const pile = document.querySelector('footer img[src*="/seasons/autumn/pile-alt"]')!.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + pile.top + pile.height / 2 - y);
    }, at.y);
    await expect
      .poll(() => page.evaluate((at) => document.elementsFromPoint(at.x, at.y).length && [...document.querySelectorAll("footer img")].some((img) => {
        const r = img.getBoundingClientRect();
        return r.left <= at.x && at.x <= r.right && r.top <= at.y && at.y <= r.bottom;
      }), at))
      .toBe(true);
    expect(await onTop(page, at, [".season-bat", "footer"])).toBe(".season-bat");
  });
});

test.describe("leaves, snow and blossom fall in two waves, then stop", () => {
  for (const season of ["autumn", "winter", "spring"] as const) {
    test(`${season}: still falling at twenty seconds, over by forty`, async ({ page }) => {
      // The page's own clock, run on by hand: forty seconds in a moment.
      await page.clock.install();
      await returning(page, season === "autumn" ? {} : { "denot-season": season });
      await page.goto("/");
      const drift =
        season === "autumn" ? page.locator("[data-falling-leaves]") : page.locator(`canvas[data-season-particles="${season}"]`);
      await expect(drift).toBeAttached();
      if (season === "autumn") await expect(drift.locator("img")).not.toHaveCount(0);

      await page.clock.runFor(20_000);
      await expect(drift).not.toHaveAttribute("data-drift", "over");
      if (season === "autumn") await expect(drift.locator("img")).not.toHaveCount(0);
      else expect(await inked(page, season)).toBeGreaterThan(0);

      await page.clock.runFor(21_000);
      await expect(drift).toHaveAttribute("data-drift", "over");
      if (season === "autumn") await expect(drift.locator("img")).toHaveCount(0);
      else expect(await inked(page, season)).toBe(0);
    });
  }
});

test.describe("the bookmark rolls itself up when the visitor browses on", () => {
  const sheet = (page: Page) => page.locator(".season-bookmark");
  const asked = (page: Page) => page.evaluate(() => window.localStorage.getItem("denot-season-asked"));
  type Rolled = { __rolledUp: () => number };

  // How much of the sheet is rolled up, 0 to 1, read from the clip on its
  // body: the bottom of inset(), as the browser gives it mid-animation
  // ("83.5%", "-40px" or "calc(83.5% - 6.6px)").
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const rolledUp = () => {
        const body = document.querySelector<HTMLElement>(".season-bookmark .bm-body");
        const clip = body ? getComputedStyle(body).clipPath : "none";
        if (!body || !clip.startsWith("inset(")) return 0;
        const parts: string[] = [];
        let depth = 0;
        let part = "";
        for (const ch of clip.slice(6, -1)) {
          if (ch === "(") depth++;
          if (ch === ")") depth--;
          if (ch === " " && depth === 0) {
            parts.push(part);
            part = "";
          } else part += ch;
        }
        parts.push(part);
        const bottom = parts[2] ?? parts[0];
        const percent = /(-?[\d.]+)%/.exec(bottom);
        const inCalc = /([+-]) ([\d.]+)px/.exec(bottom);
        const alone = /^(-?[\d.]+)px$/.exec(bottom);
        const px = inCalc ? (inCalc[1] === "-" ? -1 : 1) * Number(inCalc[2]) : alone ? Number(alone[1]) : 0;
        return Math.max(0, (percent ? Number(percent[1]) / 100 : 0) + px / body.offsetHeight);
      };
      Object.assign(window, { __rolledUp: rolledUp });
    });
  });

  /** A first visitor in December, analytics accepted, the bookmark out. */
  async function bookmarkOut(page: Page) {
    const rec = await AnalyticsRecorder.attach(page);
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await acceptAll(page);
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    return rec;
  }

  /** Once rolled up it is gone, for good, and says how. */
  async function rolledUp(page: Page, rec: AnalyticsRecorder, how: string) {
    await expect(sheet(page)).toHaveCount(0);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how });
  }

  /** Still out, not rolling up, and not put away. */
  async function stillOut(page: Page) {
    await expect(bookmark(page)).toBeVisible();
    await expect(sheet(page)).not.toHaveAttribute("data-leaving", /.*/);
    expect(await asked(page)).toBeNull();
  }

  /** The pause, on the page's clock, that makes what comes next an action of its own. */
  const pause = (page: Page) => page.clock.runFor(ACTION_GAP_MS + 200);

  /** One turn of the wheel, left to come to rest (the page glides it for 1.4 s), so the next is an action of its own. */
  async function wheel(page: Page) {
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 400);
    await scrollRest(page);
    await pause(page);
  }

  /** A scroll in one jump, then a pause long enough to make the next thing its own action. */
  async function jump(page: Page, by: number) {
    await jumpBy(page, by);
    await pause(page);
  }

  test("it stays out STAY_MS however the visitor scrolls, and as long as they like while they keep still", async ({ page }) => {
    const rec = await bookmarkOut(page);
    // Five scrolls, up and down, well inside STAY_MS: it stays.
    for (const by of [500, 500, -300, 600, -400]) await jump(page, by);
    await stillOut(page);
    // Keeping still, long past STAY_MS: it stays.
    await page.clock.fastForward(60_000);
    await frames(page);
    await stillOut(page);
    expect(rec.posthogEvent("season_prompt_closed")).toBeUndefined();
    // The next scroll, the visitor long since browsing on, rolls it up.
    await jump(page, 400);
    await rolledUp(page, rec, "scrolled");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 6, out_ms: expect.any(Number) });
    expect(Number(rec.posthogEvent("season_prompt_closed")!.properties!.out_ms)).toBeGreaterThan(60_000);
  });

  test("on a phone, a swipe is a scroll and not a click away: it stays STAY_MS, then rolls up on the third", async ({ browser }) => {
    const context = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await context.newPage();
    const rec = await bookmarkOut(page);
    const swipe = async () => {
      // A swipe starts with a press on the page (a pointerdown), then scrolls.
      await page.locator("main").dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true });
      await jump(page, 350);
    };
    await swipe();
    await swipe();
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    await frames(page);
    await stillOut(page);
    await swipe();
    await rolledUp(page, rec, "scrolled");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 3 });
    await context.close();
  });

  test("going on scrolling rolls it up from the bottom, into the top of the page, on the third scroll once STAY_MS is up", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await animationsDone(sheet(page)); // fully unrolled, and settled
    // Two scrolls: a glance at what it covers. It stays.
    await wheel(page);
    await wheel(page);
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    // Halfway (400 ms in, timed in the page): the sheet is clipped from the
    // bottom up, the paper roll on its way to the top.
    const halfwayThrough = page.evaluate(
      () =>
        new Promise<{ rolled: number; roll: number }>((resolve) => {
          const wait = () => {
            if (!document.querySelector(".season-bookmark[data-leaving]")) return requestAnimationFrame(wait);
            window.setTimeout(
              () =>
                resolve({
                  rolled: (window as unknown as Rolled).__rolledUp(),
                  roll: Number(getComputedStyle(document.querySelector(".season-bookmark .bm-roll")!).opacity),
                }),
              400,
            );
          };
          wait();
        }),
    );
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 400);
    const halfway = await halfwayThrough;
    expect(halfway.rolled).toBeGreaterThan(0.1);
    expect(halfway.rolled).toBeLessThan(0.95);
    expect(halfway.roll).toBeGreaterThan(0);
    await rolledUp(page, rec, "scrolled");
    // Put away for good: it does not come back on the next visit.
    await page.reload();
    await noBookmark(page);
  });

  test("put away while it is still unrolling (Escape), it turns round, with no flash of the whole sheet", async ({ page }) => {
    // Escape a moment after the sheet starts to unroll, and watch every frame
    // until it has gone. (Scrolling then leaves it out: STAY_MS.)
    type Frame = { rate: number; rolled: number };
    await page.addInitScript(() => {
      const watch = new MutationObserver(() => {
        const card = document.querySelector(".season-bookmark");
        if (!card) return;
        watch.disconnect();
        const frames: { rate: number; rolled: number }[] = [];
        const sample = () => {
          if (!card.isConnected) return Object.assign(window, { __frames: frames });
          const run = card.querySelector(".bm-body")!.getAnimations()[0];
          frames.push({ rate: run?.playbackRate ?? 0, rolled: (window as unknown as { __rolledUp: () => number }).__rolledUp() });
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(() => {
          window.setTimeout(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), 120);
          sample();
        });
      });
      watch.observe(document, { childList: true, subtree: true });
    });
    const rec = await AnalyticsRecorder.attach(page);
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await acceptAll(page);
    const frames = await expect
      .poll(() => page.evaluate(() => (window as unknown as { __frames?: Frame[] }).__frames ?? null), { timeout: 25_000 })
      .not.toBeNull()
      .then(() => page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames));
    // It turned round mid-unroll, never having got far...
    expect(frames.some((frame) => frame.rate < 0)).toBe(true);
    expect(Math.min(...frames.map((frame) => frame.rolled))).toBeGreaterThan(0.3);
    // ...and once rolled back up it stayed rolled up until it went: no flash
    // of the whole sheet on the way out.
    expect(frames.at(-1)!.rolled).toBeGreaterThan(0.95);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "escape" });
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("Tab going on through the page puts it away on the third Tab out once STAY_MS is up, and leaves the focus where Tab took it", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      // Its switch (on the bookmark: not an action), then out, and on.
      await page.keyboard.press("Tab");
      await expect(bookmark(page).getByRole("switch", { name: "Update season" })).toBeFocused();
      await page.keyboard.press("Tab");
      await page.clock.fastForward(ACTION_GAP_MS + 100);
      await page.keyboard.press("Tab");
      await page.clock.fastForward(STAY_MS);
      await stillOut(page);
      await page.keyboard.press("Tab");
      await expect(sheet(page)).toHaveCount(0);
      expect(await asked(page)).toBe("1");
      const focus = await page.evaluate(() => {
        const el = document.activeElement!;
        return { body: el === document.body, picker: !!el.closest("[data-season-controls]") };
      });
      expect(focus).toEqual({ body: false, picker: false });
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "tabbed_away" });
    });

    test("scrolling by keyboard puts it away without handing the keyboard to the picker", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      await page.clock.fastForward(STAY_MS);
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press("PageDown");
        await scrollRest(page); // come to rest: the next is an action of its own
        await pause(page);
      }
      await stillOut(page);
      await page.keyboard.press("PageDown");
      await expect(sheet(page)).toHaveCount(0);
      expect(await asked(page)).toBe("1");
      // The next arrow key scrolls on; it does not change the season.
      await expect(navControls(page).getByRole("radio", { name: "Autumn" })).not.toBeFocused();
      await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      await runPast(page, 2_000); // long enough for a change of season to have begun
      await expect(html(page)).toHaveAttribute("data-season", "autumn");
      expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "scrolled" });
    });

    test("changing season from it starts the page again at once, without it", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await startsAgain(page, () => bookmark(page).getByRole("switch", { name: "Update season" }).click());
      await expect(html(page)).toHaveAttribute("data-season", "winter");
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
      await noBookmark(page);
    });

    test("Escape gives the keyboard back to the picker", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(sheet(page)).toHaveCount(0);
      await expect(navControls(page).getByRole("radio", { name: "Autumn" })).toBeFocused();
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "escape" });
    });
  });

  test("going to another page leaves it behind, put away for good", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read
    // A link followed without a click or Tab landing anywhere (as Back, or a
    // link reached by keyboard, would): "All work", a page of the same visit.
    await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
    await page.locator('a.pg-more-link[href="/work"]').dispatchEvent("click");
    await expect(page).toHaveURL(/\/work$/);
    expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
    await expect(sheet(page)).toHaveCount(0);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "left_page", drops_again: false });
    // Back home, in the same visit, it does not come back.
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await noBookmark(page);
  });

  test("a reload leaves it behind, put away for good: it does not drop again", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read
    await page.reload();
    expect(await asked(page)).toBe("1");
    // Said as the page went, which Chromium sends past page.route: the
    // stand-in PostHog hears it (live, the real one does, out of sight).
    // The browser's own reload (its button, its keys, a trackpad's pull)
    // fires no navigate event: left_by says it was the browser.
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({ how: "left_page", left_by: "browser", pulled_down: false, out_ms: expect.any(Number), drops_again: false });
    }
    await noBookmark(page);
  });

  test("a reload the moment it drops, before it can be read: it drops again on the page that loads, and there it stays", async ({ page }) => {
    // As seen live: a first visit, "Accept All", the bookmark out, and the
    // page reloaded moments later by something outside it.
    const rec = await bookmarkOut(page);
    await page.reload();
    expect(await asked(page)).toBe("glimpsed");
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({ how: "left_page", left_by: "browser", drops_again: true });
    }
    // Analytics already accepted: the leaf flies in once the opening has played.
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    // and there it stays, however long the visitor keeps still
    await runPast(page, STAY_MS * 2);
    await expect(sheet(page)).toBeVisible();

    // Taken away unread again, it is put away for good: nothing can keep bringing it back.
    await page.reload();
    expect(await asked(page)).toBe("1");
    await noBookmark(page);
  });

  test("the site's storage emptied by the browser with it out, then a reload: nothing is written back, and it is a first visit again", async ({ page }) => {
    // As the owner tests a first visit: the browser's own "Delete browsing
    // data" with the home page open, then a reload. The page that was open
    // must not put its answer back into the storage just emptied.
    await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read: a reload alone would put it away for good
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Storage.clearDataForOrigin", { origin: new URL(page.url()).origin, storageTypes: "local_storage" });
    await expect.poll(() => page.evaluate(() => window.localStorage.length)).toBe(0);
    await page.reload();
    expect(await asked(page)).toBeNull();
    // A first visit again: the cookie banner, and once it is answered, the bookmark.
    await acceptAll(page);
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
  });

  test("a reload the page's own code asks for is told apart from the browser's, with where it asked", async ({ page }) => {
    const rec = await bookmarkOut(page);
    const loaded = page.waitForEvent("load", { timeout: 20_000 });
    // Asked from a function of the page's, after this evaluate has returned.
    await page.evaluate(() => {
      function reloadsThePage() {
        location.reload();
      }
      setTimeout(reloadsThePage, 0);
    });
    await loaded;
    expect(await asked(page)).toBe("glimpsed"); // moments after it came: it drops again
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({
          how: "left_page",
          left_by: "script",
          left_as: "reload",
          left_from: expect.stringContaining("reloadsThePage"),
          drops_again: true,
        });
    }
  });

  test("changing season from it answers it: it rolls up as night falls, and the page starts again without it", async ({ page }) => {
    await watchBookmark(page);
    const rec = await bookmarkOut(page);
    const toggle = bookmark(page).getByRole("switch", { name: "Update season" });
    await startsAgain(page, async () => {
      await toggle.click();
      // Rolling up under the dusk, its switch showing the choice.
      await expect(sheet(page)).toHaveAttribute("data-leaving", "true", { timeout: 400 });
      await expect(toggle).toHaveAttribute("aria-checked", "true", { timeout: 400 });
    });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
    // It dropped once: shown once, put away once, and nothing drops on the page that started again.
    await noBookmark(page);
    expect(await bookmarkAnimated(page)).toEqual([]);
    // Answered as soon as it is out, "shown" can still be in PostHog's queue
    // as the page goes, and leave with it: the stand-in PostHog hears that
    // (live, the real one does, out of sight).
    const sent = [...rec.posthog, ...(LIVE ? [] : await rec.sentAsPagesWent())];
    const times = (name: string) => sent.filter((e) => e.event === name).length;
    if (LIVE) expect(times("season_prompt_shown")).toBeLessThanOrEqual(1);
    else expect(times("season_prompt_shown")).toBe(1);
    expect(times("season_prompt_closed")).toBe(1);
  });

  test("so does changing season with the picker, its clasp", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await startsAgain(page, () => pick(page, "Spring"));
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
    await noBookmark(page);
  });

  test("clicking elsewhere rolls it up on the third click once STAY_MS is up; its clasp, the picker, is not elsewhere", async ({ page }) => {
    const rec = await bookmarkOut(page);
    const click = async () => {
      await page.mouse.click(120, 500);
      await pause(page);
    };
    await click();
    await click();
    await click();
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    // The picker, its clasp: not elsewhere, however often.
    for (let i = 0; i < 3; i++) {
      await pick(page, "Autumn"); // already the season: nothing changes
      await pause(page);
    }
    await stillOut(page);
    await page.mouse.click(120, 500);
    await expect(sheet(page)).toHaveAttribute("data-leaving", "true");
    await rolledUp(page, rec, "clicked_away");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 4 });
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
    await startsAgain(page, () => pick(page, "Winter"));
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(banner(page)).toBeVisible();
    // Unanswered, analytics never loads, so nothing waits to be sent: the
    // page's own code, hydrated and run, has asked for nothing. (No fake
    // clock here: the reload's own timing, which page_reloaded reads, must be real.)
    await hydrated(page);
    expect(rec.requests.map(String)).toEqual([]);

    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    // On the home page the page starts again straight after: PostHog's copy
    // leaves at once, by beacon. (GA4 sends its queue by beacon as the page
    // hides, which the browser under test does not report.)
    await startsAgain(page, () => pick(page, "Summer"));
    await expect.poll(() => rec.posthogEvent("season_changed")).toBeTruthy();
    expect(rec.posthogEvent("season_changed")!.properties).toMatchObject({ season: "summer", from: "winter", source: "picker" });
    // The page that started again says how it came about: the site's own
    // reload, asked for by startAgain (page_reloaded, reloads.ts).
    await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
    expect(rec.posthogEvent("page_reloaded")!.properties).toMatchObject({
      left_by: "script",
      left_as: "reload",
      left_from: expect.stringContaining("startAgain"),
    });
    // Elsewhere the page stays, and GA4's copy is sent as usual.
    await page.goto("/about");
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    await pick(page, "Winter");
    await expect.poll(() => rec.gaEvent("season_changed")).toBeTruthy();
    expect(rec.gaEvent("season_changed")!.params.get("ep.season")).toBe("winter");

    // The bulb is on the home page.
    await page.goto("/");
    await bulb(page).click({ timeout: 15_000 });
    await expect.poll(() => rec.posthogEvent("decorations_toggled")).toBeTruthy();
    expect(rec.posthogEvent("decorations_toggled")!.properties).toMatchObject({ on: true, season: "winter" });
    expect(rec.failures).toEqual([]);
  });
});
