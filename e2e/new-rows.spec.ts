import { expect, test } from "@playwright/test";

import { risen } from "./support/settle";

/**
 * Work and a chapter that are in Notion alone (src/lib/pages/new-rows.ts):
 * the stand-in has a ticked Work row and a ticked Art row whose Slugs the
 * code does not have (NEW_WORK and NEW_CHAPTER in
 * e2e/support/fake-notion-data.mts, copied here: Playwright can't load that
 * file), and a draft of each. The ticked ones are on the site with no code
 * for them; the drafts are nowhere.
 */
const NEW_WORK = {
  slug: "tide-tables",
  title: "Tide Tables",
  workType: "A pocket almanac",
  description: "The sea, by the hour.",
  role: "Design + build",
  theme: "Small worlds and play",
  link: "https://tides.denot-test.example/",
  linkWords: "tides.denot-test.example",
  alt: { desktop: "A tide table drawn as a wave", phone: "The same table, cut for a phone" },
  intro: "A table of tides for one small harbour.",
  did: ["Drew every hour of the tide by hand."],
  outcomes: ["Pinned up in the harbour office."],
};
const NEW_CHAPTER = {
  slug: "pottery",
  title: "Pots",
  description: "Thrown on a wheel, then fired twice.",
  link: "https://pots.denot-test.example/shop",
  next: "Each one is signed underneath.",
};

test.describe("a Work row the code does not have", { tag: "@smoke" }, () => {
  test("is a plate on the Work page, under its Theme's chapter, with its pictures and its words", async ({ page }) => {
    await page.goto("/work");
    // no Slug on the row: its Title made one
    const plate = page.locator(`article#${NEW_WORK.slug}`);
    await expect(plate.getByRole("heading", { level: 3 })).toHaveText(NEW_WORK.title);
    await expect(plate.locator(".pg-card-kind")).toHaveText(NEW_WORK.workType);
    await expect(plate.locator(".pg-card-tagline")).toHaveText(NEW_WORK.description);
    await expect(plate).toContainText(NEW_WORK.intro);
    // its picture from Notion (the plate's pictures are a second way in, hidden from screen readers)
    await expect(plate.locator(`img[alt="${NEW_WORK.alt.desktop}"]`)).toHaveCount(1);
    // filed under the chapter its Theme names
    const chapter = page.locator("section", { has: page.getByRole("heading", { level: 2, name: NEW_WORK.theme }) }).last();
    await expect(chapter.locator(`article#${NEW_WORK.slug}`)).toHaveCount(1);
    // and the draft is nowhere
    await expect(page.getByText("A Draft Of Work")).toHaveCount(0);
    await expect(page.locator("article#a-draft-of-work")).toHaveCount(0);
  });

  test("has a case study at its own address, told from its row's page", async ({ page }) => {
    const response = await page.goto(`/work/${NEW_WORK.slug}`);
    expect(response!.status()).toBe(200);
    const study = page.locator(`article[data-entry="${NEW_WORK.slug}"]`);
    await expect(study.getByRole("heading", { level: 1 })).toHaveText(NEW_WORK.title);
    await expect(page).toHaveTitle(new RegExp(NEW_WORK.title));
    await expect(study).toContainText(NEW_WORK.description);
    await expect(study).toContainText(NEW_WORK.workType);
    await expect(study).toContainText(NEW_WORK.role);
    await expect(study).toContainText(NEW_WORK.intro);
    for (const line of [...NEW_WORK.did, ...NEW_WORK.outcomes]) await expect(study.getByRole("listitem").filter({ hasText: line })).toHaveCount(1);
    for (const alt of Object.values(NEW_WORK.alt)) await expect(study.getByRole("img", { name: alt })).toHaveCount(1);
    // its Link, named by its Text's Link: line
    const visit = study.getByRole("link", { name: new RegExp(NEW_WORK.linkWords) }).first();
    await expect(visit).toHaveAttribute("href", NEW_WORK.link);
    // a draft, and a Slug nothing has, are not pages
    expect((await page.goto("/work/a-draft-of-work"))!.status()).toBe(404);
    expect((await page.goto("/work/no-such-work"))!.status()).toBe(404);
  });

  test("is reached from the Work page, and told to search engines and llms.txt", async ({ page, request }) => {
    await page.goto("/work");
    const open = page.locator(`article#${NEW_WORK.slug}`).getByRole("link", { name: /case study/i });
    await risen(open);
    await open.click();
    await expect(page.locator(`article[data-entry="${NEW_WORK.slug}"]`)).toBeVisible();
    expect(await (await request.get("/sitemap.xml")).text()).toContain(`https://denot.app/work/${NEW_WORK.slug}`);
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`- [${NEW_WORK.title}](https://denot.app/work/${NEW_WORK.slug}): ${NEW_WORK.intro}`);
    expect(llms).not.toContain("A Draft Of Work");
  });
});

test.describe("an Art row the code does not have", { tag: "@smoke" }, () => {
  test("is the Art page's last chapter: its Title, its Description, its page, an easel and a button to its Link", async ({ page, request }) => {
    await page.goto("/art");
    const chapters = page.locator("section.pg-chapter");
    await expect(chapters.last().getByRole("heading", { level: 2 })).toHaveText(NEW_CHAPTER.title);
    const chapter = page.locator(`section[aria-labelledby="${NEW_CHAPTER.slug}"]`);
    // numbered on from the chapter before it
    await expect(chapter.locator(".pg-facet-no")).toHaveText("VII");
    await expect(chapter.locator(".pg-art-words .pg-body")).toHaveText([NEW_CHAPTER.description, NEW_CHAPTER.next]);
    await expect(chapter.locator(".pg-mount .pg-plate[aria-hidden='true'] svg")).toHaveCount(1);
    await expect(chapter.locator(".pg-mount")).toHaveAttribute("data-frame", /\w+/);
    const visit = chapter.getByRole("link", { name: "Visit pots.denot-test.example (opens in a new tab)" });
    await expect(visit).toHaveAttribute("href", NEW_CHAPTER.link);
    await expect(visit).toHaveAttribute("target", "_blank");
    await expect(visit).toHaveAttribute("rel", "noopener noreferrer");
    // the draft is nowhere, on the page or off it
    await expect(page.getByText("A Draft Chapter")).toHaveCount(0);
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`- [${NEW_CHAPTER.title}](${NEW_CHAPTER.link}): ${NEW_CHAPTER.description} ${NEW_CHAPTER.next}`);
    expect(llms).not.toContain("A Draft Chapter");
  });

  test("sits as the chapters before it do, nothing spilling on a phone", async ({ page }) => {
    for (const [width, height] of [[1440, 900], [375, 812]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/art");
      const chapter = page.locator(`section[aria-labelledby="${NEW_CHAPTER.slug}"]`);
      await chapter.scrollIntoViewIfNeeded();
      const button = (await chapter.locator(".pg-art-place").boundingBox())!;
      expect(button.height, `${width}`).toBeGreaterThanOrEqual(44);
      expect(button.x + button.width, `${width}`).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}`).toBe(true);
    }
  });
});
