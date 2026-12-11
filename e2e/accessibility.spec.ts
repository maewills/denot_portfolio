/**
 * Accessibility, as the site is built: axe-core's WCAG 2.0 to 2.2 A and AA
 * rules over every page, in every season, on a phone and a laptop, and over
 * what a visitor opens on top of them (the cookie banner, the season
 * bookmark, the phone menu, a case study's panel, the Ko-fi dialog, the
 * slider at both ends, Festive). With the skip link, the one thing the rules
 * cannot see working. What is checked, what is let through and why, and what
 * a person still has to check: docs/accessibility.md.
 */
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { hydrated } from "./support/settle";
import { returning, starsGone } from "./support/visitor";

/** axe-core, a dev dependency, put into each page as a script */
const AXE = path.join(process.cwd(), "node_modules", "axe-core", "axe.min.js");

/** The rules: WCAG 2.0, 2.1 and 2.2 at A and AA, and axe's best practice (landmarks, headings). */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/**
 * Pure decoration, unheard (aria-hidden) and drawn as a picture is: the
 * library stamps (the date stamps on the "Write to" slip, the ownership
 * stamp), worn on purpose. Text that is pure decoration has no contrast
 * minimum (WCAG 1.4.3, "Incidental"). docs/accessibility.md, "Let through".
 */
const DECORATION = ['.stamp[aria-hidden="true"]', '[aria-hidden="true"] > .stamp'];

const SEASONS = ["autumn", "winter", "spring", "summer"] as const;
const PAGES = [
  "/",
  "/about",
  "/work",
  "/work/starboard",
  "/cv",
  "/art",
  "/field-notes",
  "/field-notes/haunting-the-grid",
  "/field-notes/style-sample",
  "/field-notes/tag/design",
  "/links",
  "/sponsor",
  "/privacy",
  "/terms",
  "/no-such-page",
];
const SCREENS = {
  laptop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
} as const;

type Finding = { rule: string; impact: string | null; nodes: string[] };

/** Waits for every animation that ends to have ended (an entrance, a dialog opening), or four seconds. */
const finished = (page: Page) =>
  page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
          .map((animation) => animation.finished.catch(() => {})),
      ),
      new Promise((done) => setTimeout(done, 4000)),
    ]),
  );

/**
 * Lets the page come to rest: hydrated, its fonts in, what comes in as it
 * is scrolled to has come in (down the page and back, unless `scroll` is
 * false), and every entrance has finished. axe reads the styles, so it
 * waits on those and not on the network: on a page's second load (a season
 * picked) Playwright never sees its links' prefetches end, and a wait for
 * the network to go quiet ran out its time in every season.
 */
async function atRest(page: Page, { scroll = true } = {}) {
  await hydrated(page);
  await page.evaluate(() => document.fonts.ready);
  await starsGone(page);
  if (scroll)
    await page.evaluate(async () => {
    const step = window.innerHeight * 0.7;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 80));
    }
    window.scrollTo(0, 0);
  });
  await finished(page);
}

/** What axe finds wrong with the page as it is now: each rule broken, and where. */
async function axe(page: Page): Promise<Finding[]> {
  if (!(await page.evaluate(() => "axe" in window))) await page.addScriptTag({ path: AXE });
  return page.evaluate(
    async ({ tags, decoration }) => {
      const axe = (window as unknown as { axe: { run: (context: unknown, options: unknown) => Promise<{ violations: { id: string; impact: string | null; nodes: { target: string[]; failureSummary?: string }[] }[] }> } }).axe;
      const { violations } = await axe.run(
        { include: [["html"]], exclude: decoration.map((selector) => [selector]) },
        { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] },
      );
      return violations.map((v) => ({
        rule: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => `${n.target.join(" ")}: ${(n.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240)}`),
      }));
    },
    { tags: TAGS, decoration: DECORATION },
  );
}

/** Shows a season, as a visitor who picked it with the picker sees it (docs/seasons.md), and reloads into it. */
async function inSeason(page: Page, season: string) {
  await page.evaluate((season) => {
    window.localStorage.setItem("denot-season", "follow");
    window.sessionStorage.setItem("denot-season-preview", season);
  }, season);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-season", season);
}

for (const [screen, device] of Object.entries(SCREENS)) {
  test.describe(`on a ${screen}`, () => {
    test.use({ ...device, reducedMotion: "reduce" });

    for (const path of PAGES) {
      test(`${path} breaks no rule, in any season`, async ({ page }) => {
        test.setTimeout(150_000);
        await returning(page);
        await page.goto(path);
        const found: Record<string, Finding[]> = {};
        for (const season of SEASONS) {
          if (season !== "autumn") await inSeason(page, season);
          await atRest(page);
          const findings = await axe(page);
          if (findings.length) found[season] = findings;
        }
        expect(found).toEqual({});
      });
    }

    test("Festive breaks no rule, in any season", async ({ page }) => {
      test.setTimeout(150_000);
      await returning(page, { "denot-decorations": "on" });
      const found: Record<string, Finding[]> = {};
      for (const path of ["/", "/about"]) {
        await page.goto(path);
        for (const season of SEASONS) {
          if (season !== "autumn") await inSeason(page, season);
          await expect(page.locator("html")).toHaveAttribute("data-deco", "on");
          await atRest(page);
          const findings = await axe(page);
          if (findings.length) found[`${path} ${season}`] = findings;
        }
      }
      expect(found).toEqual({});
    });

    test("a first visit's cookie banner and season bookmark break no rule", async ({ page }) => {
      await page.goto("/");
      // unscrolled: scrolling puts the bookmark away
      await atRest(page, { scroll: false });
      const banner = page.getByRole("region", { name: "Cookie preferences" });
      await expect(banner).toBeVisible();
      // in all the way: it fades in by GSAP (CookieConsent.tsx), which the page's animations do not list
      await expect(banner).toHaveCSS("opacity", "1");
      expect(await axe(page)).toEqual([]);
      // answered, the bookmark drops on the home page (src/lib/season/bookmark-stay.ts)
      await banner.getByRole("button", { name: "Essential Only" }).click();
      await expect(page.getByRole("dialog", { name: /Autumn\s*is where/i })).toBeVisible({ timeout: 30_000 });
      await finished(page);
      expect(await axe(page)).toEqual([]);
    });

    test("the slider at both ends, a case study's panel and the Ko-fi dialog break no rule", async ({ page }) => {
      test.setTimeout(120_000);
      await returning(page);
      await page.goto("/");
      await atRest(page);
      const slider = page.getByRole("slider");
      await slider.scrollIntoViewIfNeeded();
      for (const end of ["Home", "End"]) {
        await slider.focus();
        await page.keyboard.press(end);
        await finished(page);
        expect(await axe(page), end).toEqual([]);
      }

      await page.goto("/work");
      await atRest(page);
      await page.locator('a.btn-arrow[href^="/work/"]').first().click();
      await expect(page.locator("dialog[open]")).toBeVisible();
      await finished(page);
      expect(await axe(page), "a case study's panel").toEqual([]);

      await page.goto("/sponsor");
      await atRest(page);
      await page.locator('[data-support="kofi"]').first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await axe(page), "the Ko-fi dialog").toEqual([]);
    });
  });
}

test.describe("on a phone", () => {
  test.use({ ...SCREENS.phone, reducedMotion: "reduce" });

  test("the open menu breaks no rule", async ({ page }) => {
    await returning(page);
    await page.goto("/about");
    await atRest(page);
    await page.locator(".nav-menu-button").click();
    await expect(page.locator("#nav-menu")).toBeVisible();
    await finished(page);
    expect(await axe(page)).toEqual([]);
  });
});

test.describe("the skip link", () => {
  test.use({ ...SCREENS.laptop, reducedMotion: "reduce" });

  test("is the first thing the keyboard reaches, shows itself, and goes past the nav to the page", { tag: "@smoke" }, async ({ page }) => {
    await returning(page);
    for (const path of ["/", "/about", "/work/starboard", "/links", "/privacy"]) {
      await page.goto(path);
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Skip to content" });
      await expect(skip, path).toBeFocused();
      await expect(skip, path).toBeInViewport();
      await expect(skip, path).toHaveAttribute("href", "#main");
      await page.keyboard.press("Enter");
      // the place Tab goes on from is now the page itself, past the nav
      await page.keyboard.press("Tab");
      // (a nav inside the page, as the link-in-bio page's list of links is, is the page's own)
      const after = await page.evaluate(() => ({
        inMain: !!document.activeElement?.closest("main#main"),
        inSiteNav: !!document.activeElement?.closest("nav") && !document.activeElement?.closest("main"),
      }));
      expect(after, path).toEqual({ inMain: true, inSiteNav: false });
    }
  });

  test("is out of sight until the keyboard reaches it", async ({ page }) => {
    await returning(page);
    await page.goto("/about");
    await expect(page.getByRole("link", { name: "Skip to content" })).not.toBeInViewport();
  });
});

/**
 * How much of a control's keyboard ring can be seen: the pixels in and
 * around it (8 px out) that differ by 3:1 or more between it focused and
 * not (WCAG 2.4.7, 1.4.11), against its perimeter, the pixels a 1 px ring
 * round it would take. Reached by the keyboard, so it is the ring a
 * keyboard shows (:focus-visible).
 */
async function ring(page: Page, control: ReturnType<Page["locator"]>) {
  await control.scrollIntoViewIfNeeded();
  await page.keyboard.press("Tab"); // the keyboard, not a pointer, is what the page last saw
  await control.focus();
  await expect(control).toBeFocused();
  await finished(page);
  const box = await control.boundingBox();
  if (!box) throw new Error("not on the page");
  const viewport = page.viewportSize()!;
  const x = Math.max(0, box.x - 8), y = Math.max(0, box.y - 8);
  const clip = { x, y, width: Math.min(viewport.width, box.x + box.width + 8) - x, height: Math.min(viewport.height, box.y + box.height + 8) - y };
  const picture = () => page.screenshot({ clip, animations: "disabled", caret: "hide" }).then((png) => png.toString("base64"));
  const focused = await picture();
  await control.evaluate((element) => (element as HTMLElement).blur());
  await finished(page);
  const unfocused = await picture();
  const strong = await page.evaluate(async ([a, b]) => {
    const pixels = async (png: string) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    };
    const [f, u] = await Promise.all([pixels(a), pixels(b)]);
    const linear = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const luminance = (d: Uint8ClampedArray, k: number) => 0.2126 * linear(d[k]) + 0.7152 * linear(d[k + 1]) + 0.0722 * linear(d[k + 2]);
    let count = 0;
    for (let k = 0; k < f.length; k += 4) {
      const l1 = luminance(f, k), l2 = luminance(u, k);
      if ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) >= 3) count++;
    }
    return count;
  }, [focused, unfocused]);
  return { strong, perimeter: Math.round(2 * (Math.min(box.width, viewport.width) + Math.min(box.height, viewport.height))) };
}

test.describe("a keyboard's ring", () => {
  test.use({ ...SCREENS.laptop, reducedMotion: "reduce" });

  /*
   * Each of these would lose a ring drawn outside it: the primary button and
   * the case study's way out are notched by a mask, the book's Read link is
   * too, the video's button fills a frame that hides what overflows it, and
   * the book's own ring was once nowhere. docs/accessibility.md, "Focus".
   */
  const CUT_AWAY: [string, string, (page: Page) => ReturnType<Page["locator"]>][] = [
    ["/about", "the primary button", (page) => page.locator("main .btn-primary").first()],
    ["/", "the book", (page) => page.locator('[role="region"][data-track-location="selected-works"]')],
    ["/", "the book's Read link", (page) => page.getByRole("link", { name: "Read the case study", exact: true })],
    ["/work/starboard", "the way out to the live work", (page) => page.getByRole("link", { name: /^Visit starboardmanifest\.com/ }).first()],
    ["/field-notes/style-sample", "a film's play button", (page) => page.locator(".n-video-play").first()],
  ];
  for (const [path, what, find] of CUT_AWAY) {
    test(`shows on ${what} (${path}), at 3:1`, async ({ page }) => {
      await returning(page);
      await page.goto(path);
      await atRest(page);
      const { strong, perimeter } = await ring(page, find(page));
      expect(strong, `${strong} pixels changed by 3:1 or more; a ring round it takes ${perimeter}`).toBeGreaterThanOrEqual(perimeter);
    });
  }
});

test("the home page breaks no rule, in autumn on a laptop", { tag: "@smoke" }, async ({ page }) => {
  await page.setViewportSize(SCREENS.laptop.viewport);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await returning(page);
  await page.goto("/");
  await atRest(page);
  expect(await axe(page)).toEqual([]);
});
