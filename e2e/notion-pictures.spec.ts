import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Pictures set in Notion (src/lib/site/shots.ts, src/lib/site/art-pictures.ts):
 * the stand-in's Work and Art rows hold some (WORK_PICTURES, SHOT_PICTURES and
 * ART_ROWS in e2e/support/fake-notion-data.mts), each a size no file in the
 * code has, so a page that shows one shows Notion's.
 */

/** The Art rows' words, as ART_WORDS in e2e/support/fake-notion-data.mts
 *  holds them (Playwright can't load that file: it runs as an ES module of
 *  its own). */
const ART_WORDS = {
  dance: { caption: "Giselle, 2009", alt: "Four dancers mid-leap on a bare stage" },
  drawings: { caption: "The moth", alt: "A moth with patterned wings, in coloured pencil" },
};

/** Where an image came from, once it has loaded: its address and its size. */
async function loaded(img: Locator) {
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  return img.evaluate((el: HTMLImageElement) => ({ src: new URL(el.currentSrc).pathname + new URL(el.currentSrc).search, width: el.naturalWidth, height: el.naturalHeight }));
}

/** A picture from Notion comes through the media route, at a width it chose. */
const fromNotion = (name: string) => new RegExp(`^/media/[^/]+/${name.replace(".", "\\.")}\\?w=\\d+$`);

test.describe("pictures of the work set in Notion", () => {
  test("a Work row's pictures fill the frames on the Work page, described by their slots", async ({ page }) => {
    await page.goto("/work");
    const plate = page.locator("#google-retail-training");
    const desktop = plate.locator('[data-device="desktop"] img');
    const phone = plate.locator('[data-device="phone"] img');
    // Notion's pictures stand in the frames, in place of the code's screenshots
    expect((await loaded(desktop)).src).toMatch(fromNotion("work-desktop.jpg"));
    expect((await loaded(phone)).src).toMatch(fromNotion("work-phone.jpg"));
    // each keeps its frame's words: the code's until its slot is reworded in Notion
    await expect(desktop).toHaveAttribute("alt", /^Google Retail Training's home page/);
    await expect(phone).toHaveAttribute("alt", "A certification pathway in Google Retail Training on a phone");
    // sent at the width the frame is drawn, not as uploaded
    expect((await loaded(phone)).width).toBeLessThan(500);
    // whose pictures they are still says so
    await expect(plate.locator("figcaption")).toContainText("Images: Google");
    // a frame's Site Copy row can hold one too; its other frame keeps the code's file
    const oracle = page.locator("#oracle-cards");
    expect((await loaded(oracle.locator('[data-device="desktop"] img'))).src).toMatch(fromNotion("oracle-desktop.jpg"));
    expect((await loaded(oracle.locator('[data-device="phone"] img'))).src).toMatch(/^\/_next\/image\?url=%2Fwork%2F/);
    // an entry with nothing in Notion keeps the code's files
    expect((await loaded(page.locator('#world-zombie-day-london [data-device="desktop"] img'))).src).toMatch(/^\/_next\/image\?url=%2Fwork%2Fworld-zombie-day/);
  });

  test("a case study's picture set in Notion shows in the book, its plate and its own page", async ({ page }) => {
    const phoneOf = (scope: Locator) => scope.locator('[data-device="phone"] img').filter({ visible: true }).first();
    await page.goto("/work");
    expect((await loaded(page.locator("#sea-buddies").locator('[data-device="phone"] img'))).src).toMatch(fromNotion("work-phone.jpg"));
    await page.goto("/work/sea-buddies");
    const shot = phoneOf(page.locator("main"));
    expect((await loaded(shot)).src).toMatch(fromNotion("work-phone.jpg"));
    await expect(shot).toHaveAttribute("alt", /^Sea-Buddies on a phone/);
    // its computer's frame keeps the code's file
    expect((await loaded(page.locator('main [data-device="desktop"] img').first())).src).toMatch(/^\/_next\/image\?url=%2Fwork%2Fsea-buddies/);

    await page.goto("/");
    const folio = page.getByRole("region", { name: "Selected work" });
    await folio.scrollIntoViewIfNeeded();
    await folio.getByRole("button", { name: "Sea-Buddies", exact: true }).click();
    await expect(folio).toHaveAttribute("data-folio-index", "2");
    expect((await loaded(phoneOf(folio))).src).toMatch(fromNotion("work-phone.jpg"));
  });
});

test.describe("pictures of the art set in Notion", () => {
  const dance = (page: Page) => page.locator('section[aria-labelledby="dance"]');

  test("a chapter's picture takes the plate's place, cut for a computer on a wide screen", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/art");
    const img = dance(page).getByRole("img", { name: ART_WORDS.dance.alt });
    const shown = await loaded(img);
    expect(shown.src).toMatch(fromNotion("dance-wide.jpg"));
    // its size, read from the file, keeps its place while it loads
    await expect(img).toHaveAttribute("width", "1600");
    await expect(img).toHaveAttribute("height", "1000");
    await expect(dance(page).locator("figcaption")).toHaveText(ART_WORDS.dance.caption);
    await expect(dance(page).locator(".pg-plate")).toHaveCount(0);
    // in a carved frame, as every picture on the page
    await expect(dance(page).locator(".pg-mount picture")).toHaveCount(1);
    // a chapter with nothing in Notion keeps its plate, and a hidden row's picture shows nowhere
    await expect(page.locator('section[aria-labelledby="world-zombie-day"] .pg-plate')).toHaveCount(1);
    await expect(page.locator('section[aria-labelledby="fiction"] .pg-plate')).toHaveCount(1);
  });

  test("and its Mobile Image on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/art");
    const shown = await loaded(dance(page).getByRole("img", { name: ART_WORDS.dance.alt }));
    expect(shown.src).toMatch(fromNotion("dance-tall.jpg"));
    // a portrait, as cut for the phone
    expect(shown.height).toBeGreaterThan(shown.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("more image-making hangs after the drawings, framed as the landscape it is", async ({ page }) => {
    await page.goto("/art");
    const gallery = page.locator(".pg-gallery > li");
    await expect(gallery).toHaveCount(10);
    const moth = gallery.last();
    await expect(moth).toHaveAttribute("data-wide", "");
    await expect(moth.locator("figcaption")).toHaveText(ART_WORDS.drawings.caption);
    await expect(moth.locator(".pg-mount")).not.toHaveAttribute("data-frame", "oval");
    expect((await loaded(moth.getByRole("img", { name: ART_WORDS.drawings.alt }))).src).toMatch(fromNotion("moth.jpg"));
    // and is told to search engines as her work
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.join("\n")).toContain(`"name":"${ART_WORDS.drawings.caption}"`);
  });
});
