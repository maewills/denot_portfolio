import { devices, expect, test, type Page } from "@playwright/test";
import { ACTION_GAP_MS, STAY_MS } from "../src/lib/season/bookmark-stay";
import { READ_MS } from "../src/lib/season/storage";
import { AnalyticsRecorder, LIVE, acceptAll, banner } from "./support/analytics";
import { animationsDone, frames, hydrated, jumpBy, runClock, runPast, scrollRest } from "./support/settle";
import { html, bookmark, navControls, pick, bulb, startsAgain, watchBookmark, noBookmark, bookmarkAnimated, turnButton } from "./support/seasons";

/**
 * The bookmark: the keyboard, where it hangs, how it rolls itself up when
 * the visitor browses on, and what analytics hear of it.
 * Seasons: docs/seasons.md; shared helpers: e2e/support/seasons.ts.
 */

test.describe("the bookmark and the keyboard", () => {
  test.use({ reducedMotion: "reduce" });

  test("takes focus itself, rings a switch only when Tab reaches it, and Escape puts it away", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
      } catch {}
    });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
    // The bookmark is focused, not a switch: no ring is drawn round anything.
    await expect(bookmark(page)).toBeFocused();
    await expect(bookmark(page)).toHaveCSS("outline-style", "none");

    await page.keyboard.press("Tab");
    const first = bookmark(page).getByRole("switch", { name: "Update season" });
    await expect(first).toBeFocused();
    // The ring goes round the track, as round as the switch, never a box round the button.
    await expect(first).toHaveCSS("outline-style", "none");
    const track = first.locator("i");
    await expect(track).toHaveCSS("outline-style", "solid");
    await expect(track).toHaveCSS("border-radius", "999px");

    // Its switch is all there is to press: no button to put it away.
    await expect(bookmark(page).getByRole("button")).toHaveCount(0);
    await expect(bookmark(page).getByRole("switch")).toHaveCount(1);
    await expect(bookmark(page)).not.toContainText(/\bdone\b/i);

    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);
  });
});

test.describe("the bookmark hangs from the top of the page", () => {
  test.use({ reducedMotion: "reduce" });

  /** A first visitor in December who has answered the cookie banner. */
  async function firstVisit(page: Page) {
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
        window.localStorage.setItem("cookie-consent", "essential");
      } catch {}
    });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
  }

  /** Where the ribbon, its stitched headband, the sheet and the nav sit. */
  const layout = (page: Page) =>
    page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, middle: rect.left + rect.width / 2 };
      };
      const picker = document.querySelector('[data-season-controls="nav"] .season-picker')!.getBoundingClientRect();
      return {
        ribbon: box(".season-bookmark .bm-ribbon"),
        headband: box(".season-bookmark .bm-headband"),
        paper: box(".season-bookmark .bm-paper"),
        nav: box("nav"),
        picker: picker.width > 0 ? { middle: picker.left + picker.width / 2 } : null,
      };
    });

  test("sewn in at the top, threaded through the picker, its clasp while it is out", async ({ page }) => {
    await firstVisit(page);
    const at = await layout(page);
    // Sewn in at the very top of the page, behind a stitched headband.
    expect(at.ribbon.top).toBe(0);
    expect(at.headband.top).toBe(0);
    // Threaded through the middle of the picker, its clasp.
    expect(Math.abs(at.ribbon.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.headband.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
    // The sheet hangs just below the nav bar; the ribbon's tail hangs below the sheet.
    expect(at.paper.top).toBeGreaterThanOrEqual(at.nav.bottom - 1);
    expect(at.ribbon.bottom).toBeGreaterThan(at.paper.bottom);
    // The picker is the clasp: a band of slip paper.
    await expect(navControls(page).locator(".season-picker")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    // Once it is put away, the picker is a picker again.
    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);
    await expect(navControls(page).locator(".season-picker")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  for (const width of [1440, 390]) {
    test(`its question stands centred, its switch centred below it, clear of the corner sprigs, at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await firstVisit(page);
      const at = await bookmark(page).evaluate((card) => {
        const box = (selector: string) => card.querySelector(selector)!.getBoundingClientRect();
        const middle = (rect: DOMRect) => rect.left + rect.width / 2;
        const paper = box(".bm-paper");
        const pieces = { question: box(".bm-row b"), line: box(".bm-row small"), switch: box('.bm-row [role="switch"]') };
        const corners = [box(".bm-corner-bl"), box(".bm-corner-br")];
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return {
          offCentre: Object.values(pieces).map((rect) => Math.abs(middle(rect) - middle(paper))),
          textAlign: getComputedStyle(card.querySelector(".bm-row")!).textAlign,
          switchBelow: pieces.switch.top - pieces.line.bottom,
          onASprig: Object.entries(pieces).filter(([, rect]) => corners.some((corner) => meets(rect, corner))).map(([name]) => name),
        };
      });
      for (const off of at.offCentre) expect(off).toBeLessThanOrEqual(1);
      expect(at.textAlign).toBe("center");
      expect(at.switchBelow).toBeGreaterThanOrEqual(8);
      expect(at.onASprig).toEqual([]);
    });
  }

  for (const width of [390, 320]) {
    test(`on a phone ${width} px wide too, it hangs from the picker in the middle of the bar, the whole sheet on screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await firstVisit(page);
      const at = await layout(page);
      expect(at.picker).not.toBeNull(); // in the bar, not in a menu
      expect(Math.abs(at.ribbon.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
      expect(Math.abs(at.headband.middle - at.picker!.middle)).toBeLessThanOrEqual(1);
      expect(at.ribbon.top).toBe(0);
      expect(at.paper.top).toBeGreaterThanOrEqual(at.nav.bottom - 1);
      // Centred on the screen, on the narrowest phone too.
      expect(Math.abs(at.ribbon.middle - width / 2)).toBeLessThanOrEqual(1);
      // The clasp is round there, the one glyph in it; its dots give way to the ribbon.
      const clasp = await navControls(page).locator(".season-picker").evaluate((el) => ({ radius: getComputedStyle(el).borderRadius, width: el.getBoundingClientRect().width }));
      expect(clasp).toEqual({ radius: "50%", width: 44 });
      await expect(navControls(page).locator(".season-dots")).toHaveCSS("opacity", "0");
      const sheet = await bookmark(page).boundingBox();
      expect(sheet!.x).toBeGreaterThanOrEqual(0);
      expect(sheet!.x + sheet!.width).toBeLessThanOrEqual(width);
      expect(Math.abs(sheet!.x + sheet!.width / 2 - at.ribbon.middle)).toBeLessThanOrEqual(1);
    });
  }
});

test.describe("the bookmark rolls itself up when the visitor browses on", () => {
  const sheet = (page: Page) => page.locator(".season-bookmark");
  const asked = (page: Page) => page.evaluate(() => window.localStorage.getItem("denot-season-asked"));
  type Rolled = { __rolledUp: () => number };

  // How much of the sheet is rolled up, 0 to 1, read from where its window
  // stands: the body is drawn up out of sight by translateY(-height) and
  // lowered to translateY(0) as it unrolls (the sheet inside counter-moves,
  // so the paper itself keeps still).
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const rolledUp = () => {
        const body = document.querySelector<HTMLElement>(".season-bookmark .bm-body");
        if (!body || !body.offsetHeight) return 0;
        const transform = getComputedStyle(body).transform;
        const up = transform === "none" ? 0 : -new DOMMatrixReadOnly(transform).m42;
        return Math.min(1, Math.max(0, up / body.offsetHeight));
      };
      Object.assign(window, { __rolledUp: rolledUp });
    });
  });

  /** A first visitor in December, analytics accepted, the bookmark out. */
  async function bookmarkOut(page: Page) {
    const rec = await AnalyticsRecorder.attach(page);
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await acceptAll(page);
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    return rec;
  }

  /** Once rolled up it is gone, for good, and says how. */
  async function rolledUp(page: Page, rec: AnalyticsRecorder, how: string) {
    await expect(sheet(page)).toHaveCount(0);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how });
  }

  /** Still out, not rolling up, and not put away. */
  async function stillOut(page: Page) {
    await expect(bookmark(page)).toBeVisible();
    await expect(sheet(page)).not.toHaveAttribute("data-leaving", /.*/);
    expect(await asked(page)).toBeNull();
  }

  /** The pause, on the page's clock, that makes what comes next an action of its own. */
  const pause = (page: Page) => runClock(page, ACTION_GAP_MS + 200);

  /** One turn of the wheel, left to come to rest (the page glides it for 1.4 s), so the next is an action of its own. */
  async function wheel(page: Page) {
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 400);
    await scrollRest(page);
    await pause(page);
  }

  /** A scroll in one jump, then a pause long enough to make the next thing its own action. */
  async function jump(page: Page, by: number) {
    await jumpBy(page, by);
    await pause(page);
  }

  test("it stays out STAY_MS however the visitor scrolls, and as long as they like while they keep still", async ({ page }) => {
    const rec = await bookmarkOut(page);
    // Five scrolls, up and down, well inside STAY_MS: it stays.
    for (const by of [500, 500, -300, 600, -400]) await jump(page, by);
    await stillOut(page);
    // Keeping still, long past STAY_MS: it stays.
    await page.clock.fastForward(60_000);
    await frames(page);
    await stillOut(page);
    expect(rec.posthogEvent("season_prompt_closed")).toBeUndefined();
    // The next scroll, the visitor long since browsing on, rolls it up.
    await jump(page, 400);
    await rolledUp(page, rec, "scrolled");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 6, out_ms: expect.any(Number) });
    expect(Number(rec.posthogEvent("season_prompt_closed")!.properties!.out_ms)).toBeGreaterThan(60_000);
  });

  test("on a phone, a swipe is a scroll and not a click away: it stays STAY_MS, then rolls up on the third", async ({ browser }) => {
    const context = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await context.newPage();
    const rec = await bookmarkOut(page);
    const swipe = async () => {
      // A swipe starts with a press on the page (a pointerdown), then scrolls.
      await page.locator("main").dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true });
      await jump(page, 350);
    };
    await swipe();
    await swipe();
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    await frames(page);
    await stillOut(page);
    await swipe();
    await rolledUp(page, rec, "scrolled");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 3 });
    await context.close();
  });

  test("going on scrolling rolls it up from the bottom, into the top of the page, on the third scroll once STAY_MS is up", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await animationsDone(sheet(page)); // fully unrolled, and settled
    // Two scrolls: a glance at what it covers. It stays.
    await wheel(page);
    await wheel(page);
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    // Halfway (400 ms in, timed in the page): the sheet is drawn up from the
    // bottom, the paper roll on its way to the top.
    const halfwayThrough = page.evaluate(
      () =>
        new Promise<{ rolled: number; roll: number }>((resolve) => {
          const wait = () => {
            if (!document.querySelector(".season-bookmark[data-leaving]")) return requestAnimationFrame(wait);
            window.setTimeout(
              () =>
                resolve({
                  rolled: (window as unknown as Rolled).__rolledUp(),
                  roll: Number(getComputedStyle(document.querySelector(".season-bookmark .bm-roll")!).opacity),
                }),
              400,
            );
          };
          wait();
        }),
    );
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 400);
    const halfway = await halfwayThrough;
    expect(halfway.rolled).toBeGreaterThan(0.1);
    expect(halfway.rolled).toBeLessThan(0.95);
    expect(halfway.roll).toBeGreaterThan(0);
    await rolledUp(page, rec, "scrolled");
    // Put away for good: it does not come back on the next visit.
    await page.reload();
    await noBookmark(page);
  });

  test("put away while it is still unrolling (Escape), it turns round, with no flash of the whole sheet", async ({ page }) => {
    // Escape a moment after the sheet starts to unroll, and watch every frame
    // until it has gone. (Scrolling then leaves it out: STAY_MS.)
    type Frame = { rolled: number };
    await page.addInitScript(() => {
      // The turn, as it is made: on a busy machine the whole way back can
      // pass between two frames, and a reversal shows in playbackRate only
      // from the frame after.
      const reverse = Animation.prototype.reverse;
      Animation.prototype.reverse = function (this: Animation) {
        if (this.effect instanceof KeyframeEffect && this.effect.target?.matches(".bm-body")) Object.assign(window, { __turned: true });
        return reverse.call(this);
      };
      const watch = new MutationObserver(() => {
        const card = document.querySelector(".season-bookmark");
        if (!card) return;
        watch.disconnect();
        const frames: { rolled: number }[] = [];
        // Escape on the first frame the unroll is running: a timer, or a wait
        // for 120 ms of it, fired with the whole sheet out on a busy machine
        let pressed = false;
        const sample = () => {
          if (!card.isConnected) return Object.assign(window, { __frames: frames });
          const run = card.querySelector(".bm-body")!.getAnimations()[0];
          frames.push({ rolled: (window as unknown as { __rolledUp: () => number }).__rolledUp() });
          if (!pressed && run?.playState === "running" && Number(run.currentTime ?? 0) > 0) {
            pressed = true;
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
      watch.observe(document, { childList: true, subtree: true });
    });
    const rec = await AnalyticsRecorder.attach(page);
    // The page's animations run a tenth as fast, so a busy machine, drawing
    // a frame now and then, still sees the unroll mid-way: run at its own
    // speed, the whole 1.1 s of it could pass in two frames on CI.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await page.clock.install({ time: new Date("2026-12-10T10:00:00Z") });
    await page.goto("/");
    await acceptAll(page);
    const frames = await expect
      .poll(() => page.evaluate(() => (window as unknown as { __frames?: Frame[] }).__frames ?? null), { timeout: 25_000 })
      .not.toBeNull()
      .then(() => page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames));
    // It turned round mid-unroll, never having got far...
    expect(await page.evaluate(() => "__turned" in window)).toBe(true);
    expect(Math.min(...frames.map((frame) => frame.rolled))).toBeGreaterThan(0.3);
    // ...and once rolled back up it stayed rolled up until it went: no flash
    // of the whole sheet on the way out.
    expect(frames.at(-1)!.rolled).toBeGreaterThan(0.95);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "escape" });
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("Tab going on through the page puts it away on the third Tab out once STAY_MS is up, and leaves the focus where Tab took it", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      // Its switch (on the bookmark: not an action), then out, and on.
      await page.keyboard.press("Tab");
      await expect(bookmark(page).getByRole("switch", { name: "Update season" })).toBeFocused();
      await page.keyboard.press("Tab");
      await page.clock.fastForward(ACTION_GAP_MS + 100);
      await page.keyboard.press("Tab");
      await page.clock.fastForward(STAY_MS);
      await stillOut(page);
      await page.keyboard.press("Tab");
      await expect(sheet(page)).toHaveCount(0);
      expect(await asked(page)).toBe("1");
      const focus = await page.evaluate(() => {
        const el = document.activeElement!;
        return { body: el === document.body, picker: !!el.closest("[data-season-controls]") };
      });
      expect(focus).toEqual({ body: false, picker: false });
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "tabbed_away" });
    });

    test("scrolling by keyboard puts it away without handing the keyboard to the picker", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      await page.clock.fastForward(STAY_MS);
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press("PageDown");
        await scrollRest(page); // come to rest: the next is an action of its own
        await pause(page);
      }
      await stillOut(page);
      await page.keyboard.press("PageDown");
      await expect(sheet(page)).toHaveCount(0);
      expect(await asked(page)).toBe("1");
      // The next arrow key scrolls on; it does not change the season.
      await expect(navControls(page).getByRole("radio", { name: "Autumn" })).not.toBeFocused();
      await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      await runPast(page, 2_000); // long enough for a change of season to have begun
      await expect(html(page)).toHaveAttribute("data-season", "autumn");
      expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "scrolled" });
    });

    test("changing season from it starts the page again at once, without it", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await startsAgain(page, () => bookmark(page).getByRole("switch", { name: "Update season" }).click());
      await expect(html(page)).toHaveAttribute("data-season", "winter");
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
      await noBookmark(page);
    });

    test("Escape gives the keyboard back to the picker", async ({ page }) => {
      const rec = await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(sheet(page)).toHaveCount(0);
      await expect(navControls(page).getByRole("radio", { name: "Autumn" })).toBeFocused();
      await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
      expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "escape" });
    });

    test("on a phone, Escape gives the keyboard back to the picker's one glyph", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await bookmarkOut(page);
      await expect(bookmark(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(sheet(page)).toHaveCount(0);
      await expect(turnButton(page)).toBeFocused();
    });
  });

  test("going to another page leaves it behind, put away for good", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read
    // A link followed without a click or Tab landing anywhere (as Back, or a
    // link reached by keyboard, would): "All work", a page of the same visit.
    await page.evaluate(() => Object.assign(window, { __sameVisit: true }));
    await page.locator('a.pg-more-link[href="/work"]').dispatchEvent("click");
    await expect(page).toHaveURL(/\/work$/);
    expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
    await expect(sheet(page)).toHaveCount(0);
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "left_page", drops_again: false });
    // Back home, in the same visit, it does not come back.
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await noBookmark(page);
  });

  test("a reload leaves it behind, put away for good: it does not drop again", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read
    await page.reload();
    expect(await asked(page)).toBe("1");
    // Said as the page went, which Chromium sends past page.route: the
    // stand-in PostHog hears it (live, the real one does, out of sight).
    // The browser's own reload (its button, its keys, a trackpad's pull)
    // fires no navigate event: left_by says it was the browser.
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({ how: "left_page", left_by: "browser", pulled_down: false, out_ms: expect.any(Number), drops_again: false });
    }
    await noBookmark(page);
  });

  test("a reload the moment it drops, before it can be read: it drops again on the page that loads, and there it stays", async ({ page }) => {
    // As seen live: a first visit, "Accept All", the bookmark out, and the
    // page reloaded moments later by something outside it.
    // Three loads, each waiting out the opening: over a minute on CI, so more time
    test.slow();
    const rec = await bookmarkOut(page);
    await page.reload();
    expect(await asked(page)).toBe("glimpsed");
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({ how: "left_page", left_by: "browser", drops_again: true });
    }
    // Analytics already accepted: the leaf flies in once the opening has played.
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    // and there it stays, however long the visitor keeps still
    await runPast(page, STAY_MS * 2);
    await expect(sheet(page)).toBeVisible();

    // Taken away unread again, it is put away for good: nothing can keep bringing it back.
    await page.reload();
    expect(await asked(page)).toBe("1");
    await noBookmark(page);
  });

  test("the site's storage emptied by the browser with it out, then a reload: nothing is written back, and it is a first visit again", async ({ page }) => {
    // As the owner tests a first visit: the browser's own "Delete browsing
    // data" with the home page open, then a reload. The page that was open
    // must not put its answer back into the storage just emptied.
    await bookmarkOut(page);
    await page.clock.fastForward(READ_MS); // out long enough to be read: a reload alone would put it away for good
    // The page learns of it from the storage event the browser then sends it,
    // a moment later: a visitor reloads long after, so wait for it too, or
    // the reload can beat it (one run in six on two cores).
    await page.evaluate(() => {
      const heard = new Promise<void>((done) => window.addEventListener("storage", () => done(), { once: true }));
      Object.assign(window, { __storageHeard: heard });
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Storage.clearDataForOrigin", { origin: new URL(page.url()).origin, storageTypes: "local_storage" });
    await expect.poll(() => page.evaluate(() => window.localStorage.length)).toBe(0);
    await page.evaluate(() => (window as unknown as { __storageHeard: Promise<void> }).__storageHeard);
    await page.reload();
    expect(await asked(page)).toBeNull();
    // A first visit again: the cookie banner, and once it is answered, the bookmark.
    await acceptAll(page);
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
  });

  test("a reload the page's own code asks for is told apart from the browser's, with where it asked", async ({ page }) => {
    const rec = await bookmarkOut(page);
    const loaded = page.waitForEvent("load", { timeout: 20_000 });
    // Asked from a function of the page's, after this evaluate has returned.
    await page.evaluate(() => {
      function reloadsThePage() {
        location.reload();
      }
      setTimeout(reloadsThePage, 0);
    });
    await loaded;
    expect(await asked(page)).toBe("glimpsed"); // moments after it came: it drops again
    if (!LIVE) {
      await expect
        .poll(async () => (await rec.sentAsPagesWent()).find((e) => e.event === "season_prompt_closed")?.properties)
        .toMatchObject({
          how: "left_page",
          left_by: "script",
          left_as: "reload",
          left_from: expect.stringContaining("reloadsThePage"),
          drops_again: true,
        });
    }
  });

  test("changing season from it answers it: it rolls up as night falls, and the page starts again without it", async ({ page }) => {
    await watchBookmark(page);
    const rec = await bookmarkOut(page);
    const toggle = bookmark(page).getByRole("switch", { name: "Update season" });
    await startsAgain(page, async () => {
      await toggle.click();
      // Rolling up under the dusk, its switch showing the choice.
      await expect(sheet(page)).toHaveAttribute("data-leaving", "true", { timeout: 400 });
      await expect(toggle).toHaveAttribute("aria-checked", "true", { timeout: 400 });
    });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    expect(await asked(page)).toBe("1");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
    // It dropped once: shown once, put away once, and nothing drops on the page that started again.
    await noBookmark(page);
    expect(await bookmarkAnimated(page)).toEqual([]);
    // Answered as soon as it is out, "shown" can still be in PostHog's queue
    // as the page goes, and leave with it: the stand-in PostHog hears that
    // (live, the real one does, out of sight). Sent twice (once unanswered,
    // again as the page goes), it is one event, as PostHog counts it.
    const sent = await rec.everySent();
    const times = (name: string) => sent.filter((e) => e.event === name).length;
    if (LIVE) expect(times("season_prompt_shown")).toBeLessThanOrEqual(1);
    else expect(times("season_prompt_shown")).toBe(1);
    expect(times("season_prompt_closed")).toBe(1);
  });

  test("so does changing season with the picker, its clasp", async ({ page }) => {
    const rec = await bookmarkOut(page);
    await startsAgain(page, () => pick(page, "Spring"));
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect.poll(() => rec.posthogEvent("season_prompt_closed")).toBeTruthy();
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ how: "switched" });
    await noBookmark(page);
  });

  test("clicking elsewhere rolls it up on the third click once STAY_MS is up; its clasp, the picker, is not elsewhere", async ({ page }) => {
    const rec = await bookmarkOut(page);
    const click = async () => {
      await page.mouse.click(120, 500);
      await pause(page);
    };
    await click();
    await click();
    await click();
    await stillOut(page);
    await page.clock.fastForward(STAY_MS);
    // The picker, its clasp: not elsewhere, however often.
    for (let i = 0; i < 3; i++) {
      await pick(page, "Autumn"); // already the season: nothing changes
      await pause(page);
    }
    await stillOut(page);
    await page.mouse.click(120, 500);
    await expect(sheet(page)).toHaveAttribute("data-leaving", "true");
    await rolledUp(page, rec, "clicked_away");
    expect(rec.posthogEvent("season_prompt_closed")!.properties).toMatchObject({ actions: 4 });
  });
});

test.describe("analytics", () => {
  test("season_changed and decorations_toggled are sent only after consent", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("denot-season-asked", "1");
      } catch {}
    });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    await startsAgain(page, () => pick(page, "Winter"));
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(banner(page)).toBeVisible();
    // Unanswered, analytics never loads, so nothing waits to be sent: the
    // page's own code, hydrated and run, has asked for nothing. (No fake
    // clock here: the reload's own timing, which page_reloaded reads, must be real.)
    await hydrated(page);
    expect(rec.requests.map(String)).toEqual([]);

    await acceptAll(page);
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    // On the home page the page starts again straight after: PostHog's copy
    // leaves at once, by beacon. (GA4 sends its queue by beacon as the page
    // hides, which the browser under test does not report.)
    await startsAgain(page, () => pick(page, "Summer"));
    await expect.poll(() => rec.posthogEvent("season_changed")).toBeTruthy();
    expect(rec.posthogEvent("season_changed")!.properties).toMatchObject({ season: "summer", from: "winter", source: "picker" });
    // The page that started again says how it came about: the site's own
    // reload, asked for by startAgain (page_reloaded, reloads.ts).
    await expect.poll(() => rec.posthogEvent("page_reloaded")).toBeTruthy();
    expect(rec.posthogEvent("page_reloaded")!.properties).toMatchObject({
      left_by: "script",
      left_as: "reload",
      left_from: expect.stringContaining("startAgain"),
    });
    // Elsewhere the page stays, and GA4's copy is sent as usual.
    await page.goto("/about");
    await expect.poll(() => rec.posthogEvent("$pageview")).toBeTruthy();
    await pick(page, "Winter");
    await expect.poll(() => rec.gaEvent("season_changed")).toBeTruthy();
    expect(rec.gaEvent("season_changed")!.params.get("ep.season")).toBe("winter");

    // The bulb is on the home page.
    await page.goto("/");
    await bulb(page).click({ timeout: 15_000 });
    await expect.poll(() => rec.posthogEvent("decorations_toggled")).toBeTruthy();
    expect(rec.posthogEvent("decorations_toggled")!.properties).toMatchObject({ on: true, season: "winter" });
    expect(rec.failures).toEqual([]);
  });
});
