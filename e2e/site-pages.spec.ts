import { expect, test, type Page } from "@playwright/test";
import { SECURITY_HEADERS } from "../next.config";
import { DEFAULT_COPY } from "../src/lib/copy/site-copy";
import { banner } from "./support/analytics";
import { frames, hydrated, jumpBy, risen, scrollRest } from "./support/settle";
import { pick } from "./support/seasons";

/**
 * The pages about Megan, against a production build: what a search engine or
 * an AI crawler receives (the raw HTML, no script run), and what a visitor on
 * a phone sees.
 */

const PAGES = [
  { path: "/about", h1: "Megan Aileen Williams", title: /^Megan Aileen Williams · Founder, Builder, Designer & Artist$/ },
  { path: "/cv", h1: "Megan Aileen Williams", title: /^CV · Megan Aileen Williams/ },
  { path: "/work", h1: "Work", title: /^Work · Megan Aileen Williams/ },
  { path: "/art", h1: "Art", title: /^Art · Megan Aileen Williams$/ },
  { path: "/links", h1: "Megan Aileen Williams", title: /^Megan Aileen Williams · Links$/ },
];

/** Field Notes' intro, as the stand-in Notion's Site Copy row has it
 *  (FAKE_INTRO in e2e/support/fake-notion-data.mts, which runs as an ES
 *  module of its own). */
const FAKE_INTRO = "Field-tested notes from the Denot workshop, written in Notion.";

/** Every JSON-LD block in a page's HTML, parsed. */
function jsonLd(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
}

/** Words that run past the screen's right edge, where the page would clip
 *  them: outside decoration, code (which scrolls) and the cookie banner. */
const wordsPastTheEdge = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll("body *")]
      .filter((el) => {
        if (el.closest('[aria-hidden="true"], svg, pre, [data-testid="cookie-consent"]')) return false;
        if (![...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) return false;
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.right > width + 1 && getComputedStyle(el).position !== "fixed";
      })
      .map((el) => el.textContent?.trim().slice(0, 40));
  });

const personalMail = new RegExp(`@g${"mail"}\\.`, "i");

test.describe("pages about Megan", { tag: "@smoke" }, () => {
  for (const { path, h1, title } of PAGES) {
    test(`${path} says who she is in its raw HTML`, async ({ request, page }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      const html = await response.text();
      // What a crawler that runs no script receives.
      expect(html).toContain("Megan Aileen Williams");
      expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="https://denot.app${path}"/>`);
      // a share picture always: Notion's when it has one, else the card drawn from her name
      expect(html).toMatch(/property="og:image" content="https:\/\/denot\.app\/(opengraph-image|media\/)/);
      expect(html).not.toMatch(personalMail);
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
    await expect(page.getByText("Mae Wills")).toHaveCount(0);
    // the three she posts on in the box under In short; every profile in the footer
    for (const href of ["https://www.linkedin.com/in/maewills/", "https://www.threads.com/@maewills"]) {
      await expect(page.locator(`main a[href="${href}"]`)).toHaveAttribute("rel", /\bme\b/);
    }
    await expect(page.locator('a[href="https://bsky.app/profile/maewills.bsky.social"]').first()).toHaveAttribute("rel", /\bme\b/);
    await expect(page.locator('head link[rel="me"]')).toHaveCount(4);
  });

  test("the about page says once how to reach her: her address and three profiles between the corners, two by two", async ({ page }) => {
    await page.goto("/about");
    const box = page.locator(".pg-bio dl.pg-facts");
    await expect(box.locator("dt")).toHaveText(["Contact", "GitHub", "LinkedIn", "Threads"]);
    await expect(box.locator("dd > a").first()).toHaveAttribute("href", "mailto:hello@denot.app");
    for (const network of ["github", "linkedin", "threads"]) {
      await expect(box.locator(`a[data-social="${network}"]`)).toHaveAttribute("target", "_blank");
      await expect(box.locator(`a[data-social="${network}"] svg[data-icon="${network}"]`)).toBeVisible();
    }
    await expect(box.locator(".pg-facts-note")).toHaveCount(3);
    // the dark "Follow" box is gone, and nothing below lists a profile again: each is linked once on the page
    await expect(page.locator(".pg-follow")).toHaveCount(0);
    await expect(page.locator('main a[data-social="github"]')).toHaveCount(1);
    // two columns on a desktop: Contact beside GitHub, LinkedIn beside Threads
    const tops = await box.locator(":scope > div").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tops[0]).toBe(tops[1]);
    expect(tops[2]).toBe(tops[3]);
    expect(tops[2]).toBeGreaterThan(tops[0]);
    // one column on a phone, nothing wider than the screen
    await page.setViewportSize({ width: 390, height: 844 });
    const lefts = await box.locator(":scope > div").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("the about page ends on one postscript, pencilled in as it comes into view, that leads to Field Notes", async ({ page }) => {
    await page.goto("/about");
    await hydrated(page);
    const ps = page.locator("main section.pg-ps");
    // the page's last part, in place of Elsewhere, which listed the work again
    await expect(page.locator("main .pg-about > section").last()).toHaveClass(/pg-ps/);
    await expect(page.locator("#elsewhere")).toHaveCount(0);
    await expect(page.locator('main a[href="https://www.starboardmanifest.com/"]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: DEFAULT_COPY["profile.ui.ps.line"] })).toBeVisible();
    // the note under its line is Field Notes' own intro (the stand-in's Site Copy row)
    await expect(ps.locator(".pg-ps-note")).toHaveText(FAKE_INTRO);
    // the mark is in pencil, the season's own (never the pumpkin of the flourish above it)
    const mark = ps.locator(".pg-ps-hand");
    const colours = await mark.evaluate((el) => {
      const probe = (value: string) => {
        const span = el.appendChild(document.createElement("span"));
        span.style.color = value;
        const colour = getComputedStyle(span).color;
        span.remove();
        return colour;
      };
      return { mark: getComputedStyle(el).color, pencil: probe("var(--color-ash)"), pumpkin: probe("var(--color-pumpkin)") };
    });
    expect(colours.mark).toBe(colours.pencil);
    expect(colours.mark).not.toBe(colours.pumpkin);
    // it waits, covered, until it is seen, then is written letter by letter,
    // slowly enough to be watched: the last stroke is not down for a second
    await expect(mark).toHaveText(DEFAULT_COPY["profile.ui.ps.mark"]);
    await expect(mark).toHaveAttribute("data-write", "waiting");
    // timed in the page, by the letters' own transitions: from the pencil's
    // start, what the last letter is as the first begins to show, and when
    // the last is down
    const writing = mark.evaluate(
      (el) =>
        new Promise<{ lastAsFirstShows: string; ms: number }>((resolve) => {
          const letters = [...el.querySelectorAll(".hw-letter")];
          const last = letters.at(-1)!;
          let start = 0;
          let lastAsFirstShows = "";
          const watch = new MutationObserver(() => {
            if (!start && el.getAttribute("data-write") === "written") start = performance.now();
          });
          watch.observe(el, { attributes: true, attributeFilter: ["data-write"] });
          letters[0].addEventListener("transitionstart", () => (lastAsFirstShows = getComputedStyle(last).clipPath), { once: true });
          last.addEventListener(
            "transitionend",
            () => {
              watch.disconnect();
              resolve({ lastAsFirstShows, ms: performance.now() - start });
            },
            { once: true },
          );
        }),
    );
    await mark.scrollIntoViewIfNeeded();
    const { lastAsFirstShows, ms } = await writing;
    expect(lastAsFirstShows).toContain("115%");
    expect(ms).toBeGreaterThan(1_000);
    // set down the middle of the reading column
    const middle = async (selector: string) => ps.locator(selector).evaluate((el) => {
      const box = el.getBoundingClientRect();
      return Math.round(box.left + box.width / 2);
    });
    const line = await middle(".pg-ps-line");
    expect(Math.abs((await middle(".pg-ps-link")) - line)).toBeLessThanOrEqual(2);
    expect(Math.abs((await middle(".orn-flourish")) - line)).toBeLessThanOrEqual(2);
    // one way on, here on the site
    const link = ps.getByRole("link", { name: DEFAULT_COPY["profile.ui.ps.link"] });
    await expect(link).toHaveCount(1);
    await expect(ps.locator("a")).toHaveCount(1);
    await expect(link).not.toHaveAttribute("target");
    await risen(link);
    await link.click();
    await expect(page).toHaveURL(/\/field-notes$/);
    await expect(page.locator("h1")).toHaveText("Field Notes");
  });

  test("the about page's postscript is simply there with motion reduced, and fits a phone", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/about");
    await hydrated(page);
    const ps = page.locator("main section.pg-ps");
    await ps.scrollIntoViewIfNeeded();
    await expect(ps.locator(".pg-ps-hand")).toHaveAttribute("data-write", "plain");
    await expect(ps.locator(".pg-ps-line")).toBeVisible();
    expect(await wordsPastTheEdge(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await context.close();
  });

  test("the work page ends on a postscript, as the about page does, that leads to About: her tagline as About has it under its line", async ({ page }) => {
    // her tagline, as her About page's title page says it
    await page.goto("/about");
    const tagline = (await page.locator("main .pg-title-foot .page-intro").innerText()).trim();
    expect(tagline.length).toBeGreaterThan(0);

    await page.goto("/work");
    await hydrated(page);
    const ps = page.locator("main section.pg-ps");
    await expect(ps).toHaveCount(1);
    // after every chapter: the book's last page
    const after = await ps.evaluate((el) => [...document.querySelectorAll("main .pg-chapter")].every((chapter) => chapter.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
    expect(after).toBe(true);
    await expect(page.getByRole("region", { name: DEFAULT_COPY["portfolio.ui.ps.line"] })).toBeVisible();
    await expect(ps.locator(".pg-ps-note")).toHaveText(tagline);
    // the mark in the season's pencil, written in as it is seen, as the about page's is
    const mark = ps.locator(".pg-ps-hand");
    await expect(mark).toHaveText(DEFAULT_COPY["portfolio.ui.ps.mark"]);
    await expect(mark).toHaveAttribute("data-write", "waiting");
    await mark.scrollIntoViewIfNeeded();
    await expect(mark).toHaveAttribute("data-write", "written");
    const colours = await mark.evaluate((el) => {
      const span = el.appendChild(document.createElement("span"));
      span.style.color = "var(--color-ash)";
      const pencil = getComputedStyle(span).color;
      span.remove();
      return { mark: getComputedStyle(el).color, pencil };
    });
    expect(colours.mark).toBe(colours.pencil);
    // set down the middle of the column, as the about page's is
    const middle = async (selector: string) => ps.locator(selector).evaluate((el) => {
      const box = el.getBoundingClientRect();
      return Math.round(box.left + box.width / 2);
    });
    const line = await middle(".pg-ps-line");
    expect(Math.abs((await middle(".pg-ps-link")) - line)).toBeLessThanOrEqual(2);
    expect(Math.abs((await middle(".orn-flourish")) - line)).toBeLessThanOrEqual(2);
    // one way on, to About
    const link = ps.getByRole("link", { name: DEFAULT_COPY["portfolio.ui.ps.link"] });
    await expect(ps.locator("a")).toHaveCount(1);
    await expect(link).not.toHaveAttribute("target");
    await risen(link);
    await link.click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator("main .pg-title-foot .page-intro")).toHaveText(tagline);
  });

  test("the work page's postscript is simply there with motion reduced, and fits a phone", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/work");
    await hydrated(page);
    const ps = page.locator("main section.pg-ps");
    await ps.scrollIntoViewIfNeeded();
    await expect(ps.locator(".pg-ps-hand")).toHaveAttribute("data-write", "plain");
    await expect(ps.locator(".pg-ps-line")).toBeVisible();
    await expect(ps.getByRole("link", { name: DEFAULT_COPY["portfolio.ui.ps.link"] })).toBeInViewport();
    expect(await wordsPastTheEdge(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await context.close();
  });

  test("the work page leads every piece of work to its case study, the client work low key and with no figures", async ({ page, request }) => {
    await page.goto("/work");
    // a case study is a way in to its own page
    await expect(page.locator("#starboard a").first()).toHaveAttribute("href", "/work/starboard");
    await expect(page.locator("#starboard img").first()).toHaveAttribute("alt", /Starboard Manifest/);
    // client work has a case study too (e2e/work-case-studies.spec.ts), and its plate stays low key
    for (const slug of ["google-retail-training", "waymo-learning-journeys", "learn-chromebook"]) {
      const card = page.locator(`#${slug}`);
      await expect(card).toContainText("via Quadmark");
      expect(await card.innerText(), slug).not.toMatch(/\d+\s*%|\bNPS\b|\b\d{1,3},\d{3}\b/);
      await expect(card.getByRole("link", { name: "Read the case study" }), slug).toHaveAttribute("href", `/work/${slug}`);
      expect((await request.get(`/work/${slug}`)).status(), slug).toBe(200);
    }
    // the client work in real pictures, a computer's and a phone's, each with its
    // words and whose they are
    const pictured = [
      { slug: "waymo-learning-journeys", desktop: /Waymo self-driving car/, phone: /^Waymo's community page on a phone/, credit: "Images: Waymo" },
      { slug: "google-retail-training", desktop: /^Google Retail Training's home page/, phone: /in Google Retail Training on a phone/, credit: "Images: Google" },
      { slug: "learn-chromebook", desktop: /^Compute with Google's log-in page/, phone: /^Compute with Google's Learn catalogue on a phone/, credit: "Images: Google" },
    ];
    for (const { slug, desktop, phone, credit } of pictured) {
      const card = page.locator(`#${slug}`);
      await expect(card.locator("figcaption"), slug).toContainText(credit);
      // the plate's pictures repeat its case study's, so they are hidden from
      // assistive technology there (aria-hidden) and found here by their frame
      for (const [device, alt] of [["desktop", desktop], ["phone", phone]] as const) {
        const shot = card.locator(`[data-device="${device}"] img`);
        await expect(shot, slug).toHaveAttribute("alt", alt);
        await shot.scrollIntoViewIfNeeded();
        await expect.poll(() => shot.evaluate((img: HTMLImageElement) => img.naturalWidth), slug).toBeGreaterThan(0);
      }
    }
    await expect(page.locator("#world-zombie-day-london")).toContainText("charity zombie walk");
    // a piece of work that can be visited links out from its case study
    await page.goto("/work/oracle-cards");
    await expect(page.getByRole("link", { name: "Visit The Sailor's Oracle (opens in a new tab)" }).first()).toHaveAttribute("href", "https://oracle.starboardmanifest.com/");
  });

  test("a plate on the work page leads to its own case study, not to Field Notes", async ({ page }) => {
    await page.goto("/work");
    // Waymo's story is live in Field Notes, and its plate still does not link there
    await expect(page.locator("#waymo-learning-journeys .pg-folio-shots img").first()).toBeVisible();
    await expect(page.locator('main article.pg-entry a[href^="/field-notes/"]')).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Read the full story in Field Notes" })).toHaveCount(0);
    const waymo = page.locator("#waymo-learning-journeys");
    await expect(waymo.getByRole("link")).toHaveText(["Read the case study"]);
    await expect(waymo.getByRole("link", { name: "Read the case study" })).toHaveAttribute("href", "/work/waymo-learning-journeys");
  });

  test("the work page opens on a contents page whose every entry leads to a chapter or a plate", async ({ page }) => {
    await page.goto("/work");
    const contents = page.getByRole("navigation", { name: "Themes" });
    await expect(contents.getByRole("heading", { name: "Contents" })).toBeVisible();
    const targets = await contents.locator('a[href^="#"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")!.slice(1)));
    // four chapters, and a plate for each case study and each piece of client work
    expect(targets.length).toBeGreaterThan(10);
    for (const id of targets) await expect(page.locator(`[id="${id}"]`), id).toHaveCount(1);
    await expect(contents.getByRole("link", { name: /Starboard Manifest/ })).toContainText("Page I");
    // a case study's plate shows the product itself, on a desktop and a phone
    await expect(page.locator("#starboard [data-device]")).toHaveCount(2);
  });

  test("a case study opens from the work page, and reads as a page of its own", async ({ page, request }) => {
    const html = await (await request.get("/work/starboard")).text();
    expect(html).toContain('<link rel="canonical" href="https://denot.app/work/starboard"/>');
    expect(html).toContain('"name":"Megan Aileen Williams"');
    await page.goto("/work");
    const open = page.locator("#starboard a").first();
    await risen(open);
    await open.click();
    await expect(page).toHaveURL(/\/work\/starboard$/);
    await expect(page.getByRole("heading", { name: "Starboard Manifest" }).first()).toBeVisible();
  });

  test("the home page has one heading, her full name, and the book's real case studies", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
    expect(html).toContain("Megan Aileen Williams");
    expect(html).toContain('href="/about"');
    expect(html).toContain('href="/work"');
    expect(html).not.toMatch(personalMail);
  });

  test("robots.txt, the sitemap and llms.txt point crawlers at the new pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot"]) expect(robots).toMatch(new RegExp(`User-Agent: ${bot}`, "i"));
    expect(robots).toContain("Sitemap: https://denot.app/sitemap.xml");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/about", "/cv", "/work", "/work/starboard", "/work/oracle-cards", "/art", "/links"]) {
      expect(sitemap).toContain(`<loc>https://denot.app${path}</loc>`);
    }

    const llms = await request.get("/llms.txt");
    expect(llms.headers()["content-type"]).toContain("text/plain");
    const text = await llms.text();
    expect(text).toMatch(/^# Megan Aileen Williams/);
    expect(text).toContain("https://denot.app/work/deadgoodclub");
    expect(text).toContain("https://denot.app/work/google-retail-training");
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

  test("each page has one address: a slash on the end leads to the page without it, but PostHog's paths keep theirs", async ({ request }) => {
    for (const [asked, page] of [["/about/", "/about"], ["/field-notes/haunting-the-grid/", "/field-notes/haunting-the-grid"], ["/work/starboard/?from=x", "/work/starboard?from=x"]]) {
      const response = await request.get(asked, { maxRedirects: 0 });
      expect(response.status(), asked).toBe(308);
      expect(response.headers().location, asked).toBe(page);
    }
    expect((await request.get("/about", { maxRedirects: 0 })).status()).toBe(200);
    // the analytics proxy is never sent elsewhere (skipTrailingSlashRedirect, next.config.ts)
    expect((await request.get("/ingest/e/", { maxRedirects: 0 })).status()).not.toBe(308);
    // the home page answers at /index too (Next's name for it), and leads to / for good
    const index = await request.get("/index", { maxRedirects: 0 });
    expect(index.status()).toBe(308);
    expect(index.headers().location).toBe("/");
  });

  test("every address in the sitemap is one Google can file: 200, indexable, and one canonical, its own", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const addresses = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(addresses.length).toBeGreaterThan(10);
    for (const address of addresses) {
      const path = new URL(address).pathname;
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
      // Next writes the home page's as the bare origin, which is the same address
      expect(canonicals.map((c) => (c === "https://denot.app" ? "https://denot.app/" : c)), path).toEqual([address]);
      expect(html, path).not.toMatch(/<meta name="robots" content="[^"]*noindex/);
      expect(response.headers()["x-robots-tag"] ?? "", path).not.toContain("noindex");
    }
  });

  test("an address with no page answers 404, is kept out of search, and names no canonical", async ({ request }) => {
    for (const path of ["/no-such-page", "/work/no-such-work", "/field-notes/no-such-note", "/field-notes/tag/no-such-tag"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
      const html = await response.text();
      expect(html, path).toMatch(/<meta name="robots" content="noindex/);
      // a 404 pointing its canonical at the home page would be a mixed signal (src/lib/seo/metadata.ts)
      expect(html, path).not.toContain('rel="canonical"');
    }
  });

  test("every page refuses to be framed, keeps its referrer to its own address and names its file types (next.config.ts)", async ({ request }) => {
    for (const path of ["/", "/about", "/field-notes", "/field-notes/rss.xml", "/llms.txt", "/opengraph-image", "/no-such-page"]) {
      const headers = (await request.get(path, { maxRedirects: 0 })).headersArray();
      for (const { key, value } of SECURITY_HEADERS) {
        expect(
          headers.filter((h) => h.name.toLowerCase() === key.toLowerCase()).map((h) => h.value),
          `${path} ${key}`,
        ).toEqual([value]);
      }
    }
  });

  test("a case study says in structured data which work it is about and whose it is; client work says nothing", async ({ request }) => {
    const blocks = jsonLd(await (await request.get("/work/starboard")).text()).flat() as Record<string, unknown>[];
    const work = blocks.find((block) => block["@type"] === "CreativeWork")!;
    expect(work).toMatchObject({
      "@id": "https://denot.app/work/starboard#work",
      name: "Starboard Manifest",
      url: "https://denot.app/work/starboard",
      creator: { "@id": "https://denot.app/#megan-williams" },
      dateCreated: "2026",
      // the app as starboardmanifest.com describes it, by the id it gives it
      about: { "@id": "https://www.starboardmanifest.com/#app" },
    });
    // the study's pictures are Notion's, at this site's address
    expect((work.image as string[]).every((url) => url.startsWith("https://denot.app/"))).toBe(true);
    expect(blocks.some((block) => block["@type"] === "BreadcrumbList")).toBe(true);
    const client = jsonLd(await (await request.get("/work/learn-chromebook")).text()).flat() as Record<string, unknown>[];
    expect(client.some((block) => block["@type"] === "CreativeWork" || block["@type"] === "BreadcrumbList")).toBe(false);
  });

  test("the studio's structured data carries its logo, a file that is there", async ({ request }) => {
    const graph = (jsonLd(await (await request.get("/")).text()) as { "@graph"?: Record<string, unknown>[] }[]).flatMap((block) => block["@graph"] ?? []);
    const studio = graph.find((node) => node["@type"] === "Organization")!;
    const logo = studio.logo as { url: string; width: number };
    expect(logo.url).toBe("https://denot.app/brand/denot-stamp.png");
    const file = await request.get(new URL(logo.url).pathname);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toBe("image/png");
    // a page about her names her profiles as hers, and not her app's site
    const person = graph.find((node) => node["@type"] === "Person")!;
    expect(person.sameAs).not.toContain("https://www.starboardmanifest.com");
    // the graph on every page is the site, the studio and Megan, and no app: Google
    // would read one as an invalid Software App item on every page
    expect(graph.map((node) => node["@type"])).toEqual(["WebSite", "Organization", "Person"]);
  });

  test("the paintings' PNG addresses land on their WebP for good, and no page names its server", async ({ request }) => {
    // scripts/pictures.ts encodes them; next.config.ts keeps the old addresses
    const leaf = await request.get("/seasons/autumn/leaf-3.png", { maxRedirects: 0 });
    expect(leaf.status()).toBe(308);
    expect(leaf.headers().location).toBe("/seasons/autumn/leaf-3.webp");
    const hero = await request.get("/scenes/hero-landscape.png");
    expect(hero.status()).toBe(200);
    expect(hero.headers()["content-type"]).toBe("image/webp");
    const home = await request.get("/");
    expect(home.headers()["x-powered-by"]).toBeUndefined();
  });

  test("the drawn share card never replaces a picture set in Notion", async ({ page }) => {
    // the stand-in Notion has a picture for the whole site: every page about Megan shares it
    await page.goto("/about");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/denot\.app\/media\/[^/]+\/share-site\.jpg$/);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /\/share-site\.jpg$/);
  });

  test("the share image is a real picture", async ({ request }) => {
    const image = await request.get("/opengraph-image");
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("her art elsewhere, as chapters of the Art page", () => {
  const SHOP = "https://www.etsy.com/shop/ilfuoco";
  /** The YouTube chapter's Art row, as ART_PLACE in e2e/support/fake-notion-data.mts holds it. */
  const ROW = { channel: "https://www.youtube.com/@denot-art-row", label: "Watch the films", caption: "Serendipity Stream, in its row" };
  const BANDCAMP = "https://jungrdryas.bandcamp.com";
  /** Birdie Jung's row, as ART_MUSIC in e2e/support/fake-notion-data.mts holds it: its Description, its Link, its page's paragraph. */
  const MUSIC = { description: "Sound baths for the stand-in.", link: "https://denot-test.bandcamp.com/track/a-drum", home: "https://denot-test.bandcamp.com", paragraph: "Recorded at home, at night." };
  const chapter = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

  test("Midori Note, Birdie Jung and the Etsy shop are the code's last chapters, each with a button to it, in a new tab, at Notion's address only when it is on that site, the Art row's first", async ({ page, request }) => {
    await page.goto("/art");
    // nothing under the title now: the places are chapters
    await expect(page.locator("header.pg-art-title a[data-social]")).toHaveCount(0);
    const youtube = chapter(page, "youtube");
    const music = chapter(page, "music");
    const etsy = chapter(page, "etsy");
    await expect(youtube.getByRole("heading", { level: 2 })).toHaveText("Midori Note");
    // IV to VI: the stand-in's unticked Art row takes World Zombie Day: London off the page
    await expect(youtube.locator(".pg-facet-no")).toHaveText("IV");
    await expect(youtube).toContainText("a sanctuary of trippy 80s fantasy animation");
    await expect(music.getByRole("heading", { level: 2 })).toHaveText("Birdie Jung");
    await expect(music.locator(".pg-facet-no")).toHaveText("V");
    await expect(etsy.getByRole("heading", { level: 2 })).toHaveText("The Etsy shop");
    await expect(etsy.locator(".pg-facet-no")).toHaveText("VI");
    // the Etsy shop's frame holds its drawn plate, a decoration
    await expect(etsy.locator(".pg-mount .pg-plate[aria-hidden='true'] svg")).toHaveCount(1);

    // YouTube's Art row words its button and moves it, over its Site Copy row, the share tag left off
    const watch = youtube.getByRole("link", { name: `${ROW.label} (opens in a new tab)` });
    const listen = music.getByRole("link", { name: "Listen on Bandcamp (opens in a new tab)" });
    const shop = etsy.getByRole("link", { name: "Shop on Etsy (opens in a new tab)" });
    await expect(watch).toHaveAttribute("href", ROW.channel);
    // Birdie Jung's Art row has a track in its Link: the button goes to that artist's home page on Bandcamp
    await expect(listen).toHaveAttribute("href", MUSIC.home);
    // Etsy's row points off Etsy, so the shop's own address stands
    await expect(shop).toHaveAttribute("href", SHOP);
    for (const [link, id] of [[watch, "youtube"], [listen, "bandcamp"], [shop, "etsy"]] as const) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "me noopener");
      await expect(link).toHaveAttribute("data-social", id);
      await expect(link.locator(`svg[data-icon='${id}']`)).toHaveCount(1);
    }
    // and search engines are told the page links to them
    const data = await page.locator('script[type="application/ld+json"]').allTextContents();
    const collection = data.map((json) => JSON.parse(json)).flat().find((item) => item["@type"] === "CollectionPage");
    // and to the chapter that is in Notion alone (e2e/new-rows.spec.ts)
    expect(collection.relatedLink).toEqual([ROW.channel, MUSIC.home, SHOP, "https://pots.denot-test.example/shop"]);
    // and so are assistants
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`- [Midori Note](${ROW.channel}): `);
    expect(llms).toContain(`- [Birdie Jung](${MUSIC.home}): `);
    expect(llms).toContain(`- [The Etsy shop](${SHOP}): `);
  });

  test("Midori Note's frame holds the film on its Art row's page: the still from this site, then YouTube's privacy-enhanced player once play is pressed", async ({ page }) => {
    const youtube: string[] = [];
    await page.context().route(/^https:\/\/([a-z0-9-]+\.)*(youtube\.com|youtube-nocookie\.com|ytimg\.com|youtu\.be|googlevideo\.com)\//, (route) => {
      youtube.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Player</title><p>YouTube player</p>" });
    });
    await page.goto("/art");
    const frame = chapter(page, "youtube").locator(".pg-mount");
    await expect(frame).toHaveAttribute("data-frame", /\w+/);
    // the code's film, pasted onto the row's page with a caption of hers: its still stays
    const play = frame.getByRole("button", { name: `Play ${ROW.caption} (plays from YouTube)` });
    await play.scrollIntoViewIfNeeded();
    const still = play.locator("img");
    await expect(still).toHaveAttribute("src", /%2Fart%2Fserendipity-stream\.jpg/);
    await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(chapter(page, "youtube").locator("figcaption")).toHaveText(ROW.caption);
    // hung at 16:9, and nothing asked of YouTube yet
    const box = (await frame.locator(".pg-video").boundingBox())!;
    expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);
    await page.waitForLoadState("networkidle");
    expect(youtube).toEqual([]);

    await risen(play);
    await play.click();
    const player = frame.locator("iframe");
    await expect(player).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/UqOwXgdIz-o?autoplay=1&rel=0");
    await expect(player).toHaveAttribute("title", ROW.caption);
    await expect(player).toBeFocused();
    await expect.poll(() => youtube.some((url) => url.startsWith("https://www.youtube-nocookie.com/embed/UqOwXgdIz-o"))).toBe(true);
    const playing = (await player.boundingBox())!;
    expect(Math.abs(playing.width - box.width)).toBeLessThan(2);
    expect(Math.abs(playing.height - box.height)).toBeLessThan(2);
  });

  test("Birdie Jung's tracks hang in frames of their own, as her Art row's page lists them: each cover from this site, then Bandcamp's player once play is pressed", async ({ page }) => {
    const bandcamp: string[] = [];
    await page.context().route(/^https:\/\/([a-z0-9-]+\.)*(bandcamp\.com|bcbits\.com)\//, (route) => {
      bandcamp.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Player</title><p>Bandcamp player</p>" });
    });
    await page.goto("/art");
    const music = chapter(page, "music");
    // her row's Description, then her page's paragraph between its links, which are frames and not links in her words
    await expect(music.locator(".pg-art-words .pg-body")).toHaveText([MUSIC.description, MUSIC.paragraph]);
    await expect(music.locator(".pg-art-words .pg-body a")).toHaveCount(0);
    // her page's tracks, in its order: a mention named as Bandcamp names it, less her name; her own words; a bookmark's caption
    await expect(music.locator(".pg-tracks figcaption")).toHaveText(["Tonight\u2019s a drum", "Night bus", "Static"]);
    const frames = music.locator(".pg-tracks .pg-mount");
    const woods = await frames.evaluateAll((els) => els.map((el) => el.getAttribute("data-frame")));
    expect(new Set(woods).size, woods.join()).toBe(3);
    expect(woods).not.toContain("oval");
    // no plate stands in for them
    await expect(music.locator(".pg-plate")).toHaveCount(0);

    // the two Bandcamp answered for: their covers from this site, and a play button each
    for (const [n, title] of [[0, "Tonight\u2019s a drum"], [1, "Night bus"]] as const) {
      const play = frames.nth(n).getByRole("button", { name: `Listen to ${title}` });
      // named by what it does, then the words on it: whose it is and where it plays from (WCAG 2.5.3)
      await expect(play).toHaveAccessibleName(new RegExp(`^Listen to ${title}\\s+Birdie Jung\\s+Plays from Bandcamp$`, "i"));
      await play.scrollIntoViewIfNeeded();
      const cover = play.locator(".pg-track-cover img");
      await expect(cover).toHaveAttribute("src", /^\/media\/[^/]+\/[a-z-]+\.jpg\?w=\d+$/);
      await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), title).toBe(true);
      await expect(play.locator(".pg-track-artist")).toHaveText("Birdie Jung");
      await expect(play.locator(".pg-track-from")).toHaveText("Plays from Bandcamp");
    }
    // the one Bandcamp could not give: a card with a drawn record, to the track in a new tab
    const card = frames.nth(2).getByRole("link", { name: /^Listen to Static on Bandcamp \(opens in a new tab\)\s+Birdie Jung\s+Plays from Bandcamp$/i });
    await expect(card).toHaveAttribute("href", `${BANDCAMP}/track/static`);
    await expect(card).toHaveAttribute("target", "_blank");
    await expect(card.locator("svg.pg-track-disc")).toHaveCount(1);
    // nothing asked of Bandcamp yet
    await page.waitForLoadState("networkidle");
    expect(bandcamp).toEqual([]);

    const box = (await frames.nth(0).locator(".pg-track").boundingBox())!;
    // its cover square, its words beneath on the frame's paper
    expect(box.height - box.width).toBeGreaterThan(100);
    await risen(frames.nth(0).getByRole("button"));
    await frames.nth(0).getByRole("button").click();
    const player = frames.nth(0).locator("iframe");
    await expect(player).toHaveAttribute("src", "https://bandcamp.com/EmbeddedPlayer/track=2024000002/size=large/bgcol=fbf3dc/linkcol=c4520a/tracklist=false/transparent=true/");
    await expect(player).toHaveAttribute("title", "Tonight\u2019s a drum");
    await expect(player).toBeFocused();
    await expect.poll(() => bandcamp.some((url) => url.startsWith("https://bandcamp.com/EmbeddedPlayer/track=2024000002/"))).toBe(true);
    // in the same box: nothing on the page moves
    const playing = (await player.boundingBox())!;
    expect(Math.abs(playing.width - box.width)).toBeLessThan(2);
    expect(Math.abs(playing.height - box.height)).toBeLessThan(2);
    // the others wait for their own press
    await expect(music.locator("iframe")).toHaveCount(1);
  });

  test("a song's words, as its page on Bandcamp gives them, open under its frame; an instrumental has none (WCAG 1.2.1)", async ({ page }) => {
    await page.goto("/art");
    const music = chapter(page, "music");
    const figures = music.locator(".pg-tracks figure");
    // Night bus is sung; Tonight's a drum is not, and Static's page could not be read
    await expect(figures.nth(0).locator("details")).toHaveCount(0);
    await expect(figures.nth(2).locator("details")).toHaveCount(0);
    const lyrics = figures.nth(1).locator("details.pg-track-lyrics");
    const opener = lyrics.locator("summary");
    // named by its words, then the track it is for
    await expect(opener).toHaveText("Lyrics");
    await expect(opener).toHaveAccessibleDescription("Night bus");
    await expect(lyrics.locator("p")).toHaveCount(2);
    await expect(lyrics.locator("p").first()).not.toBeVisible();
    await opener.scrollIntoViewIfNeeded();
    await opener.focus();
    await page.keyboard.press("Enter");
    // each verse its own paragraph, each line its own line
    await expect(lyrics.locator("p")).toHaveText(["Last bus home,the top deck to myself", "The city humsand I hum back"]);
    await expect(lyrics.locator("p").first().locator("br")).toHaveCount(1);
    await expect(lyrics.locator("p").first()).toBeVisible();
  });

  test("Birdie Jung's frames sit side by side on a wide screen, one above the next on a phone, each a size a cover reads at, nothing spilling", async ({ page }) => {
    for (const [width, height] of [[1440, 900], [1200, 800], [1024, 768], [900, 700], [768, 1024], [700, 900], [650, 900], [375, 812], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/art");
      const music = chapter(page, "music");
      await music.scrollIntoViewIfNeeded();
      const tracks = await music.locator(".pg-tracks .pg-track").evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect();
          return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right };
        }),
      );
      const mounts = await music.locator(".pg-tracks .pg-mount").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
      expect(tracks, `${width}`).toHaveLength(3);
      for (const [i, track] of tracks.entries()) {
        // a cover big enough to read and press, its words under it
        expect(track.width, `${width}: track ${i + 1}`).toBeGreaterThanOrEqual(Math.min(240, width - 125));
        expect(track.width, `${width}: track ${i + 1}`).toBeLessThanOrEqual(420);
        expect(Math.abs(track.height - track.width - 120), `${width}: track ${i + 1}`).toBeLessThan(2);
        expect(mounts[i], `${width}: frame ${i + 1}`).toBeLessThanOrEqual(width);
      }
      // two to a row from a tablet up, never three; one to a row on a phone
      if (width >= 700) {
        expect(Math.abs(tracks[0].y - tracks[1].y), `${width}`).toBeLessThan(120);
        expect(tracks[2].y, `${width}`).toBeGreaterThan(tracks[0].y + tracks[0].height);
      } else expect(tracks[1].y, `${width}`).toBeGreaterThan(tracks[0].y + tracks[0].height);
      // beside the chapter's words where there is room for them at that size, under them where not
      const words = (await music.locator(".pg-art-words").boundingBox())!;
      if (width >= 1200) expect(Math.abs(words.y + words.height / 2 - (tracks[0].y + tracks[0].height / 2)), `${width}`).toBeLessThan(400);
      else expect(tracks[0].y, `${width}`).toBeGreaterThan(words.y + words.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}`).toBe(true);
      expect(await wordsPastTheEdge(page), `${width}`).toEqual([]);
    }
  });

  test("sit as the chapters before them do: words beside the frame on a wide screen, the button flush with the words, nothing spilling on a phone", async ({ page }) => {
    for (const [width, height] of [[1440, 900], [375, 812], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/art");
      for (const id of ["youtube", "music", "etsy"]) {
        const section = chapter(page, id);
        await section.scrollIntoViewIfNeeded();
        const words = (await section.locator(".pg-art-words").boundingBox())!;
        // its frame, or its frames together
        const mount = (await section.locator(":scope > :last-child").boundingBox())!;
        const button = (await section.locator(".pg-art-place").boundingBox())!;
        const paragraph = (await section.locator(".pg-art-words .pg-body").first().boundingBox())!;
        if (width >= 900) {
          // the chapters alternate sides, counting whichever are on the page:
          // an odd one has its words on the left, an even one on the right
          const nth = await section.evaluate((el) => [...el.parentElement!.children].filter((c) => c.tagName === "SECTION").indexOf(el) + 1);
          if (nth % 2) expect(words.x + words.width, `${width} ${id}`).toBeLessThanOrEqual(mount.x);
          else expect(mount.x + mount.width, `${width} ${id}`).toBeLessThanOrEqual(words.x);
        }
        expect(Math.abs(button.x - paragraph.x), `${width} ${id}: flush`).toBeLessThan(6);
        expect(button.height, `${width} ${id}: a target a thumb can find`).toBeGreaterThanOrEqual(44);
        expect(button.x + button.width, `${width} ${id}`).toBeLessThanOrEqual(width);
        expect(mount.x + mount.width, `${width} ${id}`).toBeLessThanOrEqual(width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}`).toBe(true);
    }
  });
});

test.describe("the frames on the Art page", () => {
  test("hang every picture in a carved wooden frame of its own, each picture of a frame loaded", async ({ page }) => {
    const frames = new Map<string, number>();
    page.on("response", (response) => {
      const name = /\/frames\/(\w+)\.webp$/.exec(new URL(response.url()).pathname)?.[1];
      if (name) frames.set(name, response.status());
    });
    await page.goto("/art");
    const mounts = page.locator(".pg-mount");
    // the album (Notion's pictures, or else the code's drawings) and a chapter's picture, at least
    expect(await page.locator(".pg-gallery .pg-mount").count()).toBeGreaterThanOrEqual(3);
    expect(await mounts.count()).toBeGreaterThan(await page.locator(".pg-gallery .pg-mount").count());
    const hung = await mounts.evaluateAll((els) =>
      els.map((el) => {
        const style = getComputedStyle(el);
        return { frame: el.getAttribute("data-frame"), border: style.borderImageSource, background: style.backgroundImage };
      }),
    );
    for (const { frame, border, background } of hung) {
      // a rectangle hangs its carving as a border-image, the oval as its background
      expect(frame === "oval" ? background : border, `${frame}`).toContain(`/frames/${frame}.webp`);
    }
    // no two neighbours alike in the album
    const album = hung.slice(0, await page.locator(".pg-gallery .pg-mount").count()).map(({ frame }) => frame);
    album.slice(1).forEach((frame, i) => expect(frame, `picture ${i + 2}`).not.toBe(album[i]));
    // every frame's picture is served
    await expect.poll(() => [...new Set(hung.map(({ frame }) => frame))].every((frame) => frames.get(frame!) === 200)).toBe(true);
  });
});

/** Once the card's entrance has played: the buttons dealt in, the icons
 *  popped up. Its loops (the ring's turn, the glint) never finish, and the
 *  landscape behind it is not waited for. */
const entered = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          return target?.closest(".bio-card") && animation.effect?.getComputedTiming().iterations !== Infinity;
        })
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );

/** A visitor who has answered the cookie banner, so it covers nothing. */
const answered = (page: Page) =>
  page.addInitScript(() => {
    try {
      window.localStorage.setItem("analytics-consent", "false");
      window.localStorage.setItem("cookie-consent", "essential");
    } catch {}
  });

test.describe("the link-in-bio page on a phone", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true });

  const noSidewaysScroll = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test("is one column of big buttons, with the newest note and her profiles", async ({ page }) => {
    await page.goto("/links");
    await entered(page);
    expect(await noSidewaysScroll(page)).toBe(true);
    const buttons = page.locator(".bio-link");
    await expect(buttons.first()).toHaveText(/See my work/);
    await expect(buttons.nth(1)).toHaveText(/Latest Field Note/);
    await expect(buttons.nth(-2)).toHaveAttribute("href", "mailto:hello@denot.app");
    await expect(buttons.last()).toHaveAttribute("href", "/sponsor");
    await expect(buttons.last()).toHaveText(/Sponsor my work/);
    for (const box of await buttons.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThan(300);
    }
    for (const box of await page.locator(".bio-social a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator(".bio-social a")).toHaveCount(4);
    // No site nav or leaf pile here: this page is opened inside social apps.
    await expect(page.locator("nav.fixed")).toHaveCount(0);
  });

  test("stands in the landscape, which never takes a tap from a button", async ({ page }) => {
    await answered(page);
    const served = new Map<string, number>();
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (path.startsWith("/links/")) served.set(path, response.status());
    });
    await page.goto("/links");
    await entered(page);
    const scene = page.locator("[data-bio-scene]");
    await expect(scene).toHaveAttribute("aria-hidden", "true");
    await expect(scene.locator(".bio-layer")).toHaveCount(5);
    expect(await scene.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    // every layer's picture is served, and nothing of the scene sits over a button
    await expect.poll(() => ["back", "right", "ground-far", "ground-near", "left"].every((name) => served.get(`/links/${name}.webp`) === 200)).toBe(true);
    const button = page.locator(".bio-link").first();
    const box = (await button.boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest(".bio-link") !== null, [box.x + box.width / 2, box.y + box.height / 2]);
    expect(hit).toBe(true);
    // a press drops a ring of ink, which clears away
    await button.dispatchEvent("pointerdown", { clientX: box.x + 20, clientY: box.y + 10, pointerType: "touch", button: 0 });
    await expect(button.locator(".bio-ripple")).toHaveCount(1);
    await expect(button.locator(".bio-ripple")).toHaveCount(0, { timeout: 3000 });
  });

  test("the other new pages fit a phone too", async ({ page }) => {
    for (const path of ["/about", "/cv", "/work", "/art", "/sponsor"]) {
      await page.goto(path);
      expect(await noSidewaysScroll(page), path).toBe(true);
      // the page clips what spills sideways, so look for words cut off at its edge
      expect(await wordsPastTheEdge(page), path).toEqual([]);
    }
  });
});

test.describe("the nav", () => {
  // The four links sit at the page's centre: the logo and the season picker
  // and badge either side are in columns of equal width. Where the window is
  // too narrow for that, the links give way rather than run into the picker.
  const measure = (page: Page) =>
    page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const links = [...document.querySelectorAll(".nav-links a")];
      const first = box(links[0]);
      const last = box(links[links.length - 1]);
      const logo = box(document.querySelector("[data-nav-logo]")!);
      const right = box(document.querySelector(".nav-links")!.nextElementSibling!);
      return {
        off: (first.left + last.right) / 2 - document.documentElement.clientWidth / 2,
        clearOfLogo: first.left - logo.right,
        clearOfRight: right.left - last.right,
      };
    });

  for (const path of ["/", "/about"]) {
    test(`centres its links on ${path}, with room either side`, async ({ page }) => {
      for (const width of [1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const at = await measure(page);
        expect(Math.abs(at.off), `${width}px: off centre by`).toBeLessThanOrEqual(1);
        expect(at.clearOfLogo, `${width}px`).toBeGreaterThan(24);
        expect(at.clearOfRight, `${width}px`).toBeGreaterThan(24);
      }
      // too narrow to centre: the links give way, and still touch nothing
      await page.setViewportSize({ width: 768, height: 800 });
      await page.goto(path);
      const tight = await measure(page);
      expect(tight.clearOfLogo).toBeGreaterThanOrEqual(16);
      expect(tight.clearOfRight).toBeGreaterThanOrEqual(16);
    });
  }
});

test.describe("the link-in-bio page's landscape on a desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  /** How far each layer's picture is moved by the pointer, and its whole box by the scroll. */
  const layers = (page: Page) =>
    page.locator("[data-bio-scene] .bio-layer").evaluateAll((els) =>
      Object.fromEntries(
        els.map((el) => {
          const art = new DOMMatrix(getComputedStyle(el.querySelector(".bio-layer-art")!).transform);
          const box = new DOMMatrix(getComputedStyle(el).transform);
          return [(el as HTMLElement).dataset.layer!, { x: art.m41, y: art.m42, rise: box.m42, scale: box.a }];
        }),
      ),
    );

  test.beforeEach(({ page }) => answered(page));

  test("follows the mouse, the near tree swinging further than the far sky", async ({ page }) => {
    await page.goto("/links");
    await expect(page.locator("[data-bio-scene]")).toHaveAttribute("data-motion", "on");
    await page.mouse.move(640, 400);
    await page.mouse.move(1270, 790, { steps: 8 });
    await expect.poll(async () => (await layers(page)).left.x, { timeout: 5000 }).toBeLessThan(-15);
    const moved = await layers(page);
    expect(moved.back.x).toBeLessThan(0);
    expect(Math.abs(moved.left.x)).toBeGreaterThan(Math.abs(moved.back.x) * 4);
    expect(moved.left.y).toBeLessThan(moved.back.y);
  });

  test("walks into the picture as the page scrolls, near layers rising most", async ({ page }) => {
    await page.goto("/links");
    const top = await layers(page);
    expect(top.left.rise).toBeCloseTo(0, 0);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await layers(page)).left.rise).toBeLessThan(-40);
    const foot = await layers(page);
    expect(foot.back.rise).toBeLessThan(0);
    expect(foot.left.rise).toBeLessThan(foot["ground-far"].rise);
    expect(foot["ground-far"].rise).toBeLessThan(foot.back.rise);
    expect(foot["ground-far"].rise).toBeCloseTo(foot.right.rise, 1);
    expect(foot.left.scale).toBeGreaterThan(foot.back.scale);
  });

  test("leans a button towards the mouse and settles it flat again", async ({ page }) => {
    await page.goto("/links");
    const button = page.locator(".bio-link").nth(1);
    await button.scrollIntoViewIfNeeded();
    await entered(page);
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2, { steps: 4 });
    await expect.poll(() => button.evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--tilt")))).toBeGreaterThan(3);
    expect(await button.evaluate((el) => getComputedStyle(el).rotate)).not.toBe("none");
    await page.mouse.move(4, 4, { steps: 4 });
    await expect.poll(() => button.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--tilt"))).toBe("0deg");
  });
});

test.describe("the link-in-bio page with reduced motion", () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });

  test("is the still painting: nothing follows the mouse or the scroll, and nothing drifts", async ({ page }) => {
    await page.goto("/links");
    await hydrated(page);
    await page.mouse.move(1270, 790, { steps: 8 });
    await jumpBy(page, 1e6);
    await frames(page, 5);
    await expect(page.locator("[data-bio-scene]")).not.toHaveAttribute("data-motion", "on");
    const moved = await page.locator("[data-bio-scene] .bio-layer").evaluateAll((els) =>
      els.flatMap((el) => [getComputedStyle(el).transform, getComputedStyle(el.querySelector(".bio-layer-art")!).transform]),
    );
    expect(new Set(moved)).toEqual(new Set(["none"]));
    await expect(page.locator(".bio-drift")).toBeHidden();
    await expect(page.locator(".bio-link").first()).toBeVisible();
  });
});

test.describe("Denot's mark", { tag: "@smoke" }, () => {
  // The bookplate stamp as the favicon and home-screen icon (docs/brand.md).
  test("every page links the stamp's icons, and the site serves each one", async ({ request }) => {
    const html = await (await request.get("/about")).text();
    const links = [...html.matchAll(/<link [^>]*rel="(?:icon|apple-touch-icon|manifest)"[^>]*\/>/g)].map((m) => m[0]);
    const href = (rel: string, type?: string) =>
      links.find((link) => link.includes(`rel="${rel}"`) && (!type || link.includes(`type="${type}"`)))?.match(/href="([^"]+)"/)?.[1];
    // The SVG mark for browsers that take it; the .ico for the rest; the whole stamp for an iPhone.
    const svg = href("icon", "image/svg+xml");
    const ico = href("icon", "image/x-icon");
    const apple = href("apple-touch-icon");
    expect(svg).toMatch(/^\/icon\.svg/);
    expect(ico).toMatch(/^\/favicon\.ico/);
    expect(apple).toMatch(/^\/apple-icon\.png/);
    expect(links.find((link) => link.includes('rel="apple-touch-icon"'))).toContain('sizes="180x180"');
    // No .ico claiming every size, which Chrome would take over the SVG.
    expect(links.filter((link) => link.includes("favicon.ico") && link.includes('sizes="any"'))).toEqual([]);
    for (const [path, type] of [[svg, "image/svg+xml"], [ico, "image/x-icon"], [apple, "image/png"]] as const) {
      const response = await request.get(path!);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toContain(type);
    }
    expect(await (await request.get(svg!)).text()).toContain("<title>From the library of Denot · London</title>");

    const manifest = await request.get(href("manifest")!);
    expect(manifest.status()).toBe(200);
    const made = await manifest.json();
    expect(made).toMatchObject({ name: "Denot", display: "browser" });
    expect(made.icons.map((icon: { purpose: string }) => icon.purpose)).toEqual(["any", "any", "maskable"]);
    for (const icon of made.icons as { src: string }[]) {
      const response = await request.get(icon.src);
      expect(response.status(), icon.src).toBe(200);
      expect(response.headers()["content-type"], icon.src).toContain("image/png");
    }
  });

  test("the logo files, and the repo's card, are there to download", async ({ request }) => {
    const TYPES = { svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg" } as Record<string, string>;
    for (const name of ["denot-stamp.svg", "denot-stamp-inked.svg", "denot-stamp-reversed.svg", "denot-stamp.png", "denot-stamp-inked.png", "denot-stamp-reversed.png", "denot-stamp-avatar.png", "denot-social-preview.jpg"]) {
      const response = await request.get(`/brand/${name}`);
      expect(response.status(), name).toBe(200);
      expect(response.headers()["content-type"], name).toContain(TYPES[name.split(".").pop()!]);
    }
  });
});

test.describe("with JavaScript off", { tag: "@smoke" }, () => {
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

/** Google's font hosts: the stylesheet API and the files it points to. */
const GOOGLE_FONTS = /^fonts\.(googleapis|gstatic)\.com$/;

test.describe("the fonts", { tag: "@smoke" }, () => {
  // src/app/fonts.ts: next/font fetches them at build time and the site serves them
  test("come from the site itself: no page asks Google for anything", async ({ page, request }) => {
    const requests: URL[] = [];
    page.on("request", (req) => requests.push(new URL(req.url())));
    for (const path of ["/", "/about", "/field-notes"]) {
      const html = await (await request.get(path)).text();
      expect(html.match(/https?:\/\/fonts\.(googleapis|gstatic)\.com[^"'\s)]*/g) ?? [], path).toEqual([]);
      // the faces every page opens with are preloaded from the site
      expect(html, path).toMatch(/<link rel="preload" href="\/_next\/static\/media\/[^"]+\.woff2" as="font"/);

      requests.length = 0;
      await page.goto(path);
      const families = await page.evaluate(async () => {
        await document.fonts.ready;
        return [...new Set([...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family))];
      });
      expect(families, path).toEqual(expect.arrayContaining(["Fraunces", "Ysabeau Office"]));
      expect(requests.filter((url) => GOOGLE_FONTS.test(url.hostname)).map(String), path).toEqual([]);
      const files = requests.filter((url) => /\.woff2$/.test(url.pathname));
      expect(files.length, path).toBeGreaterThan(0);
      for (const file of files) expect(`${file.origin}${file.pathname}`, path).toMatch(new RegExp(`^${new URL(page.url()).origin}/_next/static/media/`));
    }
  });

  test("keep Fraunces's optical size, weights and italic, and leave out its softness", async ({ page }) => {
    await page.goto("/about");
    const specimen = (id: string, css: string) =>
      page.evaluate(
        ([id, css]) => {
          const p = document.createElement("p");
          p.id = id;
          p.dataset.specimen = "";
          p.textContent = "Hamburgefonstiv Denot";
          p.style.cssText = `position:fixed;left:0;top:0;z-index:9999;margin:0;background:#fff;color:#000;font:400 48px/1.2 var(--font-display);letter-spacing:0;${css}`;
          document.body.append(p);
        },
        [id, css],
      );
    await specimen("soft0", 'font-variation-settings: "SOFT" 0');
    await specimen("soft100", 'font-variation-settings: "SOFT" 100');
    await specimen("opsz9", 'font-optical-sizing: none; font-variation-settings: "opsz" 9');
    await specimen("opsz144", 'font-optical-sizing: none; font-variation-settings: "opsz" 144');
    await specimen("light", "font-weight: 300");
    await specimen("black", "font-weight: 900");
    await specimen("italic", "font-style: italic");
    const width = (id: string) =>
      page.evaluate(async (id) => {
        await document.fonts.ready;
        const range = document.createRange();
        range.selectNodeContents(document.getElementById(id)!);
        return range.getBoundingClientRect().width;
      }, id);
    const look = async (id: string) => {
      await page.evaluate((id) => document.querySelectorAll<HTMLElement>("[data-specimen]").forEach((p) => (p.style.visibility = p.id === id ? "visible" : "hidden")), id);
      return page.locator(`#${id}`).screenshot({ animations: "disabled" });
    };

    // the hero title's flight sets "opsz" (src/components/home/TitleFlight.tsx): small sizes are drawn wider
    expect(await width("opsz9")).toBeGreaterThan((await width("opsz144")) * 1.1);
    // softness is not shipped (fonts.ts): nothing sets it, and its files weigh twice as much
    expect((await look("soft0")).equals(await look("soft100"))).toBe(true);
    expect(await width("black")).toBeGreaterThan((await width("light")) * 1.05);
    expect(await page.evaluate(() => document.fonts.check('italic 400 48px "Fraunces"'))).toBe(true);
    expect(
      await page.evaluate(() => [...document.fonts].some((face) => face.family === "Fraunces" && face.style === "italic" && face.status === "loaded")),
    ).toBe(true);
  });
});

test.describe("the phone menu", () => {
  // One sheet with the bar, from the bar to the foot of the screen, laid out
  // as a book's contents page, over a page that holds still beneath it
  // (Nav.tsx, src/lib/motion/page-hold.ts).
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  const sheet = (page: Page) => page.locator("#nav-menu");
  const openMenu = (page: Page) => page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
  const close = (page: Page) => page.getByRole("button", { name: "Close menu" });
  const picker = (page: Page) => page.locator('nav [data-season-controls="nav"]');

  test.beforeEach(async ({ page }) => {
    // a returning visitor: no bookmark, no invite, and they have answered the cookie pop-up
    await page.addInitScript(() => {
      try {
        if (!sessionStorage.getItem("menu-test-seeded")) {
          localStorage.setItem("denot-season-asked", "1");
          localStorage.setItem("denot-season-invited", "3");
          localStorage.setItem("analytics-consent", "false");
          localStorage.setItem("cookie-consent", "essential");
          sessionStorage.setItem("menu-test-seeded", "1");
        }
      } catch {}
    });
  });

  test("is one sheet with the bar, filling the screen, a contents page of the four chapters", async ({ page }) => {
    await page.goto("/about");
    await openMenu(page);
    await expect(sheet(page)).toBeVisible();
    const look = await page.evaluate(() => {
      const nav = document.querySelector("nav")!;
      const menu = document.getElementById("nav-menu")!;
      const bar = nav.firstElementChild!.getBoundingClientRect();
      const box = menu.getBoundingClientRect();
      return {
        barPaper: getComputedStyle(nav).backgroundColor,
        barShadow: getComputedStyle(nav).boxShadow,
        sheetPaper: getComputedStyle(menu).backgroundColor,
        barBottom: bar.bottom,
        top: box.top,
        bottom: box.bottom,
        left: box.left,
        right: box.right,
        // the page's width, less any room kept for a scroll bar
        page: document.documentElement.clientWidth,
      };
    });
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector("nav")!).backgroundColor)).toBe(look.sheetPaper);
    expect(look.barShadow).toBe("none");
    expect(look.top).toBe(look.barBottom);
    expect([look.left, look.right, look.bottom]).toEqual([0, look.page, 844]);
    expect(look.page).toBeGreaterThanOrEqual(375);

    await expect(sheet(page).getByRole("heading", { name: DEFAULT_COPY["nav.menu.contents"] })).toBeVisible();
    const chapters = sheet(page).locator("ol > li > a");
    await expect(chapters).toHaveText(["Intro", "Work", "About", "Field Notes"]);
    // numbered in roman, the number drawn and not read out
    const numbers = await chapters.evaluateAll((links) => links.map((a) => getComputedStyle(a, "::before").content));
    expect(numbers.map((n) => n.replace(/\s*\/\s*""$/, ""))).toEqual(Array(4).fill("counter(chapter, upper-roman)"));
    await expect(chapters.nth(2)).toHaveAttribute("aria-current", "page");
    // big enough to read and to tap
    for (const box of await chapters.evaluateAll((links) => links.map((a) => a.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(56);
    expect(Number.parseFloat(await chapters.first().locator(".nav-menu-title").evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(28);

    // Labelled as the site labels its sections, a fleuron before the words; no swash.
    await expect(sheet(page).locator(".nav-menu-head > .orn-fleuron")).toHaveCount(1);
    await expect(sheet(page).locator(".orn-flourish")).toHaveCount(0);
    // The season picker is not on the sheet: it stays in the bar above it.
    await expect(sheet(page).locator("[data-season-controls]")).toHaveCount(0);
    await expect(page.locator('nav [data-season-controls="nav"]')).toBeVisible();
  });

  test("keeps the season picker in the middle of the bar, one glyph, clear of the logo and the menu button, a thumb's target", async ({ page }) => {
    // a tall phone, an everyday one, the smallest still in use, and one held sideways
    for (const [width, height] of [
      [390, 844],
      [375, 667],
      [320, 568],
      [740, 360],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/about");
      const size = `${width}x${height}`;
      await expect(picker(page), size).toBeVisible();
      const at = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const drawn = (el: Element) => el.getClientRects().length > 0;
        return {
          bar: box("nav > div"),
          logo: box("[data-nav-logo]"),
          picker: box('[data-season-controls="nav"] .season-picker'),
          button: box(".nav-menu-button"),
          lines: box(".nav-menu-button > span"),
          turn: box('[data-season-controls="nav"] .season-turn'),
          dots: box('[data-season-controls="nav"] .season-dots'),
          radiosDrawn: [...document.querySelectorAll('[data-season-controls="nav"] input')].filter(drawn).length,
          scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      const middle = (b: { top: number; height: number }) => b.top + b.height / 2;
      // in the bar, on its middle line with the menu button
      expect(at.picker.top, size).toBeGreaterThanOrEqual(at.bar.top);
      expect(at.picker.bottom, size).toBeLessThanOrEqual(at.bar.bottom);
      expect(Math.abs(middle(at.picker) - middle(at.button)), size).toBeLessThanOrEqual(1);
      // in the very middle of the screen, on the narrowest phone too
      expect(Math.abs(at.picker.left + at.picker.width / 2 - width / 2), size).toBeLessThanOrEqual(1);
      // clear of the logo and of the menu button's lines, and nothing wider than the page
      expect(at.picker.left - at.logo.right, size).toBeGreaterThanOrEqual(16);
      expect(at.lines.left - at.picker.right, size).toBeGreaterThanOrEqual(16);
      expect(at.scroll, size).toBe(0);
      // one glyph, a round target a thumb can find, the four radios not drawn
      expect(at.radiosDrawn, size).toBe(0);
      expect([at.turn.width, at.turn.height], size).toEqual([44, 44]);
      // its dots under it, still in the bar
      expect(at.dots.top, size).toBeGreaterThanOrEqual(at.turn.bottom);
      expect(at.dots.bottom, size).toBeLessThanOrEqual(at.bar.bottom);
    }

    // Tapped through to a season, it changes, with the menu closed...
    await pick(page, "Winter");
    await expect(page.locator("html")).toHaveAttribute("data-season", "winter");
    // ...and with it open: the picker stays in the bar over the sheet, and
    // choosing a season leaves the menu open, so the change can be seen
    await openMenu(page);
    await expect(sheet(page)).toBeVisible();
    await expect(picker(page)).toBeVisible();
    await pick(page, "Spring");
    await expect(page.locator("html")).toHaveAttribute("data-season", "spring");
    await expect(sheet(page)).toBeVisible();
  });

  test("sets everything to the left, in line with the logo, a floral sprig in each corner and nothing touching them", async ({ page }) => {
    // a tall phone, an everyday one, and the smallest still in use
    for (const [width, height] of [
      [390, 844],
      [375, 667],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/about");
      await openMenu(page);
      await expect(sheet(page).locator("li").last()).toHaveCSS("opacity", "1");
      const at = await page.evaluate(() => {
        const menu = document.getElementById("nav-menu")!;
        const sheetBox = menu.getBoundingClientRect();
        const box = (el: Element) => el.getBoundingClientRect();
        const $ = (selector: string) => menu.querySelector(selector)!;
        const corners = [...menu.querySelectorAll(".nav-menu-corner")].map((el) => ({ name: el.className, ...box(el).toJSON() }));
        const parts = {
          heading: $("h2"),
          chapters: $("ol"),
        };
        const touching = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const left = (el: Element) => Math.round(box(el).left);
        return {
          logo: left(document.querySelector("[data-nav-logo]")!),
          // every part, and every chapter's number, starts at the one left edge
          lefts: [...Object.values(parts), ...menu.querySelectorAll("ol a")].map(left),
          // and every chapter's title at a second one, past the numbers
          titles: [...menu.querySelectorAll(".nav-menu-title")].map(left),
          corners: corners.map(({ name, left, top, right, bottom }) => ({
            name: name.replace("nav-menu-corner ", ""),
            left: Math.round(left - sheetBox.left),
            top: Math.round(top - sheetBox.top),
            right: Math.round(sheetBox.right - right),
            bottom: Math.round(sheetBox.bottom - bottom),
            painted: getComputedStyle(document.querySelector(`.${name.split(" ")[1]}`)!).maskImage.includes("svg"),
          })),
          touching: corners.flatMap((corner) =>
            Object.entries(parts)
              .filter(([, el]) => touching(box(el), DOMRect.fromRect(corner)))
              .map(([part]) => `${corner.name} on ${part}`),
          ),
          // Contents's rules: the solid one under its label, the dotted one closing each chapter
          rules: [getComputedStyle($("ol")).borderTop, getComputedStyle($("ol li")).borderBottom],
          // the whole page on screen without scrolling the sheet
          scrolls: menu.scrollHeight - menu.clientHeight,
          // the paper running on below the sheet, out of sight
          paper: getComputedStyle(menu).backgroundColor,
          under: getComputedStyle(menu).boxShadow,
        };
      });
      const size = `${width}x${height}`;
      expect(at.lefts, size).toEqual(Array(2 + 4).fill(at.logo));
      expect(new Set(at.titles).size, size).toBe(1);
      expect(at.titles[0], size).toBeGreaterThan(at.logo + 24);
      expect(at.corners.map((c) => c.name), size).toEqual(["nav-menu-corner-tl", "nav-menu-corner-tr", "nav-menu-corner-br", "nav-menu-corner-bl"]);
      const [tl, tr, br, bl] = at.corners;
      for (const [corner, x, y] of [
        [tl, tl.left, tl.top],
        [tr, tr.right, tr.top],
        [br, br.right, br.bottom],
        [bl, bl.left, bl.bottom],
      ] as const) {
        expect(corner.painted, `${size} ${corner.name}`).toBe(true);
        expect([x, y], `${size} ${corner.name}`).toEqual([10, 10]);
      }
      expect(at.touching, size).toEqual([]);
      expect(at.rules[0], size).toMatch(/^1(\.5)?px solid /);
      expect(at.rules[1], size).toMatch(/^1(\.5)?px dotted /);
      expect(at.scrolls, size).toBe(0);
      const [, offset] = at.under.match(/\) 0px (\d+(?:\.\d+)?)px 0px/) ?? [];
      expect(at.under.startsWith(at.paper), size).toBe(true);
      expect(Number(offset), size).toBeGreaterThanOrEqual(height / 2 - 1);
      await page.keyboard.press("Escape");
    }
  });

  test("holds the page still and out of reach beneath it, and gives it back where it was", async ({ page }) => {
    await page.goto("/about");
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
    await openMenu(page);
    await expect(page.locator("html")).toHaveAttribute("data-menu", "open");
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    await expect(page.locator("main ~ footer, body > footer").first()).toHaveAttribute("inert", "");
    // a swipe or a wheel over the sheet does not move the page
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 800);
    await frames(page, 3);
    expect(await scrollRest(page)).toBe(600);

    await close(page).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-menu");
    await expect(page.locator("main")).not.toHaveAttribute("inert");
    expect(await page.evaluate(() => window.scrollY)).toBe(600);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(600);
  });

  test("closes with Escape, handing the keyboard back to its button", async ({ page }) => {
    await page.goto("/about");
    await openMenu(page);
    await expect(sheet(page)).toBeVisible();
    // Tab goes from the button into the menu, never behind it
    await close(page).focus();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("#nav-menu"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test("waits for the cookie pop-up to be answered rather than lie under it", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("analytics-consent");
      localStorage.removeItem("cookie-consent");
    });
    await page.goto("/about");
    await expect(banner(page)).toBeVisible({ timeout: 15_000 });
    await openMenu(page);
    await expect(banner(page)).toBeHidden();
    await close(page).click();
    await expect(banner(page)).toBeVisible();
  });

  test("on the home page has the logo in the bar, and Intro takes the reader there", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-title", "resting", { timeout: 15_000 });
    await expect(page.locator("[data-nav-logo]")).toBeHidden();
    await openMenu(page);
    await expect(page.locator("[data-nav-logo]")).toBeVisible();
    await sheet(page).getByRole("link", { name: "Intro" }).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/#intro$/);
    await expect(page.locator("#intro")).toBeInViewport();
    await expect(page.locator("html")).not.toHaveAttribute("data-menu");
  });

  test("closes when the window grows wide enough for the desktop nav", async ({ page }) => {
    await page.goto("/about");
    await openMenu(page);
    await expect(sheet(page)).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-menu");
    await expect(page.locator("main")).not.toHaveAttribute("inert");
  });

  test("on a phone held sideways, scrolls within itself to its last chapter", async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto("/about");
    await openMenu(page);
    const last = sheet(page).getByRole("link", { name: "Field Notes" });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    // the bar, and its season picker, stay put above the sheet
    await expect(page.locator('nav [data-season-controls="nav"]')).toBeInViewport();
  });
});

/**
 * Every background picture on a phone, on every page and in every season with
 * Festive on, is drawn no bigger than it is: at most one CSS pixel for each of
 * its own pixels, so sized to the screen at most, never stretched over a
 * section several screens tall. The "How we work" band's picture once covered
 * the whole band, drawn about twice its size (six times on a phone's screen),
 * and looked low resolution.
 */
test.describe("background pictures on a phone", () => {
  const ROUTES = ["/", "/about", "/cv", "/work", "/work/deadgoodclub", "/field-notes", "/field-notes/haunting-the-grid", "/links", "/art", "/sponsor", "/privacy", "/terms"];

  for (const season of ["autumn", "winter", "spring", "summer"]) {
    test(`are never stretched, in ${season}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
      await context.addInitScript((chosen) => {
        try {
          window.localStorage.setItem("analytics-consent", "false");
          window.localStorage.setItem("cookie-consent", "essential");
          window.localStorage.setItem("denot-season-asked", "1");
          // the seasons on, and this season previewed in the tab: it holds
          // for the visit, whatever the date (docs/seasons.md)
          window.localStorage.setItem("denot-season", "follow");
          window.sessionStorage.setItem("denot-season-preview", chosen);
          window.localStorage.setItem("denot-decorations", "on");
        } catch {}
      }, season);
      const page = await context.newPage();
      const stretched: string[] = [];
      let measured = 0;
      for (const path of ROUTES) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-season", season);
        const found = await page.evaluate(async () => {
          const sizes = new Map<string, Promise<[number, number] | null>>();
          const sizeOf = (src: string) => {
            if (!sizes.has(src)) {
              sizes.set(src, new Promise((done) => {
                const picture = new Image();
                picture.onload = () => done([picture.naturalWidth, picture.naturalHeight]);
                picture.onerror = () => done(null);
                picture.src = src;
              }));
            }
            return sizes.get(src)!;
          };
          const length = (value: string, whole: number) => (value.endsWith("%") ? (parseFloat(value) / 100) * whole : parseFloat(value));
          const out: { where: string; src: string; scale: number }[] = [];
          for (const el of document.querySelectorAll("*")) {
            const style = getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden") continue;
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) continue;
            const srcs = [...style.backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]).filter((src) => !src.startsWith("data:"));
            const fits = style.backgroundSize.split(",").map((fit) => fit.trim());
            for (const [i, src] of srcs.entries()) {
              const own = await sizeOf(src);
              if (!own) continue;
              const fit = fits[i] ?? fits[0];
              const [w, h] = fit.split(" ");
              const scale =
                fit === "cover" ? Math.max(box.width / own[0], box.height / own[1])
                : fit === "contain" ? Math.min(box.width / own[0], box.height / own[1])
                : w === "auto" && (h ?? "auto") === "auto" ? 1
                : w === "auto" ? length(h, box.height) / own[1]
                : length(w, box.width) / own[0];
              const where = el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/)[0]}`;
              out.push({ where, src: decodeURIComponent(src.replace(location.origin, "")), scale });
            }
          }
          return out;
        });
        measured += found.length;
        for (const { where, src, scale } of found) {
          if (scale > 1.01) stretched.push(`${path}: ${where} draws ${src} at ${scale.toFixed(2)} times its size`);
        }
      }
      // the landscapes, at least, were measured
      expect(measured).toBeGreaterThan(5);
      expect(stretched).toEqual([]);
      await context.close();
    });
  }
});
