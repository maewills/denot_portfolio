import { expect, test, type Page } from "@playwright/test";

import { AnalyticsRecorder, acceptAll, stopLinkNavigation } from "./support/analytics";

/**
 * Sponsoring the work (src/app/sponsor), the ways to it from the rest of the
 * site, and no em dashes in the site's own words. The stand-in Notion holds a
 * Ko-fi address in support.way.kofi's Link, a Buy Me a Coffee one on the wrong
 * site (never offered), an em dash typed into the page's own title (site
 * copy, so taken out) and em dashes in a note's words, a caption and a code
 * block (writing, so kept) (e2e/support/fake-notion-data.mts).
 */

const SPONSORED = ["Dead Good Club", "Sea-Buddies", "How to Puzzle Out AI Writing", "Mobile Free Mondays", "REPO THEM"];

/** The em dash and the horizontal bar, as escapes: no file holds one. */
const DASH = /[\u2014\u2015]/;

const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("the sponsor page", () => {
  test("offers the tipping pages set in Notion, and a letter for each free project", async ({ page }) => {
    await AnalyticsRecorder.attach(page);
    await page.goto("/sponsor");
    // the em dash typed into meta.support.title reads as a comma
    await expect(page).toHaveTitle("Sponsor, Megan Aileen Williams");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor the work");

    // Ko-fi, set in Notion, is offered; Buy Me a Coffee's address is on the
    // wrong site, and GitHub Sponsors has none, so neither is
    const ways = page.getByRole("list", { name: "Ways to give" }).getByRole("link");
    await expect(ways).toHaveCount(1);
    await expect(ways).toHaveText("Ko-fi");
    await expect(ways).toHaveAttribute("href", "https://ko-fi.com/denot-test");
    await expect(ways).toHaveAttribute("target", "_blank");
    await expect(ways).toHaveAttribute("aria-label", "Ko-fi (opens in a new tab)");
    await expect(ways.locator("svg[data-icon='kofi']")).toHaveCount(1);
    await expect(page.locator('a[href*="buymeacoffee"]')).toHaveCount(0);

    // one card per free project, each with a letter already begun
    const cards = page.locator(".pg-sponsor");
    await expect(cards.locator("h3")).toHaveText(SPONSORED);
    for (const name of SPONSORED) {
      const letter = page.getByRole("link", { name: `Sponsor ${name}`, exact: true });
      const href = (await letter.getAttribute("href")) ?? "";
      expect(href.startsWith("mailto:hello@denot.app?"), name).toBe(true);
      const query = new URLSearchParams(href.split("?")[1]);
      expect(query.get("subject")).toBe(`Sponsoring ${name}`);
      expect(query.get("body")).toBe(`Hello Megan,\n\nI would like to sponsor ${name}.\n\n`);
    }
    await expect(page.getByRole("link", { name: "About Sea-Buddies" })).toHaveAttribute("href", "/work/sea-buddies");

    // a breadcrumb for search engines
    const crumbs = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(crumbs.some((json) => json.includes('"BreadcrumbList"') && json.includes("https://denot.app/sponsor"))).toBe(true);
  });

  test("was /support until it was renamed, and old links still land on it", async ({ page, request }) => {
    const moved = await request.get("/support", { maxRedirects: 0 });
    expect(moved.status()).toBe(307);
    expect(moved.headers().location).toBe("/sponsor");
    // a shared link to a project's card keeps its place
    await page.goto("/support#sea-buddies");
    await expect(page).toHaveURL(/\/sponsor#sea-buddies$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor the work");
  });

  test("fits a phone", async ({ page }) => {
    await AnalyticsRecorder.attach(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/sponsor");
    expect(await noSidewaysScroll(page)).toBe(true);
    // the page clips what spills sideways, so check each slip and its words fit
    const spill = await page.locator(".pg-sponsor, .pg-sponsor *, .pg-support-way").evaluateAll((els) =>
      els.filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth).map((el) => el.textContent?.slice(0, 40)),
    );
    expect(spill).toEqual([]);
    for (const box of await page.locator(".pg-sponsor-actions a, .pg-support-way").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("a sponsor letter is counted as support_clicked, with its project", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/sponsor");
    await acceptAll(page);
    await stopLinkNavigation(page);
    await page.getByRole("link", { name: "Sponsor Sea-Buddies", exact: true }).click();
    await expect.poll(() => rec.posthogEvent("support_clicked")?.properties).toMatchObject({ method: "sponsor", project: "sea-buddies", location: "support" });
    await expect.poll(() => rec.gaEvent("support_clicked")?.params.get("ep.project")).toBe("sea-buddies");
    expect(rec.failures).toEqual([]);
  });
});

test.describe("the ways to it", () => {
  test.beforeEach(async ({ page }) => {
    await AnalyticsRecorder.attach(page);
  });

  test("a free project's case study links to its own card; client and paid work do not", async ({ page }) => {
    await page.goto("/work/sea-buddies");
    const sponsor = page.getByRole("link", { name: "Sponsor this project" });
    await expect(sponsor).toHaveAttribute("href", "/sponsor#sea-buddies");
    await sponsor.click();
    await expect(page).toHaveURL(/\/sponsor#sea-buddies$/);
    await expect(page.locator("#sea-buddies")).toBeInViewport();

    await page.goto("/work/starboard");
    await expect(page.getByRole("link", { name: "Sponsor this project" })).toHaveCount(0);
  });

  test("every note ends by asking for a sponsor", async ({ page }) => {
    await page.goto("/field-notes/haunting-the-grid");
    const line = page.locator(".fn-support");
    await expect(line).toHaveText("Found this useful? Sponsor the work.");
    await expect(line.getByRole("link", { name: "Sponsor the work" })).toHaveAttribute("href", "/sponsor");
  });

  test("the footer lists the pages, Sponsor among them, then email and every profile by its icon", async ({ page }) => {
    await page.goto("/about");
    const footer = page.locator('[data-track-location="footer"]');
    await expect(footer.getByRole("link", { name: "Sponsor", exact: true })).toHaveAttribute("href", "/sponsor");
    // nothing on the site calls it Support any more: that read as a helpdesk
    await expect(page.getByRole("link", { name: /^Support/ })).toHaveCount(0);
    // the address is an icon now, not one of the words
    await expect(page.locator(".footer-links a[href^='mailto:']")).toHaveCount(0);

    const icons = page.locator(".footer-social a");
    await expect(icons).toHaveCount(5);
    for (const icon of await icons.all()) {
      await expect(icon).toHaveAttribute("aria-label", /\S/);
      await expect(icon).toHaveAttribute("title", /\S/);
      await expect(icon.locator("svg[data-icon]")).toHaveCount(1);
      const box = await icon.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    // email first, then GitHub, LinkedIn, Threads and Bluesky
    const email = icons.first();
    await expect(email).toHaveAttribute("href", "mailto:hello@denot.app");
    await expect(email).toHaveAttribute("aria-label", "hello@denot.app");
    await expect(email.locator("svg[data-icon]")).toHaveAttribute("data-icon", "mail");
    await expect(email).not.toHaveAttribute("target", /./);
    const profiles = icons.locator("xpath=self::a[@data-social]");
    await expect(profiles).toHaveCount(4);
    expect(await profiles.evaluateAll((links) => links.map((link) => link.getAttribute("data-social")))).toEqual(["github", "linkedin", "threads", "bluesky"]);
    for (const icon of await profiles.all()) {
      await expect(icon).toHaveAttribute("rel", /\bme\b/);
      await expect(icon).toHaveAttribute("target", "_blank");
    }
  });

  test("the top navigation no longer lists the CV", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("nav").first().getByRole("link", { name: "CV", exact: true })).toHaveCount(0);
  });
});

test.describe("no em dashes in the site's own words", () => {
  const PATHS = [
    "/",
    "/about",
    "/cv",
    "/work",
    "/work/sea-buddies",
    "/art",
    "/links",
    "/sponsor",
    "/field-notes",
    "/field-notes/haunting-the-grid",
    "/field-notes/notes-on-the-merge-game",
    "/privacy",
    "/terms",
    "/merge",
  ];

  test("in any page's title, words, share card or structured data", async ({ page }) => {
    test.setTimeout(180_000);
    await AnalyticsRecorder.attach(page);
    for (const path of PATHS) {
      await page.goto(path);
      const seen = await page.evaluate(() => {
        const body = document.body.cloneNode(true) as HTMLElement;
        // a note's own writing keeps its dashes, as does code; the rest is the site's
        body.querySelectorAll(".fn-prose, pre, code, script, style").forEach((el) => el.remove());
        const meta = [...document.querySelectorAll("meta[content]")].map((m) => m.getAttribute("content") ?? "");
        const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent ?? "");
        const labels = [...document.querySelectorAll("[aria-label], [alt], [title]")].flatMap((el) =>
          ["aria-label", "alt", "title"].map((name) => el.getAttribute(name) ?? ""),
        );
        return { title: document.title, text: body.textContent ?? "", meta, jsonLd, labels };
      });
      expect(seen.title, `${path} title`).not.toMatch(DASH);
      for (const [part, values] of Object.entries({ text: [seen.text], meta: seen.meta, jsonLd: seen.jsonLd, labels: seen.labels })) {
        const found = values.find((value) => DASH.test(value));
        expect(found?.match(new RegExp(`.{0,40}${DASH.source}.{0,40}`))?.[0], `${path} ${part}`).toBeUndefined();
      }
    }
  });

  test("a note keeps the dashes its author wrote, in its words, captions and code", async ({ page }) => {
    await AnalyticsRecorder.attach(page);
    await page.goto("/field-notes/notes-on-the-merge-game");
    await expect(page.getByText("Three pieces make a merge \u2014 five make two \u2014 and the map heals.")).toBeVisible();
    await expect(page.getByText("The joiner \u2014 untouched")).toBeVisible();
    await expect(page.locator("pre code")).toContainText("const join = \" \u2014 \";");
  });
});
