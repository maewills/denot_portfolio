import { devices, expect, test, type Page } from "@playwright/test";

import { ENTER_ANYWAY_FADE_MS, ENTER_ANYWAY_MS, NO_SCRIPT_CSS } from "../src/lib/motion/entrance";
import { animationsDone } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * Entrances (docs/entrances.md): what script brings in is unseen from the
 * very first paint, so nothing on a page shows, goes and comes back. That
 * flash was on every first load, and as the home page started again in a new
 * season: the server drew the hero's words, the nav and each Reveal visible,
 * script hid them once it loaded, then brought them in.
 *
 * `watch` records, on every frame from the first paint, how visible each
 * piece is: its opacity times every ancestor's, or -1 while it is not drawn
 * at all (a menu that is shut). Each piece is named for the kind of entrance
 * it is in ("motion", "desktop"; "motion/flight" for the home page's logo).
 */

/** Everything an entrance brings in, and the hero title's letters. */
const PIECES = "[data-enter], #hero .split-char";
/** How long each frame is recorded for (ms): past the moment CSS stops
 *  waiting for script, so a flash then is caught too. */
const WATCH_MS = ENTER_ANYWAY_MS + ENTER_ANYWAY_FADE_MS + 700;

/** How much longer than its time a recording waits for fades still running to end (ms). */
const SETTLE_MS = 5_000;

type Frame = { t: number; seen: Record<number, number> };
type Watched = { frames: Frame[]; names: string[]; done: boolean };

/**
 * Records every frame for `ms`. With `settle`, it records on past `ms` until
 * every fade that ends has ended (SETTLE_MS at most), for a test that reads
 * where the pieces came to rest: `ms` counts from the page's start, the CSS
 * clock from when its stylesheet came, and on a slow machine that is later.
 * Without it, a recording never runs past `ms` into what the page does next.
 */
async function watch(page: Page, ms = WATCH_MS, { settle = false } = {}) {
  await page.addInitScript(
    ({ selector, ms, settle }) => {
      const keys = new Map<Element, number>();
      const names: string[] = [];
      const frames: { t: number; seen: Record<number, number> }[] = [];
      const visible = (el: Element) => {
        if (!el.checkVisibility()) return -1;
        if (!el.checkVisibility({ visibilityProperty: true })) return 0;
        let opacity = 1;
        for (let at: Element | null = el; at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
        return Math.round(opacity * 1000) / 1000;
      };
      const name = (el: Element) => {
        const id = el.id ? `#${el.id}` : "";
        const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}` : "";
        const kind = el.closest("[data-entrance]")?.getAttribute("data-entrance") ?? "none";
        const as = el.getAttribute("data-enter") ? `/${el.getAttribute("data-enter")}` : "";
        return `${kind}${as}: ${el.tagName.toLowerCase()}${id}${cls} "${(el.textContent ?? "").trim().slice(0, 24)}"`;
      };
      const start = performance.now();
      const tick = () => {
        const seen: Record<number, number> = {};
        document.querySelectorAll(selector).forEach((el) => {
          if (!keys.has(el)) {
            keys.set(el, names.length);
            names.push(name(el));
          }
          seen[keys.get(el)!] = visible(el);
        });
        frames.push({ t: Math.round(performance.now() - start), seen });
        const ran = performance.now() - start;
        const fading = () => document.getAnimations().some((run) => run.playState === "running" && Number.isFinite(run.effect?.getComputedTiming().endTime ?? Infinity));
        if (ran < ms || (ran < ms + settle && fading())) requestAnimationFrame(tick);
        else watched.done = true;
      };
      const watched = { frames, names, done: false };
      requestAnimationFrame(tick);
      Object.assign(window, { __watched: watched });
    },
    { selector: PIECES, ms, settle: settle ? SETTLE_MS : 0 },
  );
}

const watched = (page: Page) => page.evaluate(() => (window as unknown as { __watched: Watched }).__watched);

/** Waits for the recording `watch` began on this page to end. */
async function recorded(page: Page): Promise<Watched> {
  await page.waitForFunction(() => (window as unknown as { __watched?: Watched }).__watched?.done, null, { timeout: 60_000 });
  return watched(page);
}

/** Waits until the recording has run `ms` on from this moment in the page. */
async function recordedFor(page: Page, ms: number): Promise<Watched> {
  const until = await page.evaluate((more) => performance.now() + more, ms);
  await page.waitForFunction((at) => performance.now() >= at, until, { timeout: ms + 30_000, polling: "raf" });
  return watched(page);
}

/**
 * Waits until script has taken every drawn piece over from the CSS clock,
 * and checks it did so before the clock could have shown any of them.
 */
async function takenBeforeTheClock(page: Page): Promise<void> {
  await expect.poll(() => leftToTheClock(page)).toEqual([]);
  expect(await page.evaluate(() => performance.now())).toBeLessThan(ENTER_ANYWAY_MS);
}

/** Every piece that went from shown to less shown while drawn: the flash. */
function flashes({ frames, names }: Watched): string[] {
  const most = new Map<number, number>();
  const found: string[] = [];
  for (const { t, seen } of frames) {
    for (const [key, now] of Object.entries(seen).map(([k, v]) => [Number(k), v] as const)) {
      if (now < 0) continue;
      const before = most.get(key) ?? 0;
      if (now < before - 0.05) found.push(`${names[key]} fell from ${before} to ${now} at ${t} ms`);
      most.set(key, Math.max(before, now));
    }
  }
  return [...new Set(found.map((f) => f.replace(/ at \d+ ms$/, "")))];
}

/** The pieces showing on the first frame they were drawn in. */
function shownAtFirst({ frames, names }: Watched, only: RegExp = /./): string[] {
  const first = new Map<number, number>();
  for (const { seen } of frames) for (const [key, v] of Object.entries(seen)) if (v >= 0 && !first.has(Number(key))) first.set(Number(key), v);
  return [...first].filter(([key, v]) => v > 0 && only.test(names[key])).map(([key, v]) => `${names[key]} at ${v}`);
}

/** The drawn pieces matching `only` that are not fully shown on the last frame recorded. */
function notInAtLast({ frames, names }: Watched, only: RegExp): string[] {
  const last = frames[frames.length - 1].seen;
  return Object.entries(last)
    .filter(([key, v]) => only.test(names[Number(key)]) && v >= 0 && v < 1)
    .map(([key, v]) => `${names[Number(key)]} at ${v}`);
}

/** How many recorded pieces match `only`, so a check never passes on none. */
const count = ({ names }: Watched, only: RegExp) => names.filter((name) => only.test(name)).length;

/**
 * The drawn pieces still hidden by CSS alone: no script has taken them over
 * with a style of its own. Asked before the clock runs out, every piece
 * should be script's by then, or it would wait for the clock to show it.
 */
const leftToTheClock = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-entrance] [data-enter], [data-entrance][data-enter]")]
      .filter((el) => el.dataset.enter !== "flight" && el.checkVisibility() && getComputedStyle(el).opacity === "0" && !el.style.opacity)
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 24)}"`),
  );

test.describe("a first load, with motion", () => {
  test("the home page opens on the night alone: its words and nav come in, and never show first", async ({ page }) => {
    await returning(page);
    await watch(page);
    await page.goto("/");
    // every piece in sight is script's before the clock could show it
    await takenBeforeTheClock(page);
    const record = await recorded(page);
    expect(record.names.length).toBeGreaterThan(10);
    expect(shownAtFirst(record)).toEqual([]);
    expect(flashes(record)).toEqual([]);
    // and they do all come in: the title's letters, the words under it, the nav
    expect(count(record, /split-char/)).toBeGreaterThan(3);
    expect(notInAtLast(record, /split-char/)).toEqual([]);
    expect(count(record, /^motion: (h2|p)\.text-/)).toBe(2);
    expect(notInAtLast(record, /^motion: /)).toEqual([]);
    expect(count(record, /^motion: a\b/)).toBeGreaterThan(3); // the nav's links
  });

  test("an inside page's words rise into place, and are never drawn first", async ({ page }) => {
    await returning(page);
    await watch(page);
    await page.goto("/about");
    await takenBeforeTheClock(page);
    const record = await recorded(page);
    expect(count(record, /^desktop: /)).toBeGreaterThan(3);
    expect(shownAtFirst(record)).toEqual([]);
    expect(flashes(record)).toEqual([]);
    // what is in view has come in
    const inView = await page.locator("main [data-enter]").evaluateAll((all) =>
      all.filter((el) => el.getBoundingClientRect().bottom < window.innerHeight * 0.8).map((el) => getComputedStyle(el).opacity),
    );
    expect(inView.length).toBeGreaterThan(0);
    expect(new Set(inView)).toEqual(new Set(["1"]));
  });

  test("a page loaded part way down shows the section there without a flash", async ({ page }) => {
    await returning(page);
    await watch(page, 3000);
    await page.goto("/#about");
    expect(flashes(await recorded(page))).toEqual([]);
  });

  test.describe("on a phone", () => {
    // the phone's screen and touch, in this project's browser
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

    test("the home page opens on the night alone, and its words never show first", async ({ page }) => {
      await returning(page);
      await watch(page);
      await page.goto("/");
      await takenBeforeTheClock(page);
      const record = await recorded(page);
      // the opening plays on a phone too: its words and the nav wait in the dark
      expect(shownAtFirst(record, /^motion: /)).toEqual([]);
      expect(flashes(record)).toEqual([]);
      expect(notInAtLast(record, /^motion: /)).toEqual([]);
      // the sections below rise only on a desktop: here they are simply there
      expect(count(record, /^desktop: /)).toBeGreaterThan(3);
      expect(notInAtLast(record, /^desktop: /)).toEqual([]);
    });

    test("an inside page is simply there: nothing rises on a touch screen, so nothing waits", async ({ page }) => {
      await returning(page);
      await watch(page, 1500);
      await page.goto("/about");
      const record = await recorded(page);
      expect(flashes(record)).toEqual([]);
      expect(count(record, /^desktop: /)).toBeGreaterThan(3);
      expect(shownAtFirst(record, /^desktop: /)).toHaveLength(count(record, /^desktop: /));
    });
  });
});

test.describe("the home page starting again in a new season", () => {
  test("puts its pieces away with the day, falls to the very night the new page opens on, and opens without a flash", async ({ page }) => {
    await returning(page);
    // the dusk, on every frame, kept across the reload
    await page.addInitScript(() => {
      const tick = () => {
        const night = document.querySelector<HTMLElement>(".season-night");
        const opacity = night ? Number(getComputedStyle(night).opacity) : 0;
        if (night && opacity > 0) {
          let pieces = 0;
          document.querySelectorAll("[data-enter], .cookie-pocket").forEach((el) => {
            if (el.checkVisibility({ visibilityProperty: true })) pieces = Math.max(pieces, Number(getComputedStyle(el).opacity));
          });
          window.sessionStorage.setItem("e2e-dusk", JSON.stringify({ opacity, background: getComputedStyle(night).backgroundImage, pieces }));
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto("/");
    // the opening over: the night lifted, and everything that came in, in
    await page.waitForFunction(() => document.querySelector<HTMLElement>(".hero-overlay")?.style.opacity === "0", null, { timeout: 30_000 });
    await animationsDone(page.locator("body"));
    await watch(page, 4000);

    const loaded = page.waitForEvent("load", { timeout: 20_000 });
    await page.locator('[data-season-controls="nav"]').getByRole("radio", { name: "Winter" }).click({ force: true });
    await loaded;
    await expect(page.locator("html")).toHaveAttribute("data-season", "winter");
    await recorded(page);

    const dusk = await page.evaluate(() => JSON.parse(window.sessionStorage.getItem("e2e-dusk") ?? "null"));
    expect(dusk).not.toBeNull();
    // the last frame before the page went: dark, and its pieces gone with the day
    expect(dusk.opacity).toBeGreaterThan(0.85);
    expect(dusk.pieces).toBeLessThanOrEqual(1 - dusk.opacity + 0.05);
    // the page that starts again opens on exactly that night
    const overlay = await page.locator(".hero-overlay").evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(overlay).toBe(dusk.background);
    expect(overlay).toContain("rgba(21, 29, 33, 0.85)");

    const record = await watched(page);
    expect(shownAtFirst(record)).toEqual([]);
    expect(flashes(record)).toEqual([]);
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the home page is simply there, in daylight: no night, nothing waiting", async ({ page }) => {
    await returning(page);
    await watch(page, 1500);
    await page.goto("/");
    const record = await recorded(page);
    expect(flashes(record)).toEqual([]);
    await expect(page.locator(".hero-overlay")).toHaveCSS("display", "none");
    await expect(page.locator(".hero-moon")).toHaveCount(0);
    for (const piece of await page.locator("#hero [data-enter]").all()) await expect(piece).toHaveCSS("opacity", "1");
    await expect(page.locator(".hero-prehead")).toHaveCSS("clip-path", "none");
    // no flight with reduced motion: the logo is simply in the nav
    await expect(page.locator("[data-nav-logo]")).toBeVisible();
    await expect(page.locator("[data-nav-logo]")).toHaveCSS("opacity", "1");
  });
});

test.describe("when script is late or never comes", () => {
  test("never: once the clock runs out the opening's words and the nav come in, the night lifts, the moon sets", async ({ page }) => {
    await returning(page);
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
    await watch(page, WATCH_MS, { settle: true });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const words = page.locator("#hero h2[data-enter]");
    await expect(words).toHaveCSS("opacity", "0");
    await expect(page.locator("[data-nav-logo]")).toHaveCSS("opacity", "0");
    await expect(page.locator(".hero-overlay")).toHaveCSS("opacity", "1");
    const record = await recorded(page);
    expect(shownAtFirst(record)).toEqual([]);
    expect(flashes(record)).toEqual([]);
    expect(count(record, /^motion: /)).toBeGreaterThan(8);
    expect(notInAtLast(record, /^motion(\/flight)?: /)).toEqual([]);
    // and the opening's own furniture, which script would have lifted
    await expect(page.locator(".hero-overlay")).toHaveCSS("opacity", "0");
    await expect(page.locator(".hero-moon")).toHaveCSS("visibility", "hidden");
    await expect(page.locator(".hero-prehead")).toHaveCSS("clip-path", "none");
  });

  test("late: what CSS has already shown, script leaves be", async ({ page }) => {
    await returning(page);
    await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 9500));
      await route.continue().catch(() => {});
    });
    await watch(page, 16_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    // hydrated, after the clock ran out: the hero, finding its opening over,
    // has put its pieces as they are (Hero.tsx, showAllContent)
    await page.waitForFunction(() => document.querySelector<HTMLElement>(".hero-overlay")?.style.opacity === "0", null, { timeout: 30_000 });
    expect(await page.evaluate(() => performance.now())).toBeGreaterThan(ENTER_ANYWAY_MS + ENTER_ANYWAY_FADE_MS);
    // three seconds of it, after script came
    const record = await recordedFor(page, 3000);
    expect(shownAtFirst(record)).toEqual([]);
    expect(flashes(record)).toEqual([]);
    expect(count(record, /^motion: (h1|h2|p)[#.]/)).toBeGreaterThan(2);
    expect(notInAtLast(record, /^motion(\/flight)?: /)).toEqual([]);
    // and no flight hides the logo it has shown
    await expect(page.locator("html")).not.toHaveAttribute("data-title", /.+/);
    await expect(page.locator("[data-nav-logo]")).toBeVisible();
  });
});

test.describe("with scripting off", () => {
  test.use({ javaScriptEnabled: false });

  test("every page carries the fallback in a <noscript> in its <head>", async ({ page }) => {
    for (const path of ["/", "/cv", "/field-notes"]) {
      await page.goto(path);
      // a <style>'s text is not text Playwright reads as shown, so read it as written
      expect(await page.locator("head > noscript > style").evaluate((style) => style.textContent), path).toBe(NO_SCRIPT_CSS);
    }
  });

  test("every word is there at once, and the home page's night holds, then lifts", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" });
    // the night is up from the first frame, not lifted, fallen, then lifted
    await expect(page.locator(".hero-overlay")).toHaveCSS("opacity", "1", { timeout: 1500 });
    for (const piece of await page.locator("[data-enter]").all()) {
      if (await piece.isVisible()) await expect(piece).toHaveCSS("opacity", "1");
    }
    await expect(page.locator(".hero-prehead")).toHaveCSS("clip-path", "none");
    await expect(page.locator(".hero-overlay")).toHaveCSS("opacity", "0", { timeout: 10_000 });
    await expect(page.locator(".hero-moon")).toHaveCSS("opacity", "0", { timeout: 10_000 });
    await page.goto("/about");
    for (const piece of await page.locator("main [data-enter]").all()) await expect(piece).toHaveCSS("opacity", "1");
  });
});

/**
 * The home page lays out on its first paint as it will once script has run:
 * every section down to the "How we work" band is as tall without script as
 * with it, so nothing on screen jumps as the page loads. Selected Works used
 * to take its phone spacing from script, and the page jumped 116 px on a
 * phone; the band took its phone picture and spacing the same way.
 */
test.describe("the home page's layout", () => {
  const SECTIONS = ["#hero", "#intro", "#work", "#about"];

  for (const viewport of [{ width: 390, height: 844 }, { width: 700, height: 900 }, { width: 1280, height: 800 }]) {
    test(`is the same before and after script runs, ${viewport.width} px wide`, async ({ browser }) => {
      const heights: Record<string, number>[] = [];
      for (const javaScriptEnabled of [false, true]) {
        const context = await browser.newContext({ viewport, javaScriptEnabled, reducedMotion: "reduce" });
        const page = await context.newPage();
        await returning(page);
        await page.goto("/");
        await page.evaluate(() => document.fonts.ready);
        // with script: once React has taken the page over, so its effects have run
        if (javaScriptEnabled) {
          await page.waitForFunction(() => Object.keys(document.querySelector("#work")!).some((key) => key.startsWith("__reactFiber")));
        }
        const measure = () =>
          page.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, Math.round(document.querySelector(id)!.getBoundingClientRect().height)])), SECTIONS);
        // settled: two looks half a second apart agree
        let last = "";
        await expect
          .poll(async () => {
            const now = JSON.stringify(await measure());
            const still = now === last;
            last = now;
            return still;
          }, { intervals: [500] })
          .toBe(true);
        heights.push(JSON.parse(last));
        await context.close();
      }
      expect(heights[1], "with script, as without").toEqual(heights[0]);
    });
  }
});
