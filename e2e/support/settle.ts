/**
 * Waiting on what the page does, never on the wall clock: frames drawn,
 * hydration, the page's own timers (run on Playwright's clock) and its
 * animations. A spec that must show something did *not* happen runs the
 * page's clock past the moment it would have, so the answer comes at once
 * and does not race a slow machine.
 */
import { expect, type Locator, type Page } from "@playwright/test";

/** Waits for the page to draw `count` frames: by then a scroll, a click, a
 *  class or an observer it set going has been handled and painted. */
export async function frames(page: Page, count = 2): Promise<void> {
  await page.evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    count,
  );
}

/** Waits until React has hydrated the page (its nodes carry React's own
 *  keys) and run the effects of that first commit. */
export async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const node = document.querySelector("main") ?? document.body;
    return Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
  });
  await frames(page);
}

/** How far `runClock` moves the page's clock at a time: the most one frame
 *  counts for in a drift's own clock (MAX_FRAME_MS, src/lib/season/scene/drift.ts). */
export const RUN_STEP_MS = 100;

/**
 * Runs the page's clock (it must be installed, `page.clock.install`) `ms` on
 * from now, `RUN_STEP_MS` at a time. Each step fires every timer then due and
 * draws one frame, so a timer set by another still fires on the way, and a
 * drift or GSAP, which keep time by the frames they draw, keep it whole.
 *
 * Use it, never `clock.runFor`, which draws every 16 ms frame in between, one
 * at a time: the seasons' scenery draws on each, and on a busy machine (CI's)
 * eight seconds of them took half a minute and ran tests out of time.
 */
export async function runClock(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= RUN_STEP_MS) await page.clock.fastForward(Math.min(RUN_STEP_MS, left));
}

/**
 * Runs the page's clock `ms` on (`runClock`), once the page has hydrated and
 * set its timers; then lets it draw what they did.
 */
export async function runPast(page: Page, ms: number): Promise<void> {
  await hydrated(page);
  await runClock(page, ms);
  await frames(page);
}

/** Waits until every animation on `target` and inside it that ends has
 *  ended (a CSS transition, keyframes, or the Web Animations API). */
export async function animationsDone(target: Locator): Promise<void> {
  await target.evaluate((element) =>
    Promise.all(
      element
        .getAnimations({ subtree: true })
        .filter((run) => Number.isFinite(run.effect?.getComputedTiming().endTime ?? Infinity))
        .map((run) => run.finished.catch(() => undefined)),
    ),
  );
}

/**
 * Scrolls `target` into view and waits until it rests there in full sight:
 * every entrance around it (`[data-enter]`, docs/entrances.md) risen to full
 * ink and its place. An inside page's pieces are drawn unseen until they
 * rise, but keep their boxes, so Playwright counts a waiting piece as
 * visible and will press it; the rise then carries it 30px down and back,
 * and a press aimed a moment before lands on whatever was under it. A
 * visitor can only press what they can see: press nothing on an inside page
 * before this. Where nothing rises (a touch screen, reduced motion) it
 * returns at once. Not with the page's clock installed, which holds the
 * rise still.
 */
export async function risen(target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      target.evaluate((element) => {
        for (let node: Element | null = element; node; node = node.parentElement) {
          if (!node.matches("[data-enter]")) continue;
          const style = getComputedStyle(node);
          const moved = style.transform !== "none" && new DOMMatrix(style.transform);
          if (style.opacity !== "1" || (moved && (moved.m41 !== 0 || moved.m42 !== 0))) return false;
        }
        return true;
      }),
    )
    .toBe(true);
}

/** Scrolls by `by` at once and waits for the page to have heard it (or,
 *  at the end of the page with nowhere to go, for a frame to pass). */
export async function jumpBy(page: Page, by: number): Promise<void> {
  await page.evaluate(
    (y) =>
      new Promise<void>((resolve) => {
        const from = window.scrollY;
        window.addEventListener("scroll", () => resolve(), { once: true });
        window.scrollBy({ top: y, behavior: "instant" });
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollY === from && resolve()));
      }),
    by,
  );
}

/** Waits until the page has stopped scrolling (a smooth scroll come to rest). */
export async function scrollRest(page: Page): Promise<number> {
  let last = Number.NaN;
  await expect
    .poll(
      async () => {
        const now = await page.evaluate(() => window.scrollY);
        const still = now === last;
        last = now;
        return still;
      },
      { intervals: [100, 250] },
    )
    .toBe(true);
  return last;
}

/**
 * Holds the pointer still for longer than `ms` of real time. Only for what
 * the page reads from its events' own times (a flick's speed), which no
 * clock of Playwright's can run on: everything else waits on a signal.
 */
export async function holdStill(page: Page, ms: number): Promise<void> {
  const from = await page.evaluate(() => performance.now());
  await page.waitForFunction((at) => performance.now() > at, from + ms + 20, { polling: "raf" });
}

/** PostHog sends what it has queued every 3 s, GA4 within 5 s: past both. */
export const ANALYTICS_FLUSH_MS = 10_000;

/**
 * Whatever analytics had queued has gone, or would have: the page's clock
 * (installed) run past both tools' batching. The page's answer comes back
 * after every request it made meanwhile, so a recorder has heard them all.
 */
export async function flushed(page: Page): Promise<void> {
  await runPast(page, ANALYTICS_FLUSH_MS);
}
