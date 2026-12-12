import { expect, test } from "@playwright/test";

import { AnalyticsRecorder, acceptAll } from "./support/analytics";
import { STAND_IN_REVALIDATION_SECRET } from "./support/revalidation";
import { animationsDone, risen } from "./support/settle";
import { returning } from "./support/visitor";

/** The stand-in's `field-notes.intro` Site Copy row (FAKE_INTRO in
 *  e2e/support/fake-notion-data.mts, which runs as an ES module of its own). */
const FAKE_INTRO = "Field-tested notes from the Denot workshop, written in Notion.";

/**
 * Field Notes against a production build reading the stand-in Notion
 * (e2e/support/fake-notion.mts): four live notes, a draft, two scheduled
 * notes, an author, and Field Notes' own words in Site Copy.
 */

test.describe("Field Notes", { tag: "@smoke" }, () => {
  test("the index shows the live notes, featured first, with Notion's intro", async ({ page }) => {
    await page.goto("/field-notes");
    await expect(page.getByRole("heading", { level: 1, name: "Field Notes" })).toBeVisible();
    await expect(page.getByText(FAKE_INTRO)).toBeVisible();
    const titles = await page.locator(".fn-card-title").allTextContents();
    expect(titles).toEqual(["Haunting the grid", "Notes on the merge game", "Small spells in CSS", "Making complex training easier to navigate and manage"]);
    // a draft, a note dated 2099 and a page that is not a note never show
    await expect(page.getByText("Unfinished thoughts")).toHaveCount(0);
    await expect(page.getByText("From the future")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Process\s*2/ })).toHaveAttribute("href", "/field-notes/tag/process");
    await expect(page).toHaveTitle("Field Notes · Denot");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://denot.app/field-notes");
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", /\/field-notes\/rss\.xml$/);
  });

  test("the index's tags sit in one row beside the RSS link, not a column", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/field-notes");
    // measured in the site's own type, once the header has come in: it
    // slides up as the page opens, and both are read in the same moment
    await page.evaluate(() => document.fonts.ready);
    await animationsDone(page.locator(".fn-header-foot"));
    const tags = page.locator(".fn-tag-row .fn-tag-link");
    const tops = await tags.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tops.length).toBeGreaterThan(1);
    expect(new Set(tops).size, "lines of tags").toBe(1);
    // no rule under them (the byline's, once caught by a broken selector)
    await expect(page.locator(".fn-tag-row ul")).toHaveCSS("border-bottom-width", "0px");
    const off = await page.evaluate(() => {
      const [rss, first] = [".fn-rss", ".fn-tag-row .fn-tag-link"].map((at) => document.querySelector(at)!.getBoundingClientRect());
      return rss.y + rss.height / 2 - (first.y + first.height / 2);
    });
    expect(Math.abs(off), "the RSS link's middle from the first tag's").toBeLessThan(6);
    // pointed at, a tag takes the pumpkin of the site's links, not a dark pill
    const ink = await tags.first().evaluate((el) => getComputedStyle(el).backgroundColor);
    await tags.first().hover();
    await expect(tags.first()).toHaveCSS("background-color", ink);
  });

  test("a card opens its note, drawn from Notion's blocks", async ({ page }) => {
    await returning(page);
    await page.goto("/field-notes");
    const card = page.getByRole("link", { name: /Haunting the grid/ });
    await risen(card);
    await card.click();
    await expect(page).toHaveURL(/\/field-notes\/haunting-the-grid$/);
    await expect(page.getByRole("heading", { level: 1, name: "Haunting the grid" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Why a grid at all" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Contents" }).getByRole("link")).toHaveText(["Why a grid at all", "The checklist", "In pictures"]);
    await expect(page.getByRole("img", { name: "A pencil grid on parchment under a crescent moon" })).toBeVisible();
    await expect(page.getByText("31 October 2026")).toBeVisible();
    await expect(page.locator(".fn-author")).toContainText("Product Experience & Web Designer");
    // Come by a link, the note's head can arrive a moment after its words, the
    // index's canonical and og:type still beside its own: one each, then read.
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://denot.app/field-notes/haunting-the-grid");
    await expect(page.locator('meta[property="og:type"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join("")).toContain('"@type":"BlogPosting"');
  });

  test("a note draws its own share card: its title on the site's paper, and none for a note not yet out", async ({ request }) => {
    const card = await request.get("/field-notes/haunting-the-grid/share-card");
    expect(card.status()).toBe(200);
    expect(card.headers()["content-type"]).toBe("image/png");
    expect((await card.body()).subarray(1, 4).toString()).toBe("PNG");
    expect((await request.get("/field-notes/no-such-note/share-card")).status()).toBe(404);
  });

  test("a toggle opens, and a video loads nothing until played", async ({ page }) => {
    const youtube: string[] = [];
    page.on("request", (r) => {
      if (/youtube/.test(new URL(r.url()).hostname)) youtube.push(r.url());
    });
    await page.route(/youtube-nocookie\.com/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<p>player</p>" }));
    await returning(page);
    await page.goto("/field-notes/haunting-the-grid");
    const toggle = page.getByText("The maths, if you want it");
    await risen(toggle);
    await toggle.click();
    await expect(page.locator("details.n-toggle math").first()).toBeVisible();
    expect(youtube).toEqual([]);
    const play = page.getByRole("button", { name: /Play video/ });
    await risen(play);
    await play.click();
    await expect(page.locator("iframe[src*='youtube-nocookie.com/embed/dQw4w9WgXcQ']")).toBeVisible();
  });

  test("pictures come from the site, resized, never from Notion's file host", async ({ page, request }) => {
    const hosts = new Set<string>();
    page.on("request", (r) => hosts.add(new URL(r.url()).host));
    await page.goto("/field-notes/haunting-the-grid");
    const cover = page.locator(".fn-cover img");
    await expect(cover).toHaveJSProperty("complete", true);
    expect(await cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect([...hosts].some((h) => h.includes("3199"))).toBe(false);

    const src = (await cover.getAttribute("src"))!;
    const res = await request.get(src);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/webp");
    expect(res.headers()["cache-control"]).toContain("immutable");
    // the same address with its signature changed is refused
    const forged = src.replace(/\.([\w-]+)\//, ".AAAAAAAAAAAAAAAAAAAAAA/");
    expect((await request.get(forged)).status()).toBe(404);
  });

  test("a film uploaded to a note plays with the captions put after it, in the languages their names say (WCAG 1.2.2)", async ({ page, request }) => {
    await returning(page);
    await page.goto("/field-notes/haunting-the-grid");
    const film = page.locator("video.n-media");
    await expect(film).toHaveCount(1);
    const tracks = film.locator("track");
    await expect(tracks).toHaveCount(2);
    await expect(tracks.nth(0)).toHaveAttribute("srclang", "en");
    await expect(tracks.nth(0)).toHaveAttribute("label", "English");
    await expect(tracks.nth(1)).toHaveAttribute("srclang", "fr");
    await expect(tracks.nth(1)).toHaveAttribute("label", "Fran\u00e7ais, sous-titres");
    // the caption files are the film's, not downloads on the page
    await expect(page.locator(".n-file", { hasText: "grid-film" })).toHaveCount(0);
    // the store called them downloads; the site sends them as WebVTT, or a
    // browser told not to guess would show none
    const res = await request.get((await tracks.nth(0).getAttribute("src"))!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("text/vtt");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    // and the browser reads them: the first is on, its words ready to show
    await film.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        film.evaluate((video: HTMLVideoElement) => {
          const [first, second] = [...video.textTracks];
          return { on: first?.mode, cue: (first?.cues?.[0] as VTTCue | undefined)?.text ?? null, other: second?.mode };
        }),
      )
      .toEqual({ on: "showing", cue: "First the margins.", other: "disabled" });
  });

  test("each page fetches the one picture it opens on first, and no more than one", async ({ page }) => {
    for (const [path, lead] of [
      ["/field-notes", ".fn-card-feature .fn-card-cover img"],
      ["/field-notes/haunting-the-grid", ".fn-cover img"],
      ["/field-notes/tag/process", ".fn-card-cover img"],
    ] as const) {
      await page.goto(path);
      await expect(page.locator('img[fetchpriority="high"]'), path).toHaveCount(1);
      await expect(page.locator(lead).first(), path).toHaveAttribute("fetchpriority", "high");
      await expect(page.locator(lead).first(), path).toHaveAttribute("loading", "eager");
      const lazy = await page.locator('img:not([fetchpriority="high"])').evaluateAll((imgs) => imgs.filter((i) => i.getAttribute("src")?.startsWith("/media/")).map((i) => i.getAttribute("loading")));
      expect(lazy.every((l) => l === "lazy"), path).toBe(true);
    }
    // a note without a cover opens on no picture at all
    await page.goto("/field-notes/small-spells");
    await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(0);
  });

  test("a picture from Notion comes with its own policy, which runs nothing, and only that one", async ({ request }) => {
    const html = await (await request.get("/field-notes/haunting-the-grid")).text();
    const src = html.match(/src="(\/media\/[^"]+)"/)?.[1].replaceAll("&amp;", "&");
    expect(src, "a picture from Notion on the note").toBeTruthy();
    const file = await request.get(src!);
    expect(file.status()).toBe(200);
    // two policies sent together hold only where the host keeps both (next.config.ts)
    const policies = file.headersArray().filter((h) => h.name.toLowerCase() === "content-security-policy").map((h) => h.value);
    expect(policies).toHaveLength(1);
    expect(policies[0]).toMatch(/\bsandbox\b/);
    expect(policies[0]).toContain("default-src 'none'");
  });

  test("a picture in a note keeps its place before it arrives, at its file's shape", async ({ page }) => {
    // the picture held back at the door until its box has been measured
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/media\/[^/]+\/image\?w=/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/field-notes/haunting-the-grid", { waitUntil: "domcontentloaded" });
    const img = page.getByRole("img", { name: "A pencil grid on parchment under a crescent moon" });
    await img.scrollIntoViewIfNeeded();
    const box = () => img.evaluate((el: HTMLImageElement) => ({ complete: el.complete && el.naturalWidth > 0, height: el.getBoundingClientRect().height, width: Number(el.getAttribute("width")), tall: Number(el.getAttribute("height")), natural: el.naturalWidth / (el.naturalHeight || 1) }));
    const waiting = await box();
    expect(waiting.complete).toBe(false);
    expect(waiting.width).toBeGreaterThan(0);
    // its box is already as tall as the picture will be, not a line high
    expect(waiting.height).toBeGreaterThan(100);

    release();
    await expect.poll(async () => (await box()).complete).toBe(true);
    const arrived = await box();
    // the size the page was told is the file's own
    expect(arrived.natural).toBeCloseTo(waiting.width / waiting.tall, 2);
    // and nothing moved when it came
    expect(Math.abs(arrived.height - waiting.height)).toBeLessThan(1);
  });

  test("a film uploaded to a note holds a film's shape before it knows its own", async ({ page }) => {
    // the film's file never answered, so the browser cannot know its shape
    await page.route("**/media/**", (route) => (route.request().resourceType() === "media" ? undefined : route.continue()));
    await page.goto("/field-notes/haunting-the-grid", { waitUntil: "domcontentloaded" });
    const film = page.locator("video.n-media");
    await film.scrollIntoViewIfNeeded();
    const box = await film.evaluate((video: HTMLVideoElement) => ({ known: video.videoWidth > 0, ratio: video.getBoundingClientRect().width / video.getBoundingClientRect().height }));
    expect(box.known).toBe(false);
    expect(box.ratio).toBeCloseTo(16 / 9, 1);
  });

    test("a tag page lists the notes under it", async ({ page }) => {
    await page.goto("/field-notes/tag/process");
    await expect(page.getByRole("heading", { level: 1, name: "Process" })).toBeVisible();
    expect(await page.locator(".fn-card-title").allTextContents()).toEqual(["Notes on the merge game", "Haunting the grid"]);
    expect((await page.goto("/field-notes/tag/nothing"))?.status()).toBe(404);
    // the site's own page, in its own words, with a way on
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Read Field Notes" })).toHaveAttribute("href", "/field-notes");
  });

  test("a scheduled note, a draft, and a page that is not a note are not found", async ({ page }) => {
    for (const slug of ["from-the-future", "awareness-to-ambassadorship-connected-learning-journey", "unfinished-thoughts", "about"]) {
      expect((await page.goto(`/field-notes/${slug}`))?.status(), slug).toBe(404);
    }
  });

  test("the feed and the sitemap list the notes", async ({ request }) => {
    const rss = await request.get("/field-notes/rss.xml");
    expect(rss.headers()["content-type"]).toContain("application/rss+xml");
    const xml = await rss.text();
    expect(xml.match(/<item>/g)).toHaveLength(4);
    expect(xml).toContain("<link>https://denot.app/field-notes/haunting-the-grid</link>");
    expect(xml).not.toContain("From the future");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of ["/", "/privacy", "/terms", "/field-notes", "/field-notes/small-spells", "/field-notes/tag/design"]) {
      expect(sitemap, path).toContain(`<loc>https://denot.app${path}</loc>`);
    }
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/");
  });

  test("the revalidation route refuses a stranger and accepts the secret", async ({ request }) => {
    expect((await request.post("/api/revalidate", { headers: { "x-revalidation-secret": "wrong" } })).status()).toBe(401);
    const ok = await request.post("/api/revalidate", { headers: { "x-revalidation-secret": STAND_IN_REVALIDATION_SECRET } });
    expect(ok.status()).toBe(200);
    expect((await request.get("/field-notes")).status()).toBe(200);
  });
});

test.describe("getting there", { tag: "@smoke" }, () => {
  test("the home page's nav and footer link to Field Notes", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const nav = page.locator("nav").first();
    await expect(nav.getByRole("link", { name: "Intro" })).toHaveAttribute("href", "#intro");
    await expect(nav.getByRole("link", { name: "Field Notes" })).toHaveAttribute("href", "/field-notes");
    await expect(page.locator('[data-track-location="footer"]').getByRole("link", { name: "Field Notes" })).toHaveAttribute("href", "/field-notes");
    await nav.getByRole("link", { name: "Field Notes" }).click();
    await expect(page).toHaveURL(/\/field-notes$/);
    await expect(page.getByRole("heading", { level: 1, name: "Field Notes" })).toBeVisible();
  });

  test("from a note, the nav leads back to the home page's sections", async ({ page }) => {
    await returning(page);
    await page.goto("/field-notes/small-spells");
    const nav = page.locator("nav").first();
    await expect(nav.getByRole("link", { name: "Field Notes" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Work", exact: true })).toHaveAttribute("href", "/work");
    await expect(nav.getByRole("link", { name: "Intro" })).toHaveAttribute("href", "/#intro");
    await nav.getByRole("link", { name: "Intro" }).click();
    await expect(page).toHaveURL(/\/#intro$/);
    await expect(page.locator("#intro")).toBeInViewport();
  });

  test("the phone menu has Field Notes too", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await context.newPage();
    await returning(page);
    await page.goto("/field-notes");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "Field Notes" }).last()).toBeVisible();
    await context.close();
  });
});

test("opening a note counts field_note_opened, after Accept All", async ({ page }) => {
  const rec = await AnalyticsRecorder.attach(page);
  await page.goto("/field-notes/haunting-the-grid");
  await acceptAll(page);
  // the event is sent when the note's page is shown with consent: reload to show it again
  await page.reload();
  await expect.poll(() => rec.posthogEvent("field_note_opened")?.properties).toMatchObject({ slug: "haunting-the-grid", tags: "Design,Process" });
  await expect.poll(() => rec.gaEvent("field_note_opened")?.params.get("ep.slug")).toBe("haunting-the-grid");
});

test("a card pressed as the index wakes leaves the note one title, one canonical and one og:type, its own", async ({ page }) => {
  // A slow phone: script runs at a sixth of the speed, and the card is pressed
  // the moment it is there. React hydrates the card first and replays the
  // press as a navigation, before the index's head tags have hydrated; they
  // are left behind, and the note's own join them (src/lib/seo/head-orphans.ts).
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await returning(page);
  await page.goto("/field-notes");
  await page.getByRole("link", { name: /Haunting the grid/ }).click();
  await expect(page).toHaveURL(/\/field-notes\/haunting-the-grid$/);
  await expect(page.getByRole("heading", { level: 1, name: "Haunting the grid" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://denot.app/field-notes/haunting-the-grid");
  await expect(page.locator('meta[property="og:type"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
  await expect(page.locator("head title")).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  // the season's theme colour, which script keeps and React never draws, stays
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1);
});
