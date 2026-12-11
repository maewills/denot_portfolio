import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import { AnalyticsRecorder } from "./support/analytics";
import { frames, hydrated } from "./support/settle";
import { returning, starsGone } from "./support/visitor";

/**
 * The Experience Design slider (src/components/home/BeforeAfterSlider.tsx): the
 * page's edge can be moved with a mouse, a finger, a trackpad's sideways
 * swipe and the keyboard, and a vertical swipe on a phone still scrolls. The
 * page is its season's colour, solid, with the world's letters showing
 * through it; the cat keeps its share of a wider screen. Its words stand
 * clear of the season's ground at its foot and of the flower in its corner,
 * in short windows and tall.
 */

// nothing reaches PostHog or GA from these checks
test.beforeEach(async ({ page }) => {
  await AnalyticsRecorder.attach(page);
});

const slider = (page: Page) => page.getByRole("slider");
const value = async (page: Page) => Number(await slider(page).getAttribute("aria-valuenow"));

async function open(page: Page) {
  await returning(page);
  await page.goto("/");
  await page.locator("#experience-design").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById("experience-design")!.scrollIntoView({ block: "start" }));
  await expect(slider(page)).toHaveAttribute("aria-valuenow", "70");
}

test("the page rests at seventy percent, and the mouse carries its edge", async ({ page }) => {
  await open(page);
  const box = (await slider(page).boundingBox())!;
  const y = box.y + 200;
  await page.mouse.move(box.x + box.width * 0.5, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => value(page)).toBe(20);
  // the clip follows the same edge
  const clip = await page.locator(".img-wrap.is-after").evaluate((el) => (el as HTMLElement).style.clipPath);
  expect(clip).toContain(`${Math.round(box.width * 0.8)}px`);
});

test("the keyboard moves it, to both ends, and it says where its edge is in words", async ({ page }) => {
  await open(page);
  await expect(slider(page)).toHaveAccessibleName("Slide the page to see the world beneath");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "70% page, 30% world beneath");
  await slider(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => value(page)).toBe(65);
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "65% page, 35% world beneath");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => value(page)).toBe(75);
  await page.keyboard.press("Home");
  await expect.poll(() => value(page)).toBe(0);
  await page.keyboard.press("End");
  await expect.poll(() => value(page)).toBe(100);
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "100% page, 0% world beneath");
});

test("a trackpad's sideways swipe moves it; an up-and-down one is left to the page", async ({ page }) => {
  await open(page);
  const box = (await slider(page).boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + 200);
  await page.mouse.wheel(box.width * 0.2, 0);
  await expect.poll(() => value(page)).toBe(50);
  await page.mouse.wheel(0, 40);
  expect(await value(page)).toBe(50);
});

test("the page is its season's colour, solid, with the world's letters seen through it, letter for letter", async ({ page }) => {
  await open(page);
  // nothing of the dark world under it can muddy it
  const fill = await page.locator(".img-wrap.is-after").evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(fill).toMatch(/^linear-gradient\(/);
  expect(fill).not.toContain("rgba(");
  // the ghost is the world's six words again, hidden from a screen reader, in the same places
  // (one line of words, a word or two to a line: a span each)
  const ghost = page.locator(".xd-ghost");
  await expect(ghost).toHaveAttribute("aria-hidden", "true");
  const world = page.locator(".img-wrap.is-before p > span");
  await expect(world).toHaveCount(6);
  await expect(ghost.locator("p > span")).toHaveText(await world.allTextContents());
  const boxes = async (selector: string) =>
    page.locator(selector).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as Record<string, number>));
  const [seen, under] = [await boxes(".xd-ghost p > span"), await boxes(".img-wrap.is-before p > span")];
  expect(seen).toHaveLength(6);
  seen.forEach((box, i) => {
    for (const side of ["x", "y", "width", "height"]) expect(Math.abs(box[side] - under[i][side]), `word ${i + 1} ${side}`).toBeLessThan(0.5);
  });
});

test("the wash holds, and the ghost stays faint, as far as the words go and no further", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await open(page);
  const [end, right] = await page.evaluate(() => {
    const after = document.querySelector<HTMLElement>(".img-wrap.is-after")!;
    const words = document.querySelector(".xd-words")!.getBoundingClientRect();
    return [after.style.getPropertyValue("--words-end"), words.right - after.getBoundingClientRect().left];
  });
  // measured, not the column's widest (2rem + 40% = 1056px on this screen)
  expect(end).toBe(`${Math.ceil(right)}px`);
  expect(right).toBeLessThan(1056);
});

test.describe("the cat", () => {
  const cat = (page: Page) => page.locator('#experience-design img[src*="cat.webp"]');

  test("is drawn at its own size on a laptop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const box = (await cat(page).boundingBox())!;
    expect(Math.round(box.width)).toBe(1152);
  });

  test("grows with a wider screen, as far as its height allows, and keeps its place", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await open(page);
    const wrap = (await page.locator(".before-after-wrap").boundingBox())!;
    const box = (await cat(page).boundingBox())!;
    // 80% of the width would be 1536px; 135% of the height, 1458px, is the less
    expect(Math.round(box.width)).toBe(1458);
    // the same place around it as at 1152px: 200px and 300px past the corner, scaled
    expect(box.x + box.width - (wrap.x + wrap.width)).toBeCloseTo(1458 * (200 / 1152), 0);
    expect(box.y + box.height - (wrap.y + wrap.height)).toBeCloseTo(1458 * (300 / 1152), 0);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });

  /** A finger, as pointer events: down at (x0, y0), across to (x1, y1), up. */
  async function swipe(page: Page, from: [number, number], to: [number, number]) {
    await slider(page).evaluate(
      (el, [x0, y0, x1, y1]) => {
        const send = (type: string, x: number, y: number) =>
          el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true }));
        send("pointerdown", x0, y0);
        for (let i = 1; i <= 6; i++) send("pointermove", x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6);
        send("pointerup", x1, y1);
      },
      [...from, ...to],
    );
  }

  test("a finger slides the edge from wherever it lands, further than it travels", async ({ page }) => {
    await open(page);
    const box = (await slider(page).boundingBox())!;
    // put down well away from the edge, and travel a fifth of the width leftwards
    await swipe(page, [box.x + box.width * 0.3, box.y + 200], [box.x + box.width * 0.1, box.y + 200]);
    // 70 - 20 x 1.25
    await expect.poll(() => value(page)).toBe(45);
  });

  test("a tap sends the edge to that spot", async ({ page }) => {
    await open(page);
    const box = (await slider(page).boundingBox())!;
    await swipe(page, [box.x + box.width * 0.25, box.y + 200], [box.x + box.width * 0.25, box.y + 200]);
    await expect.poll(() => value(page)).toBe(25);
  });

  test("the cat is drawn at its phone size, and the page's words read over its own colour", async ({ page }) => {
    await open(page);
    const box = (await page.locator('#experience-design img[src*="cat.webp"]').boundingBox())!;
    expect(Math.round(box.width)).toBe(380);
    // the wash holds under the words, which take more of a phone's width,
    // as far as they go, and eases into the panel's colour only at the edge
    const after = page.locator(".img-wrap.is-after");
    const [pageBox, wordsBox] = await Promise.all([after.boundingBox(), page.locator(".xd-words").boundingBox()]);
    const end = Math.ceil(wordsBox!.x + wordsBox!.width - pageBox!.x);
    expect(end / pageBox!.width).toBeGreaterThan(0.6);
    const fill = await after.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(fill).toMatch(new RegExp(`\\) ${end}px, rgb\\([^)]+\\) 100%\\)$`));
  });

  test("the area leaves vertical scrolling to the browser", async ({ page }) => {
    await open(page);
    await expect(slider(page)).toHaveCSS("touch-action", "pan-y");
  });
});

test.describe("the page's words, clear of the ground", () => {
  type Box = { x: number; y: number; width: number; height: number; text: string };

  /** The panel brought down to the foot of the window, the ground drawn,
   *  every picture in it loaded and the page at rest. */
  async function atTheFoot(page: Page, width: number, height: number) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    // below 768 px the footer swaps to the phone's ground once script has run
    await hydrated(page);
    await starsGone(page);
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const panel = document.querySelector(".img-wrap.is-after")!.getBoundingClientRect();
      window.scrollBy(0, panel.bottom - window.innerHeight);
    });
    await expect
      .poll(() => page.locator("footer img").evaluateAll((all) => all.every((img) => !img.getBoundingClientRect().height || (img as HTMLImageElement).naturalWidth > 0)))
      .toBe(true);
    await frames(page, 3);
  }

  /** How much of a box changes when the ground is hidden: the share of its pixels. */
  async function pixels(page: Page, box: Box) {
    const clip = { x: Math.max(0, box.x), y: box.y, width: Math.floor(box.width), height: Math.floor(box.height) };
    return (await sharp(await page.screenshot({ clip })).removeAlpha().raw().toBuffer()) as Buffer;
  }
  const changed = (a: Buffer, b: Buffer) => {
    let count = 0;
    for (let i = 0; i < a.length; i += 3) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) count++;
    return count / (a.length / 3);
  };

  // short windows, where the words and the ground once met, and tall ones
  const WINDOWS = [[1024, 600], [1280, 720], [1366, 768], [1440, 700], [1440, 900], [1920, 1080], [390, 664], [390, 844]] as const;

  for (const season of ["autumn", "winter", "spring", "summer"]) {
    test(`in ${season}: the ground covers no word, and the flower in the corner none either`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await returning(page, {}, { season });
      for (const [width, height] of WINDOWS) {
        const where = `${width} x ${height}`;
        await atTheFoot(page, width, height);
        const seen = await page.evaluate(() => {
          const box = (r: DOMRect) => ({ x: r.left, y: r.top, width: r.width, height: r.height });
          const panel = document.querySelector(".img-wrap.is-after")!.getBoundingClientRect();
          const corner = document.querySelector(".img-wrap.is-after .orn-corner")!.getBoundingClientRect();
          const words = document.querySelector(".xd-words")!.getBoundingClientRect();
          const bar = document.querySelector("[data-ground-ceiling]")!.getBoundingClientRect().bottom;
          // every line of the words in the window, below the nav's bar: the heading's and the paragraphs'
          const lines = [...document.querySelectorAll(".xd-words h2, .xd-words p")].flatMap((p) => {
            const range = document.createRange();
            range.selectNodeContents(p);
            return [...range.getClientRects()]
              .filter((line) => line.width > 1 && line.top >= bar && line.bottom <= window.innerHeight)
              .map((line) => ({ ...box(line), text: p.textContent!.slice(0, 30) }));
          });
          return { panel: box(panel), cornerBottom: corner.bottom, words: box(words), lines, last: [...document.querySelectorAll(".xd-words p")].at(-1)!.textContent };
        });
        // the whole of the words on the panel, below its corner's flower
        expect(seen.words.y, `${where}: the words start below the flower`).toBeGreaterThanOrEqual(seen.cornerBottom);
        expect(seen.words.y + seen.words.height, `${where}: and end on the panel`).toBeLessThanOrEqual(seen.panel.y + seen.panel.height);
        // the closing line is among those checked: the panel's foot is at the window's
        expect(seen.lines.some((line) => seen.last!.startsWith(line.text)), where).toBe(true);
        const drawn = await Promise.all(seen.lines.map((line) => pixels(page, line)));
        await page.locator("footer").evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
        await frames(page);
        const bare = await Promise.all(seen.lines.map((line) => pixels(page, line)));
        seen.lines.forEach((line, i) => expect(changed(drawn[i], bare[i]), `${where}: the ground over "${line.text}"`).toBeLessThan(0.005));
      }
    });
  }

  test("the panel is the window's height in a usual window, and grows in a short one only as far as the words need", async ({ page }) => {
    await returning(page, {}, { season: "autumn" });
    for (const [width, height, grows] of [[1440, 900, false], [1920, 1080, false], [390, 844, false], [1280, 720, true], [1440, 700, true]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await hydrated(page);
      const panel = page.locator(".img-wrap.is-after");
      // measured: the section is told how tall the words are
      await expect(page.locator("#experience-design")).toHaveAttribute("style", /--words-height: \d+px/);
      const tall = (await panel.boundingBox())!.height;
      const least = width < 768 ? height * 0.7 : height;
      if (!grows) expect(tall, `${width} x ${height}`).toBeCloseTo(least, 0);
      else {
        expect(tall, `${width} x ${height}`).toBeGreaterThan(least);
        expect(tall - least, `${width} x ${height}`).toBeLessThan(140);
      }
    }
  });
});
