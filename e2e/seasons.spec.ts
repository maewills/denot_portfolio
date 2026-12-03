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
    await expect(bookmark(page)).toContainText("Eyes in the trees");

    // Winter starts the page again; the bookmark, not yet answered, unrolls
    // again after the opening, with winter on.
    await startsAgain(page, () => bookmark(page).getByRole("switch", { name: "Update season" }).click());
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await expect(bookmark(page).getByRole("switch", { name: "Update season" })).toHaveAttribute("aria-checked", "true");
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
    await expect(page.locator("main.fn-page")).toBeVisible();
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

  test("Festive is off by default, shows the season's pieces, and survives a reload and a change of season", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = navControls(page).getByRole("switch", { name: "Festive" });
    await expect(festive).toHaveAttribute("aria-checked", "false", { timeout: 15_000 });
    await expect(page.locator(".season-scene")).toHaveCount(0);

    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    // In every landscape on the page: the hero and the "How we work" band.
    await expect(page.locator('#hero .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(10);
    await expect(page.locator('#about .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(9);

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator("#hero .season-eyes").first()).toBeAttached({ timeout: 15_000 });

    await startsAgain(page, () => pick(page, "Summer"));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator('#hero .season-scene[data-scene="summer"] .season-firefly')).toHaveCount(46, { timeout: 15_000 });
    await expect(page.locator(".season-eyes")).toHaveCount(0);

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
    await page.goto("/about");
    await expect(navControls(page)).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    const menu = page.locator('[data-season-controls="menu"]');
    await expect(menu).toBeVisible();
    const size = await menu.locator(".season-picker span").first().boundingBox();
    expect(size!.width).toBeGreaterThanOrEqual(44);
    await menu.getByRole("radio", { name: "Winter" }).click({ force: true });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    // Away from the home page, choosing a season leaves the menu open.
    await expect(menu).toBeVisible();

    // On the home page it starts the page again, from the top.
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    await startsAgain(page, () => menu.getByRole("radio", { name: "Summer" }).click({ force: true }));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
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

    // Done is the site's bookplate button.
    await expect(bookmark(page).getByRole("button", { name: "Done" })).toHaveClass(/\bbtn-primary\b/);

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

  test("sewn in at the top, threaded through the picker, and the nav's Festive switch steps aside", async ({ page }) => {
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

    // The bookmark asks "Get festive?" itself, so the nav's own switch steps
    // aside, keeping its room so the clasp does not move...
    const festive = navControls(page).locator(".season-festive");
    await expect(festive).toBeHidden();
    await expect(festive).toHaveCSS("visibility", "hidden");
    await expect(bookmark(page).getByRole("switch", { name: "Get festive" })).toBeVisible();
    const pickerBefore = at.picker!.middle;

    // ...and comes back once the bookmark is put away, with the clasp gone.
    await bookmark(page).getByRole("button", { name: "Done" }).click();
    await expect(bookmark(page)).toHaveCount(0);
    await expect(navControls(page).getByRole("switch", { name: "Festive" })).toBeVisible();
    await expect(navControls(page).locator(".season-picker")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const pickerAfter = await navControls(page).locator(".season-picker").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
    expect(pickerAfter).toBe(pickerBefore);
  });

  test("on a phone, it hangs from the top under the menu button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await firstVisit(page);
    const at = await layout(page);
    expect(at.picker).toBeNull(); // the picker is in the closed menu
    expect(at.ribbon.top).toBe(0);
    expect(at.paper.top).toBeGreaterThanOrEqual(at.nav.bottom - 1);
    // The whole sheet is on screen.
    const sheet = await bookmark(page).boundingBox();
    expect(sheet!.x).toBeGreaterThanOrEqual(0);
    expect(sheet!.x + sheet!.width).toBeLessThanOrEqual(390);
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
    await page.waitForTimeout(2_000);
    expect(rec.requests.map(String)).toEqual([]);

    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    // On the home page the page starts again straight after: PostHog's copy
    // leaves at once, by beacon. (GA4 sends its queue by beacon as the page
    // hides, which the browser under test does not report.)
    await startsAgain(page, () => pick(page, "Summer"));
    await expect.poll(() => rec.posthogEvent("season_changed")).toBeTruthy();
    expect(rec.posthogEvent("season_changed")!.properties).toMatchObject({ season: "summer", from: "winter", source: "picker" });
    // Elsewhere the page stays, and GA4's copy is sent as usual.
    await page.goto("/about");
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    await pick(page, "Winter");
    await expect.poll(() => rec.gaEvent("season_changed")).toBeTruthy();
    expect(rec.gaEvent("season_changed")!.params.get("ep.season")).toBe("winter");

    await navControls(page).getByRole("switch", { name: "Festive" }).click();
    await expect.poll(() => rec.posthogEvent("decorations_toggled")).toBeTruthy();
    expect(rec.posthogEvent("decorations_toggled")!.properties).toMatchObject({ on: true, season: "winter" });
    expect(rec.failures).toEqual([]);
  });
});
