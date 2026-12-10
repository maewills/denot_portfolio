import { expect, test, type Page } from "@playwright/test";
import { returning } from "./support/visitor";

/**
 * Small pieces that move as they are reached (src/lib/motion/use-seen.ts):
 * the home page's "Denot builds" list and the footer's marks. And what is no
 * longer said twice: the CV is linked from the footer alone, and her profiles
 * from the library card and the footer, not from a line of links above it.
 */

const builds = (page: Page) => page.locator("#intro .builds");
const marks = (page: Page) => page.locator(".footer-social");
const opacity = (el: Element) => Number(getComputedStyle(el).opacity);

test.describe("what Denot builds", () => {
  test("is set line by line as the list is reached: numbered, ruled, a fleuron at each end", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const lines = builds(page).locator("li");
    await expect(lines).toHaveCount(5);
    // waiting, unseen, until reached
    await expect(builds(page)).toHaveAttribute("data-seen", "wait");
    expect(await lines.first().locator(".builds-words").evaluate(opacity)).toBe(0);
    await builds(page).scrollIntoViewIfNeeded();
    await expect(builds(page)).toHaveAttribute("data-seen", "in");
    for (const line of await lines.all()) {
      await expect.poll(() => line.locator(".builds-words").evaluate(opacity)).toBe(1);
      await expect.poll(() => line.locator(".builds-mark").evaluate(opacity)).toBe(1);
    }
    // the words alone are the list's text: the numbers are drawn, not written
    expect(await lines.first().textContent()).toBe("Custom web applications and websites");
    const numbers = await lines.evaluateAll((all) => all.map((li) => getComputedStyle(li, "::before").content));
    expect(new Set(numbers)).toEqual(new Set(["counter(builds, decimal-leading-zero)"]));
    expect(await lines.evaluateAll((all) => all.map((li) => getComputedStyle(li).counterIncrement))).toEqual(Array(5).fill("builds 1"));
    // each line's rule is drawn to its full width
    await expect.poll(() => lines.last().evaluate((li) => getComputedStyle(li, "::after").transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  });

  test("under the mouse a line steps in and its fleuron turns", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await builds(page).scrollIntoViewIfNeeded();
    const line = builds(page).locator("li").nth(2);
    await expect.poll(() => line.locator(".builds-mark").evaluate(opacity)).toBe(1);
    await line.hover();
    await expect(line.locator(".builds-words")).toHaveCSS("translate", "8px");
    await expect(line.locator(".builds-mark")).toHaveCSS("rotate", "90deg");
  });

  test("with reduced motion is simply there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page);
    await page.goto("/");
    await expect(builds(page).locator("li")).toHaveCount(5);
    await expect(builds(page)).not.toHaveAttribute("data-seen");
    expect(await builds(page).locator(".builds-words").first().evaluate(opacity)).toBe(1);
    await builds(page).locator("li").first().hover();
    await expect(builds(page).locator(".builds-words").first()).toHaveCSS("translate", "none");
  });
});

test.describe("the footer's marks move as the link-in-bio page's do", () => {
  test("pop in as the footer is reached, swell with pumpkin and lift under the mouse, each named on a slip", async ({ page }) => {
    await returning(page);
    await page.goto("/about");
    await expect(marks(page)).toHaveAttribute("data-seen", "wait");
    await marks(page).scrollIntoViewIfNeeded();
    await expect(marks(page)).toHaveAttribute("data-seen", "in");
    const github = marks(page).locator('li:has(a[data-social="github"])');
    await expect.poll(() => github.evaluate(opacity)).toBe(1);
    await expect.poll(() => github.evaluate((li) => li.getAnimations().every((a) => a.playState === "finished"))).toBe(true);
    const swell = () => github.locator("a").evaluate((a) => getComputedStyle(a, "::before").transform);
    const slip = () => github.evaluate((li) => ({ words: getComputedStyle(li, "::after").content, opacity: Number(getComputedStyle(li, "::after").opacity) }));
    expect(await swell()).toBe("matrix(0, 0, 0, 0, 0, 0)");
    expect(await slip()).toEqual({ words: '"GitHub"', opacity: 0 });
    await github.locator("a").hover();
    await expect.poll(swell).toBe("matrix(1, 0, 0, 1, 0, 0)");
    await expect.poll(async () => (await slip()).opacity).toBe(1);
    await expect(github.locator("a")).toHaveCSS("rotate", "-8deg");
    await expect(github.locator("a")).toHaveCSS("translate", "0px -4px");
    await expect(github.locator("svg")).toHaveCSS("scale", "1.12");
  });

  test("a press drops a ring of ink, which goes", async ({ page }) => {
    await returning(page);
    await page.goto("/about");
    await marks(page).scrollIntoViewIfNeeded();
    const mail = marks(page).locator('a[href^="mailto:"]');
    await mail.dispatchEvent("pointerdown", { button: 0, clientX: 10, clientY: 10, bubbles: true });
    await expect(mail.locator(".footer-ripple")).toHaveCount(1);
    await expect(mail.locator(".footer-ripple")).toHaveCount(0);
  });

  test("with reduced motion they are simply there, and nothing drops", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page);
    await page.goto("/about");
    await marks(page).scrollIntoViewIfNeeded();
    await expect(marks(page)).not.toHaveAttribute("data-seen");
    const mail = marks(page).locator('a[href^="mailto:"]');
    await mail.dispatchEvent("pointerdown", { button: 0, clientX: 10, clientY: 10, bubbles: true });
    await expect(mail.locator(".footer-ripple")).toHaveCount(0);
    await mail.hover();
    await expect(mail).toHaveCSS("rotate", "none");
  });
});

test.describe("said once", () => {
  for (const path of ["/", "/about", "/work", "/art", "/field-notes", "/sponsor"]) {
    test(`on ${path} the CV is linked from the footer alone`, async ({ page }) => {
      await returning(page);
      await page.goto(path);
      const links = page.locator('a[href="/cv"]');
      await expect(links).toHaveCount(1);
      await expect(page.locator('.footer-links a[href="/cv"]')).toHaveCount(1);
      await expect(page.getByRole("link", { name: "Read the CV" })).toHaveCount(0);
    });
  }

  test("the home page's About lists her profiles on the library card, with no line of links above it", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await expect(page.locator('[data-track-location="home_about"]')).toHaveCount(0);
    const card = page.locator('[data-track-location="library-card"]');
    for (const network of ["github", "linkedin", "threads"]) await expect(card.locator(`a[data-social="${network}"]`)).toHaveCount(1);
    await expect(page.locator('main a[data-social="github"]')).toHaveCount(1);
  });
});
