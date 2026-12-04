import { expect, test, type Page } from "@playwright/test";

import { AnalyticsRecorder, acceptAll, stopLinkNavigation } from "./support/analytics";

/**
 * Sponsoring the work (src/app/sponsor), the ways to it from the rest of the
 * site, and no em dashes in the site's own words. The stand-in Notion holds a
 * Ko-fi address in support.way.kofi's Link, a GitHub Sponsors one, a Buy Me a
 * Coffee one on the wrong site (never offered), an em dash typed into the page's own title (site
 * copy, so taken out) and em dashes in a note's words, a caption and a code
 * block (writing, so kept) (e2e/support/fake-notion-data.mts).
 */

/** Open to sponsors: REPO THEM alone. The rest of the free work grows by
 *  people joining in, each on its own site. */
const SPONSORED = ["REPO THEM"];
const INVOLVED = [
  { name: "Dead Good Club", id: "deadgoodclub", words: "Become a member, or donate", url: "https://deadgoodclub.com/memberships" },
  { name: "Mobile Free Mondays", id: "mobilefreemondays", words: "Take the pledge", url: "https://www.mobilefreemondays.com/pledge" },
];

/** The em dash and the horizontal bar, as escapes: no file holds one. */
const DASH = /[\u2014\u2015]/;

const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("the sponsor page", () => {
  test("offers the tipping pages set in Notion, GitHub Sponsors for REPO THEM, and no email", async ({ page }) => {
    await AnalyticsRecorder.attach(page);
    await page.goto("/sponsor");
    // the em dash typed into meta.support.title reads as a comma
    await expect(page).toHaveTitle("Sponsor, Megan Aileen Williams");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor the work");

    // Ko-fi and GitHub Sponsors, set in Notion, are offered; Buy Me a
    // Coffee's address is on the wrong site, so it is not
    const ways = page.getByRole("list", { name: "Ways to give" }).getByRole("link");
    await expect(ways).toHaveText(["Ko-fi", "GitHub Sponsors"]);
    const kofi = ways.first();
    await expect(kofi).toHaveAttribute("href", "https://ko-fi.com/denot-test");
    await expect(kofi).toHaveAttribute("target", "_blank");
    await expect(kofi).toHaveAttribute("aria-label", "Ko-fi (opens in a new tab)");
    await expect(kofi.locator("svg[data-icon='kofi']")).toHaveCount(1);
    await expect(ways.last()).toHaveAttribute("href", "https://github.com/sponsors/denot-test");
    await expect(page.locator('a[href*="buymeacoffee"]')).toHaveCount(0);

    // REPO THEM, the one project open to sponsors: straight to GitHub Sponsors
    const sponsor = page.locator("section[aria-labelledby='sponsor']");
    await expect(sponsor.locator(".pg-sponsor h3")).toHaveText(SPONSORED);
    const github = sponsor.getByRole("link", { name: "Sponsor REPO THEM (opens in a new tab)", exact: true });
    await expect(github).toHaveText("Sponsor REPO THEM");
    await expect(github).toHaveAttribute("href", "https://github.com/sponsors/denot-test");
    await expect(github).toHaveAttribute("target", "_blank");
    await expect(github).toHaveAttribute("data-support", "githubsponsors");
    await expect(github).toHaveAttribute("data-support-project", "repothem");
    await expect(github.locator("svg[data-icon='githubsponsors']")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "About REPO THEM" })).toHaveAttribute("href", "/work/repothem");
    // nothing else is offered to sponsors: not Sea-Buddies, not the crossword
    await expect(page.getByRole("link", { name: /^Sponsor (?!REPO THEM)/ })).toHaveCount(0);
    await expect(page.getByText(/Sea-Buddies|Puzzle Out AI Writing/)).toHaveCount(0);
    // and no button on the page opens an email
    await expect(page.locator("main a[href^='mailto:']")).toHaveCount(0);

    // Get involved: The Dead Good Club and Mobile Free Mondays, each on its own site
    const involved = page.locator("section[aria-labelledby='involved']");
    await expect(involved.getByRole("heading", { level: 2 })).toHaveText("Get involved");
    await expect(involved.locator(".pg-sponsor h3")).toHaveText(INVOLVED.map((item) => item.name));
    for (const { name, id, words, url } of INVOLVED) {
      const join = involved.getByRole("link", { name: `${name}: ${words} (opens in a new tab)` });
      await expect(join).toHaveText(words);
      await expect(join).toHaveAttribute("href", url);
      await expect(join).toHaveAttribute("target", "_blank");
      await expect(join).toHaveAttribute("data-support", "involved");
      await expect(join).toHaveAttribute("data-support-project", id);
      await expect(involved.getByRole("link", { name: `About ${name}` })).toHaveAttribute("href", `/work/${id}`);
    }
    await expect(page.locator(".pg-sponsor h3", { hasText: "Sea-Buddies" })).toHaveCount(0);

    // a breadcrumb for search engines
    const crumbs = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(crumbs.some((json) => json.includes('"BreadcrumbList"') && json.includes("https://denot.app/sponsor"))).toBe(true);
  });

  test("was /support until it was renamed, and old links still land on it", async ({ page, request }) => {
    const moved = await request.get("/support", { maxRedirects: 0 });
    expect(moved.status()).toBe(307);
    expect(moved.headers().location).toBe("/sponsor");
    // a shared link to a project's card keeps its place
    await page.goto("/support#deadgoodclub");
    await expect(page).toHaveURL(/\/sponsor#deadgoodclub$/);
    await expect(page.locator("#deadgoodclub")).toBeInViewport();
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
    for (const box of await page.locator(".pg-sponsor-actions a, .pg-support-way, .pg-kofi-open").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("opens Ko-fi's own panel on the page, and loads nothing from Ko-fi until asked", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    // Ko-fi itself is stood in for: the panel is a page of Ko-fi's
    const kofi: string[] = [];
    await page.route(/^https:\/\/(www\.)?ko-fi\.com\//, (route) => {
      kofi.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Ko-fi</title><p>Ko-fi panel</p>" });
    });
    await page.goto("/sponsor");
    await acceptAll(page);
    const open = page.getByRole("button", { name: "Give through Ko-fi, right here" });
    await expect(open).toBeVisible();
    await expect(page.getByText("Nothing loads from Ko-fi until you press")).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(kofi).toEqual([]);

    await open.click();
    const panel = page.locator("iframe.pg-kofi-frame");
    await expect(panel).toHaveAttribute("src", "https://ko-fi.com/denot-test/?hidefeed=true&widget=true&embed=true&preview=true");
    await expect(panel).toHaveAttribute("title", "Ko-fi: give to Megan Aileen Williams");
    await expect(panel).toBeFocused();
    await expect(open).toHaveCount(0);
    await expect.poll(() => kofi.length).toBeGreaterThan(0);
    await expect(page.frameLocator("iframe.pg-kofi-frame").getByText("Ko-fi panel")).toBeVisible();
    const box = (await panel.boundingBox())!;
    expect(box.height).toBeGreaterThan(600);
    expect(await noSidewaysScroll(page)).toBe(true);
    await expect.poll(() => rec.posthogEvent("support_clicked")?.properties).toMatchObject({ method: "kofi-panel", location: "support" });
    expect(rec.failures).toEqual([]);
  });

  test("sponsoring REPO THEM is counted as support_clicked, with its project", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/sponsor");
    await acceptAll(page);
    await stopLinkNavigation(page);
    await page.getByRole("link", { name: "Sponsor REPO THEM (opens in a new tab)", exact: true }).click();
    await expect.poll(() => rec.posthogEvent("support_clicked")?.properties).toMatchObject({ method: "githubsponsors", project: "repothem", location: "support" });
    await expect.poll(() => rec.gaEvent("support_clicked")?.params.get("ep.project")).toBe("repothem");
    expect(rec.failures).toEqual([]);
  });

  test("getting involved is counted as support_clicked, with its project", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/sponsor");
    await acceptAll(page);
    await stopLinkNavigation(page);
    await page.getByRole("link", { name: "Mobile Free Mondays: Take the pledge (opens in a new tab)" }).click();
    await expect.poll(() => rec.posthogEvent("support_clicked")?.properties).toMatchObject({ method: "involved", project: "mobilefreemondays", location: "support" });
    expect(rec.failures).toEqual([]);
  });
});

test.describe("the ways to it", () => {
  test.beforeEach(async ({ page }) => {
    await AnalyticsRecorder.attach(page);
  });

  test("REPO THEM's case study goes straight to GitHub Sponsors, the mark it wears; no other study asks for a sponsor", async ({ page }) => {
    await page.goto("/work/repothem");
    const sponsor = page.getByRole("link", { name: "Sponsor this project on GitHub Sponsors (opens in a new tab)" });
    await expect(sponsor).toHaveAttribute("href", "https://github.com/sponsors/denot-test");
    await expect(sponsor).toHaveAttribute("target", "_blank");
    await expect(sponsor).toHaveAttribute("data-support", "githubsponsors");
    await expect(sponsor).toHaveAttribute("data-support-project", "repothem");
    await expect(sponsor).toHaveText("Sponsor this project ↗");
    await expect(sponsor.locator("svg[data-icon='githubsponsors']")).toHaveCount(1);

    for (const id of ["starboard", "sea-buddies", "how-to-puzzle-out-ai-writing", "deadgoodclub", "mobilefreemondays"]) {
      await page.goto(`/work/${id}`);
      await expect(page.getByRole("link", { name: /Sponsor this project/ }), id).toHaveCount(0);
    }
  });

  test("The Dead Good Club's and Mobile Free Mondays' case studies say how to get involved", async ({ page }) => {
    for (const [id, words, url] of [
      ["deadgoodclub", "Become a member, or donate", "https://deadgoodclub.com/memberships"],
      ["mobilefreemondays", "Take the pledge", "https://www.mobilefreemondays.com/pledge"],
    ]) {
      await page.goto(`/work/${id}`);
      const join = page.getByRole("link", { name: `${words} (opens in a new tab)` });
      await expect(join).toHaveAttribute("href", url);
      await expect(join).toHaveAttribute("target", "_blank");
      await expect(join).toHaveText(`${words} ↗`);
    }
    for (const id of ["repothem", "sea-buddies", "starboard"]) {
      await page.goto(`/work/${id}`);
      await expect(page.locator('a[data-support="involved"]'), id).toHaveCount(0);
    }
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
