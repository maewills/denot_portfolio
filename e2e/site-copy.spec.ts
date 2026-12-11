import { expect, test } from "@playwright/test";

import { DEFAULT_COPY, type SlotKey } from "../src/lib/copy/site-copy";
import { AnalyticsRecorder } from "./support/analytics";

/**
 * Every word on the site is a Site Copy row in Notion. The stand-in holds a
 * ticked row for every slot with the code's words, plus the edits below
 * (COPY_EDITS in e2e/support/fake-notion-data.mts: Playwright can't load
 * that file, so its values are repeated here) and two share pictures.
 */
const EDITED_PULLQUOTE = "Every word on this page is a row in Notion.";
const UNPUBLISHED_TERMS_TITLE = "Words nobody published";

/** The code's words for a slot; a slot the code has no words for is a mistake in the test. */
const words = (key: SlotKey): string => {
  const written = DEFAULT_COPY[key];
  if (written === undefined) throw new Error(`the code has no words for "${key}"`);
  return written;
};

// nothing reaches PostHog or GA from these checks
test.beforeEach(async ({ page }) => {
  await AnalyticsRecorder.attach(page);
});

test("the home page says what Notion says, and the code's words where Notion agrees", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  // the edited row's words, and not the code's
  await expect(body).toContainText(EDITED_PULLQUOTE);
  await expect(body).not.toContainText(words("about.pullquote"));
  // a row for a slot the site doesn't have changes nothing
  await expect(body).not.toContainText("Not a slot the site has");
  // every other slot, ticked with the code's words, reads as it always has
  // (About's title is edited in the stand-in: e2e/notion-pages.spec.ts)
  for (const key of ["hero.title", "intro.title", "work.title", "about.more", "xd.title", "footer.copyright", "nav.links.work"] as const) {
    await expect(body, key).toContainText(words(key));
  }
  await expect(page.locator('[data-track-location="hero"]').getByRole("link", { name: words("hero.cta.hello") })).toBeVisible();
  await expect(page).toHaveTitle(words("meta.site.title"));
});

test("a share picture set in Notion is every page's share image, and the media route serves it", { tag: "@smoke" }, async ({ page, request }) => {
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/^https:\/\/denot\.app\/media\/[^/]+\/share-site\.jpg$/);
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", words("meta.site.image"));
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image as string);
  const served = await request.get(new URL(image as string).pathname);
  expect(served.status()).toBe(200);
  expect(served.headers()["content-type"]).toBe("image/jpeg");

  await page.goto("/privacy");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", image as string);
});

test("a page with its own share picture shares that one", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/terms");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/share-terms\.jpg$/);
  // X too: without its own card, X would keep the layout's, with the site's picture
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /\/share-terms\.jpg$/);
  await expect(page).toHaveTitle(words("meta.terms.title"));
});

test("a ticked row left blank hides a list item, never a heading", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/privacy");
  const intro = page.getByText(words("privacy.use.intro"), { exact: true });
  const items = intro.locator("xpath=following-sibling::ul[1]/li");
  await expect(items).toHaveText([words("privacy.use.1"), words("privacy.use.2"), words("privacy.use.3")]);
  await expect(page.getByRole("heading", { name: words("privacy.use.title") })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://denot.app/privacy");
});

test("an unticked row is never read", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(words("terms.title"));
  await expect(page.locator("body")).not.toContainText(UNPUBLISHED_TERMS_TITLE);
  await expect(page.locator("body")).toContainText(words("terms.updated"));
});

test("the book and a case study say what Notion says", { tag: "@smoke" }, async ({ page }) => {
  // the book on the home page, from its slots and each project's
  await page.goto("/");
  const book = page.getByRole("region", { name: words("book.label") });
  await expect(book).toContainText(words("book.project.starboard.hook"));
  // the proof, a figure and its line, is told in the book
  await expect(book).toContainText(words("book.project.starboard.proof.caption"));
  // the way into the case study, named by its own words and described by the work's name
  const study = book.getByRole("link", { name: words("book.read"), exact: true });
  await expect(study).toHaveAccessibleDescription("Starboard Manifest");

  // a case study, with the two rows an editor changed
  await page.goto("/work/repothem");
  await expect(page).toHaveTitle("REPO THEM: case study - Denot");
  const body = page.locator("body");
  await expect(page.getByRole("heading", { level: 2, name: "Where it goes from here" })).toBeVisible();
  await expect(body).toContainText("A next step written in Notion.");
  await expect(body).not.toContainText(words("book.project.repothem.next"));
  await expect(body).not.toContainText(words("study.next"));
  // and the code's words where Notion agrees
  await expect(page.getByRole("heading", { level: 2, name: words("study.did") })).toBeVisible();
  // the proof is the book's alone, not the study's
  await expect(body).not.toContainText(words("book.project.repothem.proof.caption"));
});
