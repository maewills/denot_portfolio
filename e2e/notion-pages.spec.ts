import { expect, test } from "@playwright/test";

/**
 * A Page row's body in Notion (src/lib/notion/page-body.ts,
 * src/lib/site/page-words.ts): Kind = Page, its Slug the page's, its page
 * body the page's words, over their Site Copy rows. The stand-in's rows
 * (PAGE_BODIES in e2e/support/fake-notion-data.mts) give the CV a shorter
 * What I do, a job before the code's five and a new closing; About a new
 * bio; and the Links page's first button a new note. An unticked CV row and
 * a row for a page the site does not have are never read.
 */

/** The rows' words, as e2e/support/fake-notion-data.mts holds them
 *  (Playwright can't load that file). */
const CV = {
  what: ["Haunted house tours", "Lantern repair"],
  job: { title: "Head of Small Hauntings", organisation: "The Lantern Works", dates: "2026 to present", line: "Keeps every lantern lit through October." },
  closing: { heading: "Come and find me by lantern light", body: "The door is always open after dark." },
};
const BIO = "Megan Aileen Williams makes lanterns for haunted houses, in London.";
const NOTE = "Every piece, with the story behind it";

test.describe("a Page row's body set in Notion", () => {
  test("the CV's body gives What I do whole, adds a job before the code's, and closes in its own words", async ({ page }) => {
    await page.goto("/cv");
    // What I do: the body's two, none of the code's eleven
    await expect(page.locator("#cv-what + div .pg-chips li")).toHaveText(CV.what);

    // Experience: the body's job first, then the code's five, each where it was
    const jobs = page.locator(".pg-cv-jobs > li");
    await expect(jobs).toHaveCount(6);
    await expect(jobs.first().locator("h3")).toHaveText(`${CV.job.title}, ${CV.job.organisation}`);
    await expect(jobs.first().locator(".pg-cv-dates")).toHaveText(CV.job.dates);
    await expect(jobs.first()).toContainText(CV.job.line);
    await expect(jobs.nth(1).locator("h3")).toHaveText("Founder and Director, The Dead Good Club CIC");
    // a client stays with its own job, now the fourth
    await expect(jobs.nth(3).locator("h3")).toHaveText("Digital Experience Designer and Enablement Lead, Quadmark");
    await expect(jobs.nth(3).locator(".pg-cv-dates")).toContainText("Google");
    for (const i of [0, 1, 2, 4, 5]) await expect(jobs.nth(i).locator(".pg-cv-dates")).not.toContainText("Google");

    // the last heading the CV does not know is its closing
    await expect(page.locator("#cv-closing")).toHaveText(CV.closing.heading);
    await expect(page.locator(".pg-cv-closing .pg-body")).toHaveText(CV.closing.body);

    // the unticked row's words never show
    await expect(page.getByText("Never shown")).toHaveCount(0);
  });

  test("the CV's structured data and llms.txt know the job the body adds", async ({ request }) => {
    const html = await (await request.get("/cv")).text();
    expect(html).toContain(`"name":"${CV.job.title}"`);
    expect(html).toContain(`"name":"${CV.job.organisation}"`);
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`- ${CV.job.title}, ${CV.job.organisation}, ${CV.job.dates}.`);
  });

  test("About's body gives her bio, which the page and its share description read", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("#bio + .pg-lede")).toHaveText(BIO);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", BIO);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", BIO);
    // the parts the body leaves out keep their words
    await expect(page.getByText("Who is Megan Aileen Williams?")).toBeVisible();
  });

  test("the Links body gives a button a new note, matched by its label, and its paragraphs stay notes to herself", async ({ page }) => {
    await page.goto("/links");
    const first = page.locator(".bio-link").first();
    await expect(first).toContainText("See my work");
    await expect(first.locator(".bio-link-note")).toHaveText(NOTE);
    // the other buttons keep theirs
    await expect(page.locator(".bio-link", { hasText: "My CV" }).locator(".bio-link-note")).toHaveText("Experience, skills and education");
    await expect(page.getByText("notes to myself")).toHaveCount(0);
    // a row for a page the site does not have is never read
    await expect(page.getByText("Never read")).toHaveCount(0);
  });
});
