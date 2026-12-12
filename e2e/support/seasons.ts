/**
 * What the seasons' end-to-end specs share (e2e/seasons-*.spec.ts): the
 * bookmark, the picker and the Festive bulb as a test finds them, and the
 * waits a change of season needs. Seasons: docs/seasons.md.
 */
import { expect, type Page } from "@playwright/test";

import { AFTER_BANNER_MS, PING_BEFORE_MS, PROMPT_AFTER_MS } from "../../src/lib/season/bookmark-stay";
import { TURN_HOLD_MS } from "../../src/lib/season/picker";
import { SEASONS } from "../../src/lib/season/season";
import { FLIGHT_MS } from "../../src/components/season/bookmark-motion";
import { runClock, runPast } from "./settle";

export const html = (page: Page) => page.locator("html");
export const bookmark = (page: Page) => page.getByRole("dialog", { name: /Autumn\s*is where/i });
export const navControls = (page: Page) => page.locator('[data-season-controls="nav"]');
/** On a phone, the picker's one glyph, each tap turning it on to the next season (SeasonControls.tsx). */
export const turnButton = (page: Page) => navControls(page).locator(".season-turn");
/** The season a phone's one glyph shows, lower case. */
export const glyphShown = (page: Page) =>
  turnButton(page).evaluate((button, seasons) => {
    const glyphs = [...button.querySelectorAll(".season-turn-glyphs > span")];
    return seasons[glyphs.findIndex((glyph) => glyph.hasAttribute("data-on"))];
  }, [...SEASONS]);

/**
 * Picks `season` with the picker, as a visitor would: on a desktop, its
 * radio; on a phone, the one glyph, tapped on until it shows `season`,
 * which is chosen TURN_HOLD_MS after the last tap. That wait is on the
 * page's own clock: a spec that has installed Playwright's (`clock`) runs it
 * on; otherwise it passes as it would for the visitor.
 *
 * The first tap waits for the glyph to be there to tap, as any click does;
 * the rest follow at once, at the same spot (`force`), as a visitor's quick
 * taps would: waiting for the glyph to settle from each press (a fifth of a
 * second) could let TURN_HOLD_MS pass, and choose a season on the way.
 */
export async function pick(page: Page, season: string, { clock = false } = {}) {
  const radio = navControls(page).getByRole("radio", { name: season });
  if (await radio.isVisible()) return radio.click({ force: true });
  const want = season.toLowerCase();
  for (let taps = 0; taps < SEASONS.length && (await glyphShown(page)) !== want; taps++) await turnButton(page).click({ force: taps > 0 });
  expect(await glyphShown(page)).toBe(want);
  if (clock) await runClock(page, TURN_HOLD_MS);
}
/** Festive: the lightbulb in the bottom right-hand corner. */
export const bulb = (page: Page) => page.locator("[data-festive-button]");

/**
 * Runs `change` and waits for the page to start again: on the home page a
 * change of season reloads it, at the very top, so its opening plays again.
 */
export async function startsAgain(page: Page, change: () => Promise<unknown>) {
  await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
  const loaded = page.waitForEvent("load", { timeout: 20_000 });
  await change();
  await loaded;
  const after = await page.evaluate(() => ({ sameVisit: "__sameVisit" in window, path: location.pathname, top: window.scrollY }));
  expect(after).toEqual({ sameVisit: false, path: "/", top: 0 });
}

/** Scrolls down and waits for the smooth scrolling to come to rest; returns where. */
export async function scrollDown(page: Page, by: number) {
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
export async function watchBookmark(page: Page) {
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
export async function noBookmark(page: Page) {
  await runPast(page, PROMPT_AFTER_MS + AFTER_BANNER_MS + FLIGHT_MS + PING_BEFORE_MS + 1_000);
  await expect(bookmark(page)).toHaveCount(0);
  const flying = await page.locator(".season-guide").evaluateAll((leaves) => leaves.reduce((n, leaf) => n + leaf.getAnimations().length, 0));
  expect(flying).toBe(0);
}
export const bookmarkAnimated = (page: Page) => page.evaluate(() => (window as unknown as { __bookmarkAnimated: string[] }).__bookmarkAnimated);

/** How many pixels of a season's drift canvas have anything drawn on them. */
export const inked = (page: Page, season = "summer") =>
  page.evaluate((season) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`canvas[data-season-particles="${season}"]`)!;
    const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) count++;
    return count;
  }, season);
