import { expect, test } from "@playwright/test";
import { frames, hydrated, jumpBy } from "./support/settle";
import { returning } from "./support/visitor";
import { html, bookmark, pick, bulb, startsAgain } from "./support/seasons";

/**
 * The seasons for a visitor who asks for less motion.
 * Seasons: docs/seasons.md; shared helpers: e2e/support/seasons.ts.
 */

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("swaps at once, with no night, no flying leaf and nothing drifting", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("analytics-consent", "false");
      } catch {}
    });
    await page.goto("/");
    // The bookmark simply appears.
    await expect(bookmark(page)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".season-guide")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(bookmark(page)).toHaveCount(0);

    // On the home page: starts again at once, with no night.
    await startsAgain(page, async () => {
      await pick(page, "Winter");
      await expect(page.locator(".season-night")).toBeHidden();
    });
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(page.locator(".season-night")).toBeHidden();
    // The canvas is there but nothing is ever drawn on it.
    const blank = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-season-particles]");
      if (!canvas) return true;
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      return data.every((value) => value === 0);
    });
    expect(blank).toBe(true);

    // Elsewhere: swaps at once, in place.
    await page.goto("/about");
    await pick(page, "Spring");
    await expect(html(page)).toHaveAttribute("data-season", "spring", { timeout: 400 });
    await expect(page.locator(".season-night")).toBeHidden();
  });
});

test.describe("the Festive lightbulb with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("autumn's jack-o'-lanterns stay lit, steady, with no candle flicker", async ({ page }) => {
    await returning(page, { "denot-season": "autumn", "denot-decorations": "on" });
    await page.goto("/");
    const face = page.locator("#hero .season-lantern").first();
    await expect(face).toBeAttached({ timeout: 15_000 });
    for (const lit of [face, page.locator("#hero .season-lantern-light").first()]) {
      await expect(lit).toHaveCSS("animation-name", "none");
      await expect(lit).toHaveCSS("opacity", "1");
    }
  });

  test("winter's Christmas lights stay lit, steady, with no blinking", async ({ page }) => {
    await returning(page, { "denot-season": "winter", "denot-decorations": "on" });
    await page.goto("/");
    const lit = page.locator("#hero .season-light-lit");
    await expect(lit.first()).toBeAttached({ timeout: 15_000 });
    const all = await lit.evaluateAll((els) => els.map((el) => [getComputedStyle(el).animationName, getComputedStyle(el).opacity]));
    expect(all.length).toBeGreaterThan(8);
    expect(new Set(all.map(([name, opacity]) => `${name} ${opacity}`))).toEqual(new Set(["none 1"]));
  });

  test("turns Festive on with no flicker and no sparkles", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await bulb(page).click({ timeout: 15_000 });
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(bulb(page).locator("img")).toHaveCSS("animation-name", "none");
    await expect(bulb(page).locator(".festive-sparks")).toBeHidden();
  });

  test("spring's dew holds still: there with its point of light, but not glittering", async ({ page }) => {
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    for (const on of ["leaf", "grass"]) {
      const drop = page.locator(`#hero .season-dewdrop[data-on="${on}"]`).first();
      await expect(drop).toBeAttached({ timeout: 15_000 });
      await expect(drop).toHaveCSS("display", "inline");
      const glitter = drop.locator(".season-glitter");
      await expect(glitter).toHaveCSS("animation-name", "none");
      await expect(glitter).toHaveCSS("opacity", "0");
    }
  });

  test("spring's lanterns and its light hold still: lit, hanging straight, steady", async ({ page }) => {
    await returning(page, { "denot-season": "spring", "denot-decorations": "on" });
    await page.goto("/");
    await expect(page.locator("#hero .season-paper-lantern").first()).toBeAttached({ timeout: 15_000 });
    for (const piece of [".season-paper-sway", ".season-paper-bloom", ".season-crown-glow", ".season-soft-glow", ".season-uplight"]) {
      const first = page.locator(`#hero ${piece}`).first();
      await expect(first).toHaveCSS("animation-name", "none");
      await expect(first).toHaveCSS("opacity", "1");
    }
    await expect(page.locator("#hero .season-paper-sway").first()).toHaveCSS("transform", "none");
  });

  test("never pulses", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await expect(bulb(page)).toBeVisible({ timeout: 15_000 });
    await hydrated(page);
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(bulb(page)).not.toHaveAttribute("data-nudging");
  });
});
