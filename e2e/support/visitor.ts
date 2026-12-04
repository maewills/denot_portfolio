import type { Page } from "@playwright/test";

/**
 * A visitor who has answered the cookie banner (essential only) and the
 * season bookmark already, with anything in `stored` in their localStorage
 * too. Call before the first `goto`.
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
    } catch {}
  }, stored);
}
