import { expect, test } from "@playwright/test";

import { DEFAULT_COPY, type WrittenKey } from "../src/lib/copy/site-copy";

/**
 * A Page row's body in Notion (src/lib/pages/page-body.ts,
 * src/lib/pages/page-words.ts): Kind = Page, its Slug the page's, its page
 * body the page's words, over their Site Copy rows. The stand-in's rows
 * (PAGE_BODIES in e2e/support/fake-notion-data.mts) give the CV a shorter
 * What I do, a job before the code's five and a new closing; About a new
 * bio; the Links page's first button a new note; Privacy a section renamed
 * where it stands, with a bold label of its own, Your Rights whole and a new
 * footnote under a divider; and the home page a new subtitle and About's
 * first paragraph and title, its Site Copy row edited since, so the row's
 * words win (the newest edit wins). An unticked CV row and a row for a page
 * the site does not have are never read.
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
const PRIVACY = {
  heading: "What We Keep",
  label: "Server logs:",
  logs: "Our host keeps a short record of each visit, and nothing more.",
  rights: ["Ask what we hold about you", "Ask us to delete it"],
  footnote: "Written by lantern light, and read again each autumn.",
};
const HOME = {
  subtitle: "Lanterns for the strange.",
  about: "Led by Megan Aileen Williams, who still trims every wick herself.",
  // About's title: the body's, written before its Site Copy row was edited, and the row's
  oldTitle: "A title written before her row was edited",
  title: "A studio of one, by lantern light",
};

const words = (key: WrittenKey) => DEFAULT_COPY[key];

test.describe("a Page row's body set in Notion", { tag: "@smoke" }, () => {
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

  test("Privacy's body renames a section where it stands, gives a label of its own, a list whole and a new footnote", async ({ page }) => {
    await page.goto("/privacy");
    // the first section, renamed in place, its first label and words the body's
    const keep = page.getByRole("heading", { level: 2, name: PRIVACY.heading });
    await expect(keep).toBeVisible();
    await expect(page.getByRole("heading", { name: words("privacy.collect.title") })).toHaveCount(0);
    const kept = keep.locator("xpath=following-sibling::ul[1]/li");
    await expect(kept).toHaveCount(3);
    await expect(kept.first().locator("strong")).toHaveText(PRIVACY.label);
    await expect(kept.first()).toHaveText(`${PRIVACY.label} ${PRIVACY.logs}`);
    // the labels the body leaves out keep theirs
    await expect(kept.nth(1).locator("strong")).toHaveText(words("privacy.collect.cookies.label"));
    await expect(kept.nth(2)).toHaveText(`${words("privacy.collect.analytics.label")} ${words("privacy.collect.analytics")}`);

    // Your Rights: the body's two, none of the code's
    const rights = page.getByRole("heading", { level: 2, name: words("privacy.rights.title") }).locator("xpath=following-sibling::ul[1]/li");
    await expect(rights).toHaveText(PRIVACY.rights);

    // the words under the divider are the page's closing
    const body = page.locator("body");
    await expect(body).toContainText(PRIVACY.footnote);
    await expect(body).not.toContainText(words("privacy.footnote"));

    // the rest keep their words
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(words("privacy.title"));
    await expect(body).toContainText(words("privacy.cookies.essential"));
    await expect(body).toContainText(words("privacy.contact.email"));
  });

  test("the home page's body gives the hero a new subtitle and About a new first paragraph, the rest as they were", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("#hero");
    await expect(hero.locator("h2", { hasText: HOME.subtitle })).toHaveCount(1);
    await expect(hero).not.toContainText(words("hero.subtitle"));
    await expect(hero).toContainText(words("hero.title"));

    // About's first paragraph is the body's; the paragraphs it leaves out keep their words
    const about = page.locator("#about");
    await expect(about).toContainText(HOME.about);
    await expect(about).not.toContainText(words("about.body.1"));
    await expect(about).toContainText(words("about.body.2"));
  });

  test("the newest edit wins: a Site Copy row edited after the body's line shows, and an unticked line comes off", async ({ page }) => {
    await page.goto("/");
    const about = page.locator("#about");
    await expect(about).toContainText(HOME.title);
    await expect(about).not.toContainText(HOME.oldTitle);
    // About's fourth paragraph, unticked: gone, with no empty paragraph left in its place
    await expect(about).not.toContainText(words("about.body.4"));
    await expect(about).toContainText(words("about.body.3"));
    await expect(about).toContainText(words("about.body.5"));
    await expect(about.locator("p.text-body")).toHaveCount(7);
  });
});
