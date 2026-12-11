import { expect, test, type Page } from "@playwright/test";

import { AnalyticsRecorder } from "./support/analytics";
import { bookmark } from "./support/seasons";
import { animationsDone } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * The home page's first scroll (src/components/home/TitleFlight.tsx): the hero
 * title travels up into the nav and becomes the logo.
 */

// nothing reaches PostHog or GA from these checks
test.beforeEach(async ({ page }) => {
  await AnalyticsRecorder.attach(page);
});

const state = (page: Page) => page.evaluate(() => document.documentElement.dataset.title ?? null);
const logo = (page: Page) => page.locator("[data-nav-logo]");
const heading = (page: Page) => page.locator("[data-hero-title]");
const copy = (page: Page) => page.locator(".title-flight");
const scrollTo = (page: Page, share: number) =>
  page.evaluate((s) => window.scrollTo({ top: window.innerHeight * s, behavior: "instant" }), share);

async function home(page: Page) {
  await returning(page);
  await page.goto("/");
  await titleShown(page);
}

/** Waits for the intro to have shown the whole title, at rest, ready to fly. */
async function titleShown(page: Page) {
  await expect.poll(() => state(page)).toBe("resting");
  // the intro has to have shown the whole title before it can fly
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = document.querySelector<HTMLElement>("[data-hero-title]")!;
          const letters = h.querySelectorAll<HTMLElement>(".split-char");
          const last = letters.length ? letters[letters.length - 1] : h;
          // and stopped moving: a touch screen's fade up carries the heading
          // the last few pixels after it is all but opaque (Hero.tsx), and a
          // page that loads quickly is measured while it still rises
          const rising = document
            .getAnimations()
            .some((a) => a instanceof CSSTransition && a.playState === "running" && a.effect instanceof KeyframeEffect && a.effect.target?.contains(h));
          return Number(getComputedStyle(last).opacity) > 0.9 && Number(getComputedStyle(h).opacity) > 0.9 && !rising;
        }),
      { timeout: 12_000 },
    )
    .toBe(true);
}

for (const size of [
  { name: "a desktop", width: 1440, height: 900, touch: false },
  { name: "a phone", width: 390, height: 844, touch: false },
  // a phone as phones are: a touch screen, whose intro fades the heading in
  // as a whole (Hero.tsx) rather than letter by letter
  { name: "a touch phone", width: 390, height: 664, touch: true },
]) {
  test.describe(`on ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, ...(size.touch ? { isMobile: true, hasTouch: true } : {}) });

    test("the title is the logo until the page is scrolled, then takes its place in the nav", async ({ page }) => {
      await home(page);
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).toBeVisible();
      await expect(copy(page)).toBeHidden();

      // on the way
      await scrollTo(page, 0.275);
      await expect.poll(() => state(page)).toBe("flying");
      await expect(copy(page)).toBeVisible();
      await expect(copy(page)).toHaveText("Denot");
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).toHaveCSS("opacity", "0");
      const mid = (await copy(page).boundingBox())!;

      // landed
      await scrollTo(page, 1);
      await expect.poll(() => state(page)).toBe("landed");
      await expect(logo(page)).toBeVisible();
      await expect(copy(page)).toBeHidden();
      const placed = (await logo(page).boundingBox())!;
      const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
      expect(mid.height).toBeGreaterThan(placed.height);
      // never above the nav's own line, and never off the screen
      expect(middle(mid)).toBeGreaterThanOrEqual(middle(placed) - 3);

      // the last moment of the flight lies on the logo
      await scrollTo(page, 0.5499);
      await expect.poll(() => state(page)).toBe("flying");
      const last = (await copy(page).boundingBox())!;
      expect(Math.abs(last.x - placed.x)).toBeLessThan(2);
      expect(Math.abs(middle(last) - middle(placed))).toBeLessThan(2);
      expect(Math.abs(last.width - placed.width)).toBeLessThan(4);

      // and back again
      await scrollTo(page, 0);
      await expect.poll(() => state(page)).toBe("resting");
      await expect(logo(page)).toBeHidden();
      await expect(heading(page)).not.toHaveCSS("opacity", "0");
    });
  });
}

test.describe("on a touch phone, scrolled a little at a time", () => {
  test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

  /** The flight one frame after the page is scrolled to `y`. */
  const frameAt = (page: Page, y: number) =>
    page.evaluate(
      (y) =>
        new Promise<{ state?: string; heading: number; prehead: number; want: number; middle: number; height: number }>((done) => {
          window.scrollTo({ top: y, behavior: "instant" });
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const root = document.documentElement;
              const box = document.querySelector(".title-flight")!.getBoundingClientRect();
              const p = Number(getComputedStyle(root).getPropertyValue("--title-p")) || 0;
              done({
                state: root.dataset.title,
                heading: Number(getComputedStyle(document.querySelector("[data-hero-title]")!).opacity),
                prehead: Number(getComputedStyle(document.querySelector(".hero-prehead")!).opacity),
                want: Math.max(0, 1 - p * 3),
                middle: box.top + box.height / 2,
                height: box.height,
              });
            }),
          );
        }),
      y,
    );

  test("flies the whole way without flickering back, one title at a time, the line above clearing in step", async ({ page }) => {
    await home(page);
    const span = await page.evaluate(() => document.documentElement.clientHeight * 0.55);
    let last = { middle: Infinity, height: Infinity };
    for (let y = 4; y < span - 2; y += 6) {
      const at = await frameAt(page, y);
      // flying at every step: never thrown back to the start while scrolled
      expect(at.state, `at ${y}px`).toBe("flying");
      // the heading gone at once, never fading out under the flying copy
      expect(at.heading, `at ${y}px`).toBe(0);
      // the line above the title clears in step with the scroll, never behind it
      expect(Math.abs(at.prehead - at.want), `at ${y}px`).toBeLessThan(0.01);
      // only ever rising and shrinking: no jump back
      expect(at.middle, `at ${y}px`).toBeLessThanOrEqual(last.middle + 0.5);
      expect(at.height, `at ${y}px`).toBeLessThanOrEqual(last.height + 0.5);
      last = at;
    }
    // and back at the top, the heading at once
    const top = await frameAt(page, 0);
    expect(top.state).toBe("resting");
    expect(top.heading).toBe(1);
  });

  test("stands still as a phone's toolbar slides away mid-scroll", async ({ page }) => {
    await home(page);
    const before = await frameAt(page, 90);
    expect(before.state).toBe("flying");
    // Safari's toolbar going away makes the window taller, not the page
    const after = await page.evaluate(
      () =>
        new Promise<{ middle: number; height: number }>((done) => {
          Object.defineProperty(window, "innerHeight", { value: window.innerHeight + 84, configurable: true });
          window.dispatchEvent(new Event("resize"));
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const box = document.querySelector(".title-flight")!.getBoundingClientRect();
              done({ middle: box.top + box.height / 2, height: box.height });
            }),
          );
        }),
    );
    expect(after.middle).toBeCloseTo(before.middle, 1);
    expect(after.height).toBeCloseTo(before.height, 1);
  });
});

test.describe("on a phone, the season bookmark out", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  /**
   * What is drawn on top at the middle of where the flying copy and `over`
   * meet, once the scroll has moved the copy there: the copy, or `over`.
   * The copy takes no taps, so it is made to for the question (the browser
   * finds what is under a point in the order it paints). Null if they do
   * not meet at this scroll.
   */
  const onTop = (page: Page, over: string, y: number) =>
    page.evaluate(
      ({ over, y }) =>
        new Promise<"copy" | "over" | "other" | null>((done) => {
          window.scrollTo({ top: y, behavior: "instant" });
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const copy = document.querySelector<HTMLElement>(".title-flight")!;
              const target = document.querySelector(over)!;
              const a = copy.getBoundingClientRect();
              const b = target.getBoundingClientRect();
              const left = Math.max(a.left, b.left);
              const right = Math.min(a.right, b.right);
              const top = Math.max(a.top, b.top);
              const bottom = Math.min(a.bottom, b.bottom);
              if (right - left < 8 || bottom - top < 8) return done(null);
              copy.style.pointerEvents = "auto";
              const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
              copy.style.pointerEvents = "";
              done(hit === copy ? "copy" : hit && target.contains(hit) ? "over" : "other");
            }),
          );
        }),
      { over, y },
    );

  test("the title flies in the bar, under the bookmark and behind the picker, never over either", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
      } catch {}
    });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await animationsDone(bookmark(page));
    await titleShown(page);
    // in the bar's own layer, so it can pass beneath what hangs from it
    expect(await copy(page).evaluate((el) => el.parentElement?.tagName)).toBe("NAV");

    const span = await page.evaluate(() => document.documentElement.clientHeight * 0.55);
    const seen = { sheet: [] as string[], picker: [] as string[] };
    for (let y = 6; y < span - 2; y += 12) {
      const sheet = await onTop(page, ".season-bookmark .bm-paper", y);
      if (sheet) seen.sheet.push(sheet);
      const picker = await onTop(page, '[data-season-controls="nav"] .season-picker', y);
      if (picker) seen.picker.push(picker);
    }
    await expect(bookmark(page)).toBeVisible();
    // the flight crosses both on its way up, and passes under each every time
    expect(seen.sheet.length).toBeGreaterThan(0);
    expect(seen.picker.length).toBeGreaterThan(0);
    expect(new Set(seen.sheet)).toEqual(new Set(["over"]));
    expect(new Set(seen.picker)).toEqual(new Set(["over"]));
  });
});

test("the logo in the nav is out of reach of the keyboard until it has landed", async ({ page }) => {
  await home(page);
  expect(await logo(page).evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  await scrollTo(page, 1);
  await expect.poll(() => state(page)).toBe("landed");
  expect(await logo(page).evaluate((el) => (el as HTMLElement).inert)).toBe(false);
});

test("with reduced motion nothing flies: the logo is in the nav from the start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await returning(page);
  await page.goto("/");
  await expect(logo(page)).toBeVisible();
  expect(await state(page)).toBeNull();
  await expect(copy(page)).toHaveCount(0);
});

/** Every transform written on the nav's logo, from the first frame of the page. */
async function watchLogo(page: Page) {
  await page.addInitScript(() => {
    const moves: string[] = [];
    (window as unknown as { logoMoves: string[] }).logoMoves = moves;
    new MutationObserver((records) => {
      for (const r of records) {
        const el = r.target as HTMLElement;
        if (el.matches?.("[data-nav-logo]") && el.style.transform) moves.push(el.style.transform);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
  });
  return () => page.evaluate(() => (window as unknown as { logoMoves: string[] }).logoMoves);
}

/** The nav's entrance over (Nav.tsx, its GSAP tweens): every piece it brought in is fully in. */
async function navIn(page: Page) {
  await expect
    .poll(() =>
      page.locator("nav[data-entrance]").evaluate((nav) => {
        const brought = [...nav.querySelectorAll<HTMLElement>("*")].filter((el) => el.style.opacity !== "" && !el.closest("[data-nav-logo]"));
        return brought.length > 0 && brought.every((el) => el.style.opacity === "1" && !/translate\(0px, -/.test(el.style.transform));
      }),
    )
    .toBe(true);
}

test("the logo stands still where the title lands: on the home page the flight is its entrance", async ({ page }) => {
  const moves = await watchLogo(page);
  await home(page);
  // sent up the moment it can fly, while the rest of the nav is still coming in
  await scrollTo(page, 0.5499);
  await expect.poll(() => state(page)).toBe("flying");
  const last = (await copy(page).boundingBox())!;
  // The nav comes in 2 s after it mounts, over 0.7 s; the flight mounts with
  // it, so once the nav is in, any entrance of the logo's own would have been written.
  await navIn(page);
  expect(await moves()).toEqual([]);
  // and the title's last frame lies where the logo stays
  const placed = (await logo(page).boundingBox())!;
  const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
  expect(Math.abs(middle(last) - middle(placed))).toBeLessThan(2);
  expect(Math.abs(last.x - placed.x)).toBeLessThan(2);
});

test("other pages have their logo at once, coming down into place", async ({ page }) => {
  const moves = await watchLogo(page);
  await page.goto("/about");
  await expect(logo(page)).toBeVisible();
  expect(await state(page)).toBeNull();
  await expect.poll(async () => (await moves()).some((m) => m.includes("-"))).toBe(true);
});
