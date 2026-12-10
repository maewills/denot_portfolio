import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { SEED_DRIFT_MS } from "../src/lib/season/scene/drift";
import { returning } from "./support/visitor";
import { inked } from "./support/seasons";
import { runClock } from "./support/settle";

/**
 * What each season draws round the page: the "How we work" band's
 * picture, summer's seeds, what falls, and the ground under it all.
 * Seasons: docs/seasons.md; shared helpers: e2e/support/seasons.ts.
 */

test.describe("the \"How we work\" band's picture", () => {
  test.use({ reducedMotion: "reduce" });

  const PHONE = { width: 390, height: 844 };
  /** The band's picture alone: its words, the nav and the lightbulb hidden. */
  const pictureOnly = (page: Page) =>
    page.addStyleTag({ content: ".season-band-content, header, nav, [data-festive-button] { visibility: hidden !important; }" });
  const pixels = async (page: Page, clip: { x: number; y: number; width: number; height: number }) =>
    (await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true })).data;
  /** The share of channel values that differ by more than a rounding error. */
  const differ = (a: Buffer, b: Buffer) => {
    let off = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 3) off++;
    return off / a.length;
  };
  /** The screen rows, as y from the top, where `a` and `b` differ: a failure says where. */
  const rowsThatDiffer = (a: Buffer, b: Buffer, clip: { y: number; width: number; height: number }) => {
    const across = a.length / clip.height;
    const rows: number[] = [];
    for (let row = 0; row < clip.height; row++) {
      for (let i = row * across; i < (row + 1) * across; i++) {
        if (Math.abs(a[i] - b[i]) > 3) {
          rows.push(clip.y + row);
          break;
        }
      }
    }
    return rows.length ? `${rows[0]} to ${rows.at(-1)} (${rows.length})` : "none";
  };
  /** Two frames, so the page has painted as it now is. */
  const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const scrollTo = async (page: Page, y: number) => {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(Math.round(y));
    await frames(page);
  };
  /** The picture loaded and decoded, so a screenshot has it. */
  const pictureReady = (page: Page) =>
    page.evaluate(async () => {
      const picture = new Image();
      picture.src = "/scenes/autumn-river-flipped.png";
      await picture.decode();
    });
  /** Where the band starts on the page, once the page has stopped moving. */
  const bandTop = async (page: Page) => {
    await page.evaluate(() => document.fonts.ready);
    const top = () => page.locator("#about").evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
    let last = -1;
    await expect
      .poll(async () => {
        const now = await top();
        const still = now === last;
        last = now;
        return still;
      }, { intervals: [250] })
      .toBe(true);
    return last;
  };

  for (const season of ["autumn", "spring"] as const) {
    for (const [device, viewport] of [["a phone", PHONE], ["a desktop", { width: 1280, height: 800 }]] as const) {
      test(`on ${device} in ${season}, it covers the screen, never the whole band`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await returning(page, { "denot-season": season });
        await page.goto("/");
        const band = page.locator("#about");
        const picture = band.locator(".season-band-bg");
        await expect(picture).toBeVisible();
        // the band draws no picture of its own: there is one, on its layer
        await expect(band).toHaveCSS("background-image", "none");
        await expect(picture).toHaveCSS("background-image", /scenes\/autumn-river-flipped\.png/);
        await expect(picture).toHaveCSS("position", "fixed");
        // autumn is the picture as drawn; the other seasons regrade it
        if (season === "autumn") await expect(picture).toHaveCSS("filter", "none");
        else await expect(picture).not.toHaveCSS("filter", "none");

        await band.scrollIntoViewIfNeeded();
        const { box, screen } = await picture.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return {
            box: { x: r.left, y: r.top, width: r.width, height: r.height },
            screen: { x: 0, y: 0, width: document.documentElement.clientWidth, height: window.innerHeight },
          };
        });
        expect(box).toEqual(screen);
        if (device === "a phone") {
          // the case that went wrong: a band far taller than the screen
          const tall = await band.evaluate((el) => el.getBoundingClientRect().height);
          expect(tall).toBeGreaterThan(1.5 * viewport.height);
        }
      });
    }
  }

  test("on a phone, it holds still as the words scroll over it", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await returning(page, { "denot-season": "spring" });
    await page.goto("/");
    await pictureOnly(page);
    await pictureReady(page);
    const clip = { x: 0, y: 120, width: PHONE.width, height: 600 };
    // retried while the page is still settling; a picture that scrolls never passes
    await expect(async () => {
      const top = await bandTop(page);
      await scrollTo(page, top + 150);
      const first = await pixels(page, clip);
      await scrollTo(page, top + 550);
      const later = await pixels(page, clip);
      expect(differ(first, later)).toBeLessThan(0.001);
    }).toPass({ timeout: 30_000 });
  });

  test("on a phone, it shows only inside the band", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await returning(page, { "denot-season": "autumn" });
    await page.goto("/");
    await pictureOnly(page);
    // and nothing else on the page: past the band's edge only the page's own
    // paper shows, so a difference there is the picture. (The words above the
    // band were drawn a shade differently as the picture came and went on CI,
    // and read as a leak.)
    await page.addStyleTag({ content: "body :not(#about, #about *, :has(#about)) { visibility: hidden !important; }" });
    await pictureReady(page);
    const band = page.locator("#about");
    const picture = band.locator(".season-band-bg");
    const upper = { x: 0, y: 120, width: PHONE.width, height: 280 };
    const lower = { x: 0, y: 440, width: PHONE.width, height: 280 };
    // the band's top edge halfway down the screen, then its bottom edge
    for (const edge of ["top", "bottom"] as const) {
      const [inside, outside] = edge === "top" ? [lower, upper] : [upper, lower];
      // retried while the page is still settling; a picture past the edge never passes
      await expect(async () => {
        const top = await bandTop(page);
        const height = await band.evaluate((el) => el.getBoundingClientRect().height);
        await scrollTo(page, (edge === "top" ? top : top + height) - PHONE.height / 2);
        const shown = { inside: await pixels(page, inside), outside: await pixels(page, outside) };
        await picture.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
        await frames(page);
        const hidden = { inside: await pixels(page, inside), outside: await pixels(page, outside) };
        await picture.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
        await frames(page);
        // drawn in the band...
        expect(differ(shown.inside, hidden.inside), `drawn inside the band's ${edge} edge`).toBeGreaterThan(0.2);
        // ...and nowhere past its edge (a leak would be a fifth or more)
        expect(differ(shown.outside, hidden.outside), `past the band's ${edge} edge, rows ${rowsThatDiffer(shown.outside, hidden.outside, outside)}`).toBeLessThan(0.001);
      }).toPass({ timeout: 30_000 });
    }
  });
});


test.describe("summer's dandelion seeds", () => {
  test("drift for about nine seconds, then fade away for good", async ({ page }) => {
    await returning(page, { "denot-season": "summer" });
    // The drift keeps its own time by the frames it draws: the page's clock
    // runs it on, a frame at a time (runClock).
    await page.clock.install();
    await page.goto("/");
    const canvas = page.locator('canvas[data-season-particles="summer"]');
    await expect(canvas).toBeAttached();
    // Drifting: seeds are drawn.
    await expect.poll(() => inked(page)).toBeGreaterThan(0);
    // A second short of the end, it is still drifting.
    await runClock(page, SEED_DRIFT_MS - 1_000);
    await expect(canvas).not.toHaveAttribute("data-drift", "over");
    expect(await inked(page)).toBeGreaterThan(0);
    // Then over, with nothing left on the canvas.
    await runClock(page, 1_500);
    await expect(canvas).toHaveAttribute("data-drift", "over");
    expect(await inked(page)).toBe(0);
    // And it stays over.
    await runClock(page, 5_000);
    expect(await inked(page)).toBe(0);
  });

});

test.describe("the ground stays under all that floats over the page", () => {
  /**
   * What is drawn on top at a point, were everything there to take clicks:
   * the ground and the bat take none, so each is first made to.
   */
  const onTop = (page: Page, at: { x: number; y: number }, owners: string[]) =>
    page.evaluate(({ at, owners }) => {
      for (const el of document.querySelectorAll<HTMLElement>("footer *, .season-bat, .season-bat *")) el.style.pointerEvents = "auto";
      const top = document.elementFromPoint(at.x, at.y);
      return owners.find((owner) => top?.closest(owner)) ?? top?.tagName ?? null;
    }, { at, owners });

  const SITE_NAV = "nav[data-entrance]";
  const STRIP = "footer + section";

  /** What is drawn on top in the middle of the footer strip's top edge, which the pile lies across. */
  async function onTopOfThePile(page: Page) {
    const strip = page.locator(STRIP);
    await strip.scrollIntoViewIfNeeded();
    await expect(page.locator('footer img[src*="/seasons/autumn/pile-"]').first()).toBeInViewport();
    const at = await strip.evaluate((el) => ({ x: innerWidth / 2, y: el.getBoundingClientRect().top + 8 }));
    return onTop(page, at, [SITE_NAV, "footer", STRIP]);
  }

  test("the leaf pile is over the footer strip, and under the phone menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await returning(page);
    await page.goto("/about");
    await expect.poll(() => onTopOfThePile(page)).toBe("footer");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator(".nav-menu")).toBeVisible();
    await expect.poll(() => onTopOfThePile(page)).toBe(SITE_NAV);
  });

  test("the leaf pile is under the bookmark, the Festive bulb and the bat", async ({ page }) => {
    await returning(page, { "denot-decorations": "on" });
    await page.goto("/");
    const bat = page.locator(".season-bat");
    await expect(bat).toBeVisible();
    // every layer, as numbers: the ground between the footer strip and what floats
    const layers = await page.evaluate(() => {
      const z = (selector: string) => Number(getComputedStyle(document.querySelector(selector)!).zIndex);
      return { strip: z("footer + section"), ground: z("footer"), bat: z(".season-bat"), bulb: z("[data-festive-button]"), nav: z("nav[data-entrance]") };
    });
    expect(layers.ground).toBeGreaterThan(layers.strip);
    for (const floating of [layers.bat, layers.bulb, layers.nav]) expect(floating).toBeGreaterThan(layers.ground);
    // and as drawn: the pile scrolled up to where the bat hangs
    await expect.poll(() => bat.evaluate((el) => el.getAnimations().every((a) => a.playState === "finished"))).toBe(true);
    const hang = (await bat.boundingBox())!;
    const at = { x: hang.x + hang.width * 0.4, y: hang.y + hang.height * 0.6 };
    await page.evaluate((y) => {
      const pile = document.querySelector('footer img[src*="/seasons/autumn/pile-alt"]')!.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + pile.top + pile.height / 2 - y);
    }, at.y);
    await expect
      .poll(() => page.evaluate((at) => document.elementsFromPoint(at.x, at.y).length && [...document.querySelectorAll("footer img")].some((img) => {
        const r = img.getBoundingClientRect();
        return r.left <= at.x && at.x <= r.right && r.top <= at.y && at.y <= r.bottom;
      }), at))
      .toBe(true);
    expect(await onTop(page, at, [".season-bat", "footer"])).toBe(".season-bat");
  });
});

test.describe("leaves, snow and blossom fall in two waves, then stop", () => {
  for (const season of ["autumn", "winter", "spring"] as const) {
    test(`${season}: still falling at twenty seconds, over by forty`, async ({ page }) => {
      // The page's own clock, run on by hand: forty seconds in a moment.
      await page.clock.install();
      await returning(page, season === "autumn" ? {} : { "denot-season": season });
      await page.goto("/");
      const drift =
        season === "autumn" ? page.locator("[data-falling-leaves]") : page.locator(`canvas[data-season-particles="${season}"]`);
      await expect(drift).toBeAttached();
      if (season === "autumn") await expect(drift.locator("img")).not.toHaveCount(0);

      await runClock(page, 20_000);
      await expect(drift).not.toHaveAttribute("data-drift", "over");
      if (season === "autumn") await expect(drift.locator("img")).not.toHaveCount(0);
      else expect(await inked(page, season)).toBeGreaterThan(0);

      await runClock(page, 21_000);
      await expect(drift).toHaveAttribute("data-drift", "over");
      if (season === "autumn") await expect(drift.locator("img")).toHaveCount(0);
      else expect(await inked(page, season)).toBe(0);
    });
  }
});
