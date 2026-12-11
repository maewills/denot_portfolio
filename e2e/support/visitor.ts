import { expect, type Page } from "@playwright/test";

/**
 * A visitor who has answered the cookie banner (essential only) and the
 * season bookmark already, and seen the picker's invite as often as it plays,
 * with anything in `stored` in their localStorage
 * too. With `season`, they are looking at that season as a visitor who picked
 * it with the picker would be: the seasons turned on (`denot-season`
 * "follow") and `season` previewed in this tab, on screen, so it holds
 * whatever the date the suite runs on (docs/seasons.md). Call before the
 * first `goto`.
 */
export async function returning(page: Page, stored: Record<string, string> = {}, { season }: { season?: string } = {}) {
  await page.addInitScript(
    ({ entries, season }) => {
      try {
        // Only on the first load of the test: a reload must keep what the page stored.
        if (window.sessionStorage.getItem("e2e-seeded")) return;
        window.sessionStorage.setItem("e2e-seeded", "1");
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
        window.localStorage.setItem("denot-season-asked", "1");
        // and has seen the picker's invite as often as it plays (src/lib/season/picker.ts)
        window.localStorage.setItem("denot-season-invited", "3");
        for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, value);
        if (season) {
          window.localStorage.setItem("denot-season", "follow");
          window.sessionStorage.setItem("denot-season-preview", season);
        }
      } catch {}
    },
    { entries: stored, season },
  );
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
