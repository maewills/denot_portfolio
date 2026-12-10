import { expect, test } from "@playwright/test";

/**
 * A Work row's words set in Notion (src/lib/pages/work-words.ts): its Title,
 * Work Type, Description, Year, Role and Link fill its work's slots wherever
 * they show, and its Theme files the work under another chapter of the Work
 * page. The stand-in's rows (WORK_WORDS in e2e/support/fake-notion-data.mts)
 * rename and move World Zombie Day: London, and move Mobile Free Mondays
 * from Zero-to-one products to Small worlds and play, after that chapter's
 * numbered works (e2e/selected-works.spec.ts checks the order).
 */

/** The rows' words, as WORK_WORDS in e2e/support/fake-notion-data.mts holds
 *  them (Playwright can't load that file). */
const ZOMBIES = {
  name: "Zombie Day London",
  kind: "Charity walk website",
  tagline: "A website for London’s charity zombie walk, every October",
  role: "Web design and build",
  host: "london.zombieday.example",
  link: "https://london.zombieday.example/walk",
};
const MONDAYS = {
  tagline: "A phone-free day, every week",
  year: "2025",
  role: "Campaign design and build",
  desktopAlt: "Mobile Free Mondays, lit by a lantern",
  phoneAlt: "Mobile Free Mondays on a phone, lit by a lantern",
  site: "the Monday club",
};

/** REPO THEM's caption, as its row's Text holds it in the same file. */
const REPO_THEM_CAPTION = "the demo by lantern light";

/** The Work page's chapter with this title. */
const chapter = (page: import("@playwright/test").Page, title: string) =>
  page.locator("section.pg-chapter").filter({ has: page.getByRole("heading", { level: 2, name: title, exact: true }) });

test.describe("a Work row's words set in Notion", () => {
  test("rename, redescribe and relink a piece of work on the Work page and its case study, under the chapter its Theme names", async ({ page }) => {
    await page.goto("/work");
    const plate = page.locator("#world-zombie-day-london");
    await expect(plate.locator(".pg-card-name")).toHaveText(ZOMBIES.name);
    await expect(plate.locator(".pg-card-kind")).toHaveText(ZOMBIES.kind);
    await expect(plate.locator(".pg-card-tagline")).toHaveText(ZOMBIES.tagline);
    // filed under Small worlds and play, no longer Public and community
    await expect(chapter(page, "Small worlds and play").locator("#world-zombie-day-london")).toHaveCount(1);
    await expect(chapter(page, "Public and community").locator("#world-zombie-day-london")).toHaveCount(0);
    // and the contents page agrees
    const contents = page.getByRole("navigation", { name: "Themes" });
    await expect(contents.getByRole("link", { name: new RegExp(ZOMBIES.name) })).toHaveAttribute("href", "#world-zombie-day-london");

    // its case study says the same: name, line, role, chapter
    await page.goto("/work/world-zombie-day-london");
    const study = page.locator("main");
    await expect(page).toHaveTitle(`${ZOMBIES.name}: case study - Denot`);
    await expect(study.getByRole("heading", { level: 1 })).toHaveText(ZOMBIES.name);
    await expect(study).toContainText(ZOMBIES.tagline);
    await expect(study).toContainText(ZOMBIES.role);
    await expect(study).toContainText("Case study · Small worlds and play");
    // a link somewhere new, named by where it goes
    const visit = study.getByRole("link", { name: `Visit ${ZOMBIES.host} (opens in a new tab)` }).first();
    await expect(visit).toHaveAttribute("href", ZOMBIES.link);
  });

  test("give a case study a new Work Type, Year and Role, on its plate and its own page, and move it to another chapter", async ({ page }) => {
    await page.goto("/work");
    const plate = page.locator("#mobilefreemondays");
    await expect(plate.locator(".pg-card-kind")).toHaveText(`${MONDAYS.tagline} · ${MONDAYS.year}`);
    // the Title is the name the site already had, so the name stays
    await expect(plate.locator(".pg-card-name")).toHaveText("Mobile Free Mondays");
    await expect(chapter(page, "Small worlds and play").locator("#mobilefreemondays")).toHaveCount(1);
    await expect(chapter(page, "Zero-to-one products").locator("#mobilefreemondays")).toHaveCount(0);

    await page.goto("/work/mobilefreemondays");
    const study = page.locator("main");
    await expect(study).toContainText(MONDAYS.tagline);
    await expect(study).toContainText(MONDAYS.role);
    await expect(study.locator(".stamp-date").first()).toHaveText(MONDAYS.year);
  });

  test("a Work row's Text gives its pictures their alt text and caption, and its link its words", async ({ page }) => {
    await page.goto("/work/mobilefreemondays");
    const study = page.locator("main");
    await expect(study.locator(`[data-device="desktop"] img[alt="${MONDAYS.desktopAlt}"]`).first()).toBeAttached();
    await expect(study.locator(`[data-device="phone"] img[alt="${MONDAYS.phoneAlt}"]`).first()).toBeAttached();
    await expect(study.getByRole("link", { name: `Visit ${MONDAYS.site} (opens in a new tab)` }).first()).toBeVisible();
    // a Text with a caption alone leaves the pictures the code's alt text
    await page.goto("/work/repothem");
    await expect(page.locator('main [data-device="desktop"] img').first()).toHaveAttribute("alt", /^REPO THEM: the live demo/);
    // and its caption shows where captions do: under the work's pictures in the book
    await page.goto("/");
    const folio = page.getByRole("region", { name: "Selected work" });
    await folio.scrollIntoViewIfNeeded();
    await folio.getByRole("button", { name: "REPO THEM", exact: true }).click();
    await expect(folio).toHaveAttribute("data-folio-index", "1");
    await expect(folio).toContainText(REPO_THEM_CAPTION);
  });

  test("are what llms.txt tells machines, under the new chapter", async ({ request }) => {
    const text = await (await request.get("/llms.txt")).text();
    const smallWorlds = text.slice(text.indexOf("### Small worlds and play"), text.indexOf("### Public and community"));
    expect(smallWorlds).toContain(`[${ZOMBIES.name}]`);
    expect(smallWorlds).toContain("[Mobile Free Mondays]");
    const zeroToOne = text.slice(text.indexOf("### Zero-to-one products"), text.indexOf("### Learning journeys at scale"));
    expect(zeroToOne).toContain("[Dead Good Club]");
    expect(zeroToOne).not.toContain("Mobile Free Mondays");
    const publicChapter = text.slice(text.indexOf("### Public and community"), text.indexOf("## Experience"));
    expect(publicChapter).not.toContain("Zombie");
  });
});
