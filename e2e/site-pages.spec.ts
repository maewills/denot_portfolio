import { expect, test, type Page } from "@playwright/test";

/**
 * The pages about Megan, against a production build: what a search engine or
 * an AI crawler receives (the raw HTML, no script run), and what a visitor on
 * a phone sees.
 */

const PAGES = [
  { path: "/about", h1: "Megan Aileen Williams", title: /^Megan Aileen Williams — Founder, Builder, Designer & Artist$/ },
  { path: "/cv", h1: "Megan Aileen Williams", title: /^CV — Megan Aileen Williams/ },
  { path: "/work", h1: "Work", title: /^Work — Megan Aileen Williams/ },
  { path: "/work/starboard", h1: "Starboard Daily Vision Board", title: /Case study by Megan Aileen Williams$/ },
  { path: "/work/google-retail-training", h1: "Google Retail Training", title: /case study by Megan Aileen Williams$/ },
  { path: "/art", h1: "Art", title: /^Art — Megan Aileen Williams$/ },
  { path: "/links", h1: "Megan Aileen Williams", title: /^Megan Aileen Williams — links$/ },
];

/** Every JSON-LD block in a page's HTML, parsed. */
function jsonLd(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
}

const personalMail = new RegExp(`@g${"mail"}\\.`, "i");

test.describe("pages about Megan", () => {
  for (const { path, h1, title } of PAGES) {
    test(`${path} says who she is in its raw HTML`, async ({ request, page }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      const html = await response.text();
      // What a crawler that runs no script receives.
      expect(html).toContain("Megan Aileen Williams");
      expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="https://denot.app${path}"/>`);
      expect(html).toContain('property="og:image" content="https://denot.app/opengraph-image"');
      expect(html).not.toMatch(personalMail);
      expect(html).not.toContain('href="/merge"');
      const blocks = jsonLd(html);
      expect(blocks.length).toBeGreaterThan(0);
      expect(JSON.stringify(blocks)).toContain('"name":"Megan Aileen Williams"');

      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
      await expect(page).toHaveTitle(title);
    });
  }

  test("the about page answers the plain questions and links her profiles as hers", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByText("Who is Megan Aileen Williams?")).toBeVisible();
    await expect(page.getByText("Is Megan Williams the same person as Mae Wills?")).toBeVisible();
    for (const href of ["https://www.linkedin.com/in/maewills/", "https://www.threads.com/@maewills", "https://bsky.app/profile/maewills.bsky.social"]) {
      const link = page.locator(`main a[href="${href}"]`).first();
      await expect(link).toHaveAttribute("rel", /\bme\b/);
    }
    await expect(page.locator('head link[rel="me"]')).toHaveCount(5);
  });

  test("client case studies carry no figures", async ({ request }) => {
    for (const slug of ["google-retail-training", "waymo-learning-journeys", "learn-chromebook"]) {
      const html = await (await request.get(`/work/${slug}`)).text();
      const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
      const text = main.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
      expect(text, slug).not.toMatch(/\d+\s*%|\bNPS\b|\b\d{1,3},\d{3}\b/);
    }
    expect((await request.get("/work/no-such-project")).status()).toBe(404);
  });

  test("the home page has one heading, her full name, and the book's real case studies", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
    expect(html).toContain("Megan Aileen Williams");
    expect(html).toMatch(/<title>Denot — AppCraft for the Strange, by Megan Aileen Williams<\/title>/);
    expect(html).toContain('href="/about"');
    expect(html).toContain('href="/work"');
    expect(html).not.toContain('href="/merge"');
    expect(html).not.toMatch(personalMail);
  });

  test("robots.txt, the sitemap and llms.txt point crawlers at the new pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot"]) expect(robots).toMatch(new RegExp(`User-Agent: ${bot}`, "i"));
    expect(robots).toContain("Sitemap: https://denot.app/sitemap.xml");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/about", "/cv", "/work", "/work/starboard", "/art", "/links"]) {
      expect(sitemap).toContain(`<loc>https://denot.app${path}</loc>`);
    }

    const llms = await request.get("/llms.txt");
    expect(llms.headers()["content-type"]).toContain("text/plain");
    const text = await llms.text();
    expect(text).toMatch(/^# Megan Aileen Williams/);
    expect(text).toContain("https://denot.app/work/the-dead-good-club");
    expect(text).toContain("Haunting the grid"); // the stand-in Notion's newest note
    expect(text).not.toMatch(personalMail);
  });

  test("the old portfolio address and the short handle lead to the new pages", async ({ request }) => {
    const portfolio = await request.get("/portfolio", { maxRedirects: 0 });
    expect(portfolio.status()).toBe(307);
    expect(portfolio.headers().location).toBe("/work");
    const handle = await request.get("/maewills", { maxRedirects: 0 });
    expect(handle.headers().location).toBe("/links");
  });

  test("the share image is a real picture", async ({ request }) => {
    const image = await request.get("/opengraph-image");
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("the link-in-bio page on a phone", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true });

  const noSidewaysScroll = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test("is one column of big buttons, with the newest note and her profiles", async ({ page }) => {
    await page.goto("/links");
    expect(await noSidewaysScroll(page)).toBe(true);
    const buttons = page.locator(".bio-link");
    await expect(buttons.first()).toHaveText(/See my work/);
    await expect(buttons.nth(1)).toHaveText(/Latest Field Note/);
    await expect(buttons.last()).toHaveAttribute("href", "mailto:hello@denot.app");
    for (const box of await buttons.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThan(300);
    }
    for (const box of await page.locator(".bio-social a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator(".bio-social a")).toHaveCount(5);
    // No site nav or leaf pile here: this page is opened inside social apps.
    await expect(page.locator("nav.fixed")).toHaveCount(0);
  });

  test("the other new pages fit a phone too", async ({ page }) => {
    for (const path of ["/about", "/cv", "/work", "/work/starboard", "/art"]) {
      await page.goto(path);
      expect(await noSidewaysScroll(page), path).toBe(true);
    }
  });
});

test.describe("with JavaScript off", () => {
  test.use({ javaScriptEnabled: false });

  test("the CV and the link-in-bio page still read in full", async ({ page }) => {
    await page.goto("/cv");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Megan Aileen Williams");
    await expect(page.getByText("Digital Experience Designer and Enablement Lead")).toBeVisible();
    await expect(page.getByText("BFA Dance")).toBeVisible();
    await page.goto("/links");
    await expect(page.locator(".bio-link").first()).toBeVisible();
  });
});
