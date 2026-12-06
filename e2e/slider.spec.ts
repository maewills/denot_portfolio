import { expect, test, type Page } from "@playwright/test";

import { AnalyticsRecorder, banner, essentialOnly } from "./support/analytics";

/**
 * The Experience Design slider (src/components/home/BeforeAfterSlider.tsx): the
 * page's edge can be moved with a mouse, a finger, a trackpad's sideways
 * swipe and the keyboard, and a vertical swipe on a phone still scrolls.
 */

// nothing reaches PostHog or GA from these checks
test.beforeEach(async ({ page }) => {
  await AnalyticsRecorder.attach(page);
});

const slider = (page: Page) => page.getByRole("slider");
const value = async (page: Page) => Number(await slider(page).getAttribute("aria-valuenow"));

async function open(page: Page) {
  await page.goto("/");
  if (await banner(page).isVisible().catch(() => false)) await essentialOnly(page);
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

test("the keyboard moves it, to both ends", async ({ page }) => {
  await open(page);
  await slider(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => value(page)).toBe(65);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => value(page)).toBe(75);
  await page.keyboard.press("Home");
  await expect.poll(() => value(page)).toBe(0);
  await page.keyboard.press("End");
  await expect.poll(() => value(page)).toBe(100);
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

  test("the area leaves vertical scrolling to the browser", async ({ page }) => {
    await open(page);
    await expect(slider(page)).toHaveCSS("touch-action", "pan-y");
  });
});
