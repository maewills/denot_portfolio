import { expect, type Page } from "@playwright/test";

/**
 * A visitor who has answered the cookie banner (essential only) and the
 * season bookmark already, with anything in `stored` in their localStorage
 * too (a season in it chosen this month, unless `denot-season-month` says
 * otherwise). Call before the first `goto`.
 */
export async function returning(page: Page, stored: Record<string, string> = {}) {
  await page.addInitScript((entries) => {
    try {
      // Only on the first load of the test: a reload must keep what the page stored.
      if (window.sessionStorage.getItem("e2e-seeded")) return;
      window.sessionStorage.setItem("e2e-seeded", "1");
      window.localStorage.setItem("analytics-consent", "false");
      window.localStorage.setItem("cookie-consent", "essential");
      window.localStorage.setItem("denot-season-asked", "1");
      for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, value);
      // A season seeded with no month was chosen this month, by the page's own
      // clock: it holds, whatever the date the suite runs on. A choice made in
      // an earlier season moves on with the calendar (docs/seasons.md); a test
      // of that names the month itself.
      if ("denot-season" in entries && !("denot-season-month" in entries)) {
        const now = new Date();
        window.localStorage.setItem("denot-season-month", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
      }
    } catch {}
  }, stored);
}

/**
 * Waits for the home page's opening stars to have gone (TwinklingStars.tsx).
 * Their layer lies over the whole window, with a faint wash, from the first
 * drawing of the page until a second or so after script has run. With reduced
 * motion it holds still and then goes at once, so two pictures of the page
 * taken either side of that differ by a few shades everywhere, and the page
 * looks at rest while it is there. Call it before comparing pictures of the
 * home page; on a page without the stars it returns at once.
 */
export async function starsGone(page: Page) {
  await expect(page.locator("[data-opening-stars]")).toHaveCount(0);
}
