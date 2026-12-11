import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Pictures set in Notion (src/lib/site/shots.ts, src/lib/content/art-pictures.ts):
 * the stand-in's Work and Art rows hold some (WORK_PICTURES, SHOT_PICTURES and
 * ART_ROWS in e2e/support/fake-notion-data.mts), each a size no file in the
 * code has, so a page that shows one shows Notion's.
 */

/** The Art rows' words, as ART_WORDS in e2e/support/fake-notion-data.mts
 *  holds them (Playwright can't load that file: it runs as an ES module of
 *  its own). */
const ART_WORDS = {
  dance: { caption: "Giselle, 2009", alt: "Four dancers mid-leap on a bare stage" },
  drawings: [
    { caption: "The owl", alt: "An owl on a branch, in ink" },
    { caption: "The moth", alt: "A moth with patterned wings, in coloured pencil" },
    { caption: "The beetle", alt: "A beetle with a green shell, in gouache" },
  ],
};

/** The Dance chapter's words, as ART_CHAPTER in the same file holds them. */
const ART_CHAPTER = { dance: ["Megan danced before she designed.", "The stage taught her how a room holds people."] };

/** Where an image came from, once it has loaded: its address and its size. */
async function loaded(img: Locator) {
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  return img.evaluate((el: HTMLImageElement) => ({ src: new URL(el.currentSrc).pathname + new URL(el.currentSrc).search, width: el.naturalWidth, height: el.naturalHeight }));
}

/** A picture from Notion comes through the media route, at a width it chose. */
const fromNotion = (name: string) => new RegExp(`^/media/[^/]+/${name.replace(".", "\\.")}\\?w=\\d+$`);

test.describe("pictures of the work set in Notion", { tag: "@smoke" }, () => {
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
    // an entry with no pictures in Notion keeps the code's files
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
    // a numeral is named by what it shows, then the work it opens (Folio.tsx)
    await folio.getByRole("button", { name: "III Sea-Buddies", exact: true }).click();
    await expect(folio).toHaveAttribute("data-folio-index", "2");
    expect((await loaded(phoneOf(folio))).src).toMatch(fromNotion("work-phone.jpg"));
  });
});

test.describe("pictures of the art set in Notion", { tag: "@smoke" }, () => {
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
    await expect(page.locator('section[aria-labelledby="etsy"] .pg-plate')).toHaveCount(1);
    await expect(page.locator('section[aria-labelledby="fiction"] .pg-plate')).toHaveCount(1);
  });

  test("a chapter's words are its Art row's: its Description, then its page, and nothing after", async ({ page }) => {
    await page.goto("/art");
    // the row's Title, the Description once though the page opens with it, the
    // page's next paragraph, her heading left out, and the code's third gone
    await expect(dance(page).getByRole("heading", { level: 2 })).toHaveText("Dance");
    await expect(dance(page).locator(".pg-art-words .pg-body")).toHaveText(ART_CHAPTER.dance);
    await expect(page.getByText("After the stage")).toHaveCount(0);
    // a chapter whose row says nothing keeps the code's words
    await expect(page.locator('section[aria-labelledby="etsy"] .pg-art-words .pg-body')).toHaveText(["Some of Megan\u2019s art can be taken home, from her shop on Etsy."]);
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

  test("Image-making's pictures in Notion take the drawings' place, each framed as the shape it is", async ({ page }) => {
    await page.goto("/art");
    const gallery = page.locator(".pg-gallery > li");
    // Notion's three, in their order, and none of the code's drawings
    await expect(gallery).toHaveCount(ART_WORDS.drawings.length);
    await expect(gallery.locator("figcaption")).toHaveText(ART_WORDS.drawings.map(({ caption }) => caption));
    await expect(page.getByRole("img", { name: "A black cat with yellow eyes, drawn in ink and coloured pencil" })).toHaveCount(0);
    for (const [i, name] of ["owl.jpg", "moth.jpg", "beetle.jpg"].entries()) {
      expect((await loaded(gallery.nth(i).getByRole("img", { name: ART_WORDS.drawings[i].alt }))).src).toMatch(fromNotion(name));
    }
    // the landscape is hung wide and kept out of the oval; the portraits are not
    await expect(gallery.nth(1)).toHaveAttribute("data-wide", "");
    await expect(gallery.nth(1).locator(".pg-mount")).not.toHaveAttribute("data-frame", "oval");
    await expect(gallery.nth(0)).not.toHaveAttribute("data-wide", "");
    await expect(gallery.nth(2)).not.toHaveAttribute("data-wide", "");
    // and they are what search engines are told of her image-making
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
    for (const { caption } of ART_WORDS.drawings) expect(ld).toContain(`"name":"${caption}"`);
    expect(ld).not.toContain('"name":"The black cat"');
  });
});

test.describe("a chapter Notion takes off the Art page", { tag: "@smoke" }, () => {
  test("an unticked Art row takes its chapter off, the rest renumbered, and llms.txt follows", async ({ page, request }) => {
    await page.goto("/art");
    // the stand-in's World Zombie Day: London row is unticked: gone, picture and all
    await expect(page.locator("#world-zombie-day")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "World Zombie Day: London" })).toHaveCount(0);
    const chapters = page.locator("section.pg-chapter");
    await expect(chapters.getByRole("heading", { level: 2 })).toHaveText(["Image-making", "Dance", "Fiction", "Midori Note", "Birdie Jung", "The Etsy shop", "Pots"]);
    await expect(chapters.locator(".pg-facet-no")).toHaveText(["I", "II", "III", "IV", "V", "VI", "VII"]);
    const art = await (await request.get("/llms.txt")).text();
    expect(art).not.toContain("(https://denot.app/art#world-zombie-day)");
    expect(art).toContain("(https://denot.app/art#fiction)");
    // the piece of work keeps its own page: only the Art chapter is off
    expect(art).toContain("(https://denot.app/work/world-zombie-day-london)");
  });
});
