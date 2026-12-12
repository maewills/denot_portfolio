import { expect, test, type Page } from "@playwright/test";
import { READ_AT, READING_PACE } from "../src/lib/motion/use-reading-pace";
import { runClock, runPast } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * Small pieces that move as they are reached (src/lib/motion/use-seen.ts):
 * the home page's "Denot builds" list, which is then read to the visitor a
 * line at a time (src/lib/motion/use-reading-pace.ts), and the footer's
 * marks. And what is no longer said twice: the CV is linked from the footer
 * alone, and her profiles from the library card and the footer, not from a
 * line of links above it.
 */

const builds = (page: Page) => page.locator("#intro .builds");
const marks = (page: Page) => page.locator(".footer-social");
const opacity = (el: Element) => Number(getComputedStyle(el).opacity);

test.describe("what Denot builds", () => {
  /** How much ink a line's words are in: 1 in full, less when faint. */
  const ink = (el: Element) => {
    const parts = getComputedStyle(el).color.match(/[\d.]+/g) ?? [];
    return parts.length > 3 ? Number(parts[3]) : 1;
  };
  /** How far down the margin the thread runs, 0 to 1. */
  const thread = (ul: Element) => {
    const transform = getComputedStyle(ul, "::after").transform;
    return transform === "none" ? 1 : Number(transform.split(",")[3]);
  };
  /** Where the foot of a line is, as a share of the list's height. */
  const foot = (li: Element) => {
    const line = li as HTMLElement;
    return (line.offsetTop + line.offsetHeight) / line.parentElement!.clientHeight;
  };
  const reading = (page: Page) => builds(page).locator('li[data-read="now"]');

  test("is read line by line as the list is reached: numbered in roman, a thread down the margin to the line being read", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const lines = builds(page).locator("li");
    await expect(lines).toHaveCount(5);
    // waiting, unseen, until reached
    await expect(builds(page)).toHaveAttribute("data-seen", "wait");
    expect(await lines.first().evaluate(opacity)).toBe(0);
    await builds(page).scrollIntoViewIfNeeded();
    await expect(builds(page)).toHaveAttribute("data-seen", "in");
    for (const line of await lines.all()) await expect.poll(() => line.evaluate(opacity)).toBe(1);
    // the words alone are the list's text: the numbers are drawn, not written
    expect(await lines.first().textContent()).toBe("Custom web applications and websites");
    const numbers = await lines.evaluateAll((all) => all.map((li) => getComputedStyle(li, "::before").content));
    // drawn, not read: the list is read as a list already (content's alternative text is "")
    expect(new Set(numbers)).toEqual(new Set(['counter(builds, upper-roman) "." / ""']));
    // nothing on a line looks as if it opens: no fleuron, no rule
    await expect(builds(page).locator(".orn-bullet, .builds-mark, button, [aria-expanded]")).toHaveCount(0);
    expect(await lines.evaluateAll((all) => all.map((li) => getComputedStyle(li, "::after").content))).toEqual(Array(5).fill("none"));
    // the first line is read first: in full ink, the rest faint, the thread to its foot
    await expect(reading(page)).toHaveText("Custom web applications and websites");
    await expect.poll(() => lines.first().locator(".builds-words").evaluate(ink)).toBe(1);
    await expect.poll(() => lines.nth(1).locator(".builds-words").evaluate(ink)).toBeCloseTo(0.42, 2);
    const first = await lines.first().evaluate(foot);
    await expect.poll(() => builds(page).evaluate(thread)).toBeCloseTo(first, 2);
  });

  test("goes on at a reading pace, the thread following to the foot of each line", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await builds(page).scrollIntoViewIfNeeded();
    const lines = builds(page).locator("li");
    await expect(reading(page)).toHaveText("Custom web applications and websites");
    await expect(reading(page)).toHaveText("Learning experiences that move the needle", { timeout: 5_000 });
    await expect(reading(page)).toHaveText("Brands with instant heritage", { timeout: 5_000 });
    await expect(lines.first()).toHaveAttribute("data-read", "past");
    await expect(lines.last()).toHaveAttribute("data-read", "next");
    await expect.poll(() => lines.nth(2).locator(".builds-words").evaluate(ink)).toBe(1);
    await expect.poll(() => lines.first().locator(".builds-words").evaluate(ink)).toBeCloseTo(0.42, 2);
    const third = await lines.nth(2).evaluate(foot);
    await expect.poll(() => builds(page).evaluate(thread)).toBeCloseTo(third, 2);
  });

  test("under the mouse a line is read at once, and held until the mouse leaves", async ({ page }) => {
    await page.clock.install();
    await returning(page);
    await page.goto("/");
    await builds(page).scrollIntoViewIfNeeded();
    const lines = builds(page).locator("li");
    await expect.poll(() => lines.last().evaluate(opacity)).toBe(1);
    await lines.nth(3).hover();
    await expect(reading(page)).toHaveText("Digital products with character");
    const fourth = await lines.nth(3).evaluate(foot);
    await expect.poll(() => builds(page).evaluate(thread)).toBeCloseTo(fourth, 2);
    await runPast(page, READING_PACE * 3);
    await expect(reading(page)).toHaveText("Digital products with character");
    await page.mouse.move(0, 0);
    await runPast(page, READING_PACE);
    await expect(reading(page)).toHaveText("Experimental tools and playful prototypes");
  });

  test("takes no more room than its lines: each on a line of its own at desktop width", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const lines = builds(page).locator("li");
    const heights = await lines.evaluateAll((all) => all.map((li) => li.getBoundingClientRect().height));
    const leading = await lines.first().locator(".builds-words").evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    for (const height of heights) expect(height).toBeLessThan(leading * 1.5);
    const list = await builds(page).evaluate((ul) => ul.getBoundingClientRect().height);
    expect(list).toBeLessThan(heights.reduce((a, b) => a + b) + 4 * 20);
  });

  test("with reduced motion every line is there in full ink, with the whole thread", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page);
    await page.goto("/");
    const lines = builds(page).locator("li");
    await expect(lines).toHaveCount(5);
    await expect(builds(page)).not.toHaveAttribute("data-seen");
    await expect(builds(page)).not.toHaveAttribute("data-pace");
    await builds(page).scrollIntoViewIfNeeded();
    expect(await lines.evaluateAll((all) => all.map((li) => Number(getComputedStyle(li).opacity)))).toEqual(Array(5).fill(1));
    expect(await builds(page).locator(".builds-words").evaluateAll((all) => all.map((el) => getComputedStyle(el).color.match(/[\d.]+/g)!.length))).toEqual(Array(5).fill(3));
    expect(await builds(page).evaluate(thread)).toBe(1);
    await lines.nth(2).hover();
    await expect(builds(page).locator("li[data-read]")).toHaveCount(0);
  });
});

test.describe("what Denot builds, on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** How far down the margin the thread runs, 0 to 1. */
  const thread = (ul: Element) => {
    const transform = getComputedStyle(ul, "::after").transform;
    return transform === "none" ? 1 : Number(transform.split(",")[3]);
  };
  const reading = (page: Page) => builds(page).locator('li[data-read="now"]');
  /** Scrolls the page so that the reading line, READ_AT down the window, is `y` px down the list. */
  const readAt = (page: Page, y: number) =>
    builds(page).evaluate(
      (ul, [y, at]) => {
        const top = ul.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top + y - window.innerHeight * at, behavior: "instant" });
      },
      [y, READ_AT],
    );

  test("is read by the page's scroll: the thread's tip on the reading line, the line it is on in full ink, still while the page is", async ({ page }) => {
    await page.clock.install();
    await returning(page);
    await page.goto("/");
    const lines = builds(page).locator("li");
    await expect(lines).toHaveCount(5);
    await expect(builds(page)).toHaveAttribute("data-pace", "scroll");
    const words = await lines.locator(".builds-words").allTextContents();
    const height = await builds(page).evaluate((ul) => ul.getBoundingClientRect().height);

    // Before the list reaches the reading line: its first line read, the thread not begun.
    await readAt(page, -120);
    await expect(builds(page)).toHaveAttribute("data-seen", "in");
    for (const line of await lines.all()) await expect.poll(() => line.evaluate(opacity)).toBe(1);
    await expect(reading(page)).toHaveText(words[0]);
    await expect.poll(() => builds(page).evaluate(thread)).toBe(0);

    // Through each line: that line read, the thread's tip with the reading line.
    for (const [i, line] of (await lines.all()).entries()) {
      const middle = await line.evaluate((li) => {
        const box = li.getBoundingClientRect();
        return box.top - li.parentElement!.getBoundingClientRect().top + box.height / 2;
      });
      await readAt(page, middle);
      await expect(reading(page)).toHaveText(words[i]);
      await expect(lines.nth(i)).toHaveAttribute("data-read", "now");
      if (i) await expect(lines.nth(i - 1)).toHaveAttribute("data-read", "past");
      if (i < words.length - 1) await expect(lines.nth(i + 1)).toHaveAttribute("data-read", "next");
      // no easing after it: the tip is there at once, within a pixel
      await expect.poll(() => builds(page).evaluate(thread)).toBeCloseTo(middle / height, 2);
    }

    // Still while the page is: no clock reads it on.
    await readAt(page, height * 0.5);
    const held = await reading(page).textContent();
    await runClock(page, READING_PACE * 3);
    await expect(reading(page)).toHaveText(held!);

    // A tap on a line holds nothing: the scroll alone reads it.
    const first = (await lines.first().boundingBox())!;
    await page.touchscreen.tap(first.x + first.width / 2, first.y + first.height / 2);
    await runClock(page, 200);
    await expect(reading(page)).toHaveText(held!);

    // Past the list: the last line read, the whole thread drawn.
    await readAt(page, height + 120);
    await expect(reading(page)).toHaveText(words[words.length - 1]);
    await expect.poll(() => builds(page).evaluate(thread)).toBe(1);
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
    // drawn, not read: the link is named already (content's alternative text is "")
    expect(await slip()).toEqual({ words: '"GitHub" / ""', opacity: 0 });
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
