import { expect, test, type Page } from "@playwright/test";

import { AnalyticsRecorder, banner, essentialOnly } from "./support/analytics";

/**
 * The home page's first scroll (src/components/TitleFlight.tsx): the hero
 * title travels up into the nav and becomes the logo.
 */

// nothing reaches PostHog or GA from these checks
test.beforeEach(async ({ page }) => {
  await AnalyticsRecorder.attach(page);
});

const state = (page: Page) => page.evaluate(() => document.documentElement.dataset.title ?? null);
const logo = (page: Page) => page.locator("[data-nav-logo]");
const heading = (page: Page) => page.locator("[data-hero-title]");
const copy = (page: Page) => page.locator(".title-flight");
const scrollTo = (page: Page, share: number) =>
  page.evaluate((s) => window.scrollTo({ top: window.innerHeight * s, behavior: "instant" }), share);

async function home(page: Page) {
  await page.goto("/");
  if (await banner(page).isVisible().catch(() => false)) await essentialOnly(page);
  await expect.poll(() => state(page)).toBe("resting");
  // the intro has to have shown the whole title before it can fly
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = document.querySelector<HTMLElement>("[data-hero-title]")!;
          const letters = h.querySelectorAll<HTMLElement>(".split-char");
          const last = letters.length ? letters[letters.length - 1] : h;
          return Number(getComputedStyle(last).opacity) > 0.9 && Number(getComputedStyle(h).opacity) > 0.9;
        }),
      { timeout: 12_000 },
    )
    .toBe(true);
}

for (const size of [
  { name: "a desktop", width: 1440, height: 900 },
  { name: "a phone", width: 390, height: 844 },
]) {
  test.describe(`on ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("the title is the logo until the page is scrolled, then takes its place in the nav", async ({ page }) => {
      await home(page);
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).toBeVisible();
      await expect(copy(page)).toBeHidden();

      // on the way
      await scrollTo(page, 0.275);
      await expect.poll(() => state(page)).toBe("flying");
      await expect(copy(page)).toBeVisible();
      await expect(copy(page)).toHaveText("Denot");
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).toHaveCSS("opacity", "0");
      const mid = (await copy(page).boundingBox())!;

      // landed
      await scrollTo(page, 1);
      await expect.poll(() => state(page)).toBe("landed");
      await expect(logo(page)).toBeVisible();
      await expect(copy(page)).toBeHidden();
      const placed = (await logo(page).boundingBox())!;
      const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
      expect(mid.height).toBeGreaterThan(placed.height);
      // never above the nav's own line, and never off the screen
      expect(middle(mid)).toBeGreaterThanOrEqual(middle(placed) - 3);

      // the last moment of the flight lies on the logo
      await scrollTo(page, 0.5499);
      await expect.poll(() => state(page)).toBe("flying");
      const last = (await copy(page).boundingBox())!;
      expect(Math.abs(last.x - placed.x)).toBeLessThan(2);
      expect(Math.abs(middle(last) - middle(placed))).toBeLessThan(2);
      expect(Math.abs(last.width - placed.width)).toBeLessThan(4);

      // and back again
      await scrollTo(page, 0);
      await expect.poll(() => state(page)).toBe("resting");
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).not.toHaveCSS("opacity", "0");
    });
  });
}

test("the logo in the nav is out of reach of the keyboard until it has landed", async ({ page }) => {
  await home(page);
  expect(await logo(page).evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  await scrollTo(page, 1);
  await expect.poll(() => state(page)).toBe("landed");
  expect(await logo(page).evaluate((el) => (el as HTMLElement).inert)).toBe(false);
});

test("with reduced motion nothing flies: the logo is in the nav from the start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  if (await banner(page).isVisible().catch(() => false)) await essentialOnly(page);
  await expect(logo(page)).toBeVisible();
  expect(await state(page)).toBeNull();
  await expect(copy(page)).toHaveCount(0);
});

/** Every transform written on the nav's logo, from the first frame of the page. */
async function watchLogo(page: Page) {
  await page.addInitScript(() => {
    const moves: string[] = [];
    (window as unknown as { logoMoves: string[] }).logoMoves = moves;
    new MutationObserver((records) => {
      for (const r of records) {
        const el = r.target as HTMLElement;
        if (el.matches?.("[data-nav-logo]") && el.style.transform) moves.push(el.style.transform);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
  });
  return () => page.evaluate(() => (window as unknown as { logoMoves: string[] }).logoMoves);
}

test("the logo stands still where the title lands: on the home page the flight is its entrance", async ({ page }) => {
  const moves = await watchLogo(page);
  await home(page);
  // sent up the moment it can fly, while the rest of the nav is still coming in
  await scrollTo(page, 0.5499);
  await expect.poll(() => state(page)).toBe("flying");
  const last = (await copy(page).boundingBox())!;
  // The nav comes in 2 s after it mounts, over 0.7 s; the flight mounts with
  // it, so by now any entrance of the logo's own would have been written.
  await page.waitForTimeout(3_000);
  expect(await moves()).toEqual([]);
  // and the title's last frame lies where the logo stays
  const placed = (await logo(page).boundingBox())!;
  const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
  expect(Math.abs(middle(last) - middle(placed))).toBeLessThan(2);
  expect(Math.abs(last.x - placed.x)).toBeLessThan(2);
});

test("other pages have their logo at once, coming down into place", async ({ page }) => {
  const moves = await watchLogo(page);
  await page.goto("/about");
  await expect(logo(page)).toBeVisible();
  expect(await state(page)).toBeNull();
  await expect.poll(async () => (await moves()).some((m) => m.includes("-"))).toBe(true);
});
