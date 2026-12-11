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

import { expect, test, type Locator, type Page } from "@playwright/test";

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
      // and the banner out all the way: it fades out by GSAP too, and half gone its words are half their ink
      await expect(banner).toHaveCount(0);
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

  /*
   * A check that reads styles, not pixels (the web-quality audit's keyboard
   * walk, and tools like it), compares the focused element, its ::before and
   * ::after, and its parent, focused and not. A ring drawn on a child (as the
   * book's once was) is there to the eye and nowhere to such a check, so
   * every stop draws its ring on itself.
   */
  for (const path of PAGES) {
    test(`every stop on ${path} draws its ring on itself`, async ({ page }) => {
      await returning(page);
      await page.goto(path);
      await atRest(page, { scroll: false });
      let reached = 0;
      const same: string[] = [];
      for (let press = 0; press < 80; press++) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate(() => {
          const element = document.activeElement as HTMLElement | null;
          if (!element || element === document.body) return null;
          // the walk ends where it began, or when the keyboard leaves the page
          const met = ((window as unknown as { met?: Set<Element> }).met ??= new Set<Element>());
          if (met.has(element)) return null;
          met.add(element);
          const look = () => {
            for (const node of [element, element.parentElement])
              for (const animation of node?.getAnimations({ subtree: false }) ?? []) animation.finish();
            const props = ["outline-style", "outline-width", "outline-color", "box-shadow", "background-color", "border-color", "border-width", "color", "text-decoration-line", "transform", "opacity", "content"];
            const read = (node: Element | null, pseudo?: string) => (node ? props.map((p) => getComputedStyle(node, pseudo).getPropertyValue(p)).join("|") : "");
            return [read(element), read(element, "::before"), read(element, "::after"), read(element.parentElement)].join("#");
          };
          const focused = look();
          element.blur();
          const blurred = look();
          element.focus({ preventScroll: true });
          const name = (element.getAttribute("aria-label") ?? element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 50);
          return { key: `${element.tagName.toLowerCase()} "${name}"`, changes: focused !== blurred };
        });
        if (!stop) break;
        reached++;
        if (!stop.changes) same.push(stop.key);
      }
      expect(reached, "the keyboard reached nothing").toBeGreaterThan(0);
      expect(same, "these look the same focused and not").toEqual([]);
    });
  }
});

/*
 * Zoomed in, or read with the reader's own text spacing. 320 by 256 CSS
 * pixels is a 1280 by 1024 window at 400% (WCAG 1.4.10's own measure), and
 * 640 by 512 the same at 200%. docs/accessibility.md, "Zoom and text spacing".
 */
const ZOOM = { "400%": { width: 320, height: 256 }, "200%": { width: 640, height: 512 } } as const;

/** WCAG 1.4.12's own numbers, as a reader's style sheet or bookmarklet sets them. */
const TEXT_SPACING = "*,*::before,*::after{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";

/**
 * Words the reader cannot get at: a run of text whose own boxes reach more
 * than 2px past an ancestor that clips them (overflow hidden or clip) with
 * no scroller between to bring them in, or past the window's side with none
 * (WCAG 1.4.10, 1.4.12). What is hidden on purpose is not asked about: the
 * unheard (aria-hidden), the inert, the unseen and the visually hidden.
 */
const lost = (within: Locator) =>
  within.evaluate((root) => {
    const out: string[] = [];
    const label = (el: Element) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40)}"`;
    for (const el of root.querySelectorAll("*")) {
      if (el.closest('[aria-hidden="true"], [inert], script, style, noscript, template')) continue;
      const own = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (!own.length) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      // the words' own boxes, not their element's
      const range = document.createRange();
      let words: { l: number; t: number; r: number; b: number } | null = null;
      for (const node of own) {
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width < 1) continue;
          words = words
            ? { l: Math.min(words.l, r.left), t: Math.min(words.t, r.top), r: Math.max(words.r, r.right), b: Math.max(words.b, r.bottom) }
            : { l: r.left, t: r.top, r: r.right, b: r.bottom };
        }
      }
      if (!words || (words.r - words.l <= 2 && words.b - words.t <= 2)) continue;
      for (let a: Element | null = el; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        // a scroller of its own (a code block) brings its words in: nothing is lost
        if (/(auto|scroll)/.test(s.overflowX + s.overflowY)) break;
        if (a === document.body) {
          // the page itself never scrolls sideways, so words past its side are gone
          const past = Math.max(-words.l, words.r - document.documentElement.clientWidth);
          if (past > 2) out.push(`${label(el)} ${Math.round(past)}px past the window's side`);
          break;
        }
        const clipsX = /(hidden|clip)/.test(s.overflowX);
        const clipsY = /(hidden|clip)/.test(s.overflowY);
        if (!clipsX && !clipsY) continue;
        const box = a.getBoundingClientRect();
        if (box.width <= 2 || box.height <= 2) break; // visually hidden on purpose, for a screen reader
        const over = Math.max(
          clipsX ? box.left - words.l : 0,
          clipsX ? words.r - box.right : 0,
          clipsY ? box.top - words.t : 0,
          clipsY ? words.b - box.bottom : 0,
        );
        if (over > 2) {
          out.push(`${label(el)} cut ${Math.round(over)}px by ${label(a)}`);
          break;
        }
      }
    }
    return out;
  });

/** Waits until the page has stopped scrolling (a focus brought into view) and two frames have drawn. */
const still = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        let last = Number.NaN;
        let frames = 0;
        const tick = () => {
          frames = window.scrollY === last ? frames + 1 : 0;
          last = window.scrollY;
          if (frames >= 3) done();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

test.describe("zoomed in, or with the reader's own text spacing", () => {
  test.use({ reducedMotion: "reduce" });

  for (const [level, viewport] of Object.entries(ZOOM)) {
    test.describe(`at ${level}`, () => {
      test.use({ viewport });
      for (const path of PAGES) {
        test(`${path} keeps every word in reach, and never scrolls sideways (WCAG 1.4.10)`, async ({ page }) => {
          await returning(page);
          await page.goto(path);
          await atRest(page);
          expect(await lost(page.locator("body"))).toEqual([]);
          const sideways = await page.evaluate(() => {
            window.scrollTo(10_000, window.scrollY);
            return window.scrollX;
          });
          expect(sideways).toBe(0);
        });
      }
    });
  }

  for (const path of PAGES) {
    test(`${path} keeps every word in reach with the reader's own text spacing (WCAG 1.4.12)`, async ({ page }) => {
      await page.setViewportSize(SCREENS.laptop.viewport);
      await returning(page);
      await page.goto(path);
      await atRest(page, { scroll: false });
      await page.addStyleTag({ content: TEXT_SPACING });
      await atRest(page);
      expect(await lost(page.locator("body"))).toEqual([]);
    });
  }

  /*
   * The book's pages are a fixed height, so it is where words were lost: a
   * long title cut at the page's side, and with text spacing the foot of
   * every page (its link, the next work). The book is as tall as its fullest
   * page, in CSS (Folio.module.css, .sizer), so each page keeps all it says,
   * at every width, before script runs as after.
   */
  for (const spaced of [false, true]) {
    test(`every page of the book keeps all its words${spaced ? ", with the reader's own text spacing" : ""}`, async ({ page }) => {
      await returning(page);
      const book = page.getByRole("region", { name: "Selected work" });
      for (const viewport of [{ width: 1920, height: 1080 }, SCREENS.laptop.viewport, { width: 900, height: 800 }, SCREENS.phone.viewport, ZOOM["400%"]]) {
        await page.setViewportSize(viewport);
        await page.goto("/");
        await atRest(page, { scroll: false });
        if (spaced) await page.addStyleTag({ content: TEXT_SPACING });
        await book.scrollIntoViewIfNeeded();
        // the numerals under the book, each named by its numeral and its work
        const numerals = book.getByRole("button", { name: /^[IVXL]+ \S/ });
        const works = await numerals.count();
        expect(works).toBeGreaterThan(1);
        for (let i = 0; i < works; i++) {
          await numerals.nth(i).click();
          await expect(numerals.nth(i)).toHaveAttribute("aria-current", "true");
          await finished(page);
          await still(page);
          expect(await lost(book), `work ${i + 1} at ${viewport.width} by ${viewport.height}`).toEqual([]);
        }
      }
    });
  }

  /*
   * The nav stays over the top of the window. Going back up a page with
   * Shift+Tab, the browser brings each stop just into view, under it, unless
   * the stop asks for room (globals.css, scroll-margin-block). WCAG 2.4.11.
   */
  for (const [where, viewport] of [["at 400%", ZOOM["400%"]], ["at 200%", ZOOM["200%"]], ["on a laptop", SCREENS.laptop.viewport]] as const) {
    for (const path of ["/", "/cv", "/art", "/field-notes/haunting-the-grid", "/work/starboard"]) {
      test(`${where}, no stop on ${path} hides under the bar at the top, Tab or Shift+Tab (WCAG 2.4.11)`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await returning(page);
        await page.goto(path);
        await atRest(page, { scroll: false });
        const hidden: string[] = [];
        for (const key of ["Tab", "Shift+Tab"]) {
          // Shift+Tab sets out from the foot of the page
          if (key === "Shift+Tab")
            await page.evaluate(() => {
              (document.activeElement as HTMLElement | null)?.blur();
              window.scrollTo(0, document.documentElement.scrollHeight);
            });
          await page.evaluate(() => ((window as unknown as { met?: Set<Element> }).met = new Set<Element>()));
          for (let press = 0; press < 90; press++) {
            await page.keyboard.press(key);
            await still(page);
            const stop = await page.evaluate(() => {
              const element = document.activeElement as HTMLElement | null;
              if (!element || element === document.body) return null;
              const met = (window as unknown as { met: Set<Element> }).met;
              if (met.has(element)) return null;
              met.add(element);
              const box = element.getBoundingClientRect();
              if (box.width < 2 || box.height < 2) return { name: "", hidden: false };
              // nine points across it: is every one off the window, or under something fixed?
              let covered = 0;
              for (const fx of [0.1, 0.5, 0.9])
                for (const fy of [0.1, 0.5, 0.9]) {
                  const x = box.left + box.width * fx;
                  const y = box.top + box.height * fy;
                  if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) {
                    covered++;
                    continue;
                  }
                  const top = document.elementFromPoint(x, y);
                  if (!top || element.contains(top) || top.contains(element)) continue;
                  for (let n: Element | null = top; n; n = n.parentElement)
                    if (/^(fixed|sticky)$/.test(getComputedStyle(n).position)) {
                      covered++;
                      break;
                    }
                }
              const name = (element.getAttribute("aria-label") ?? element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
              return { name: `${element.tagName.toLowerCase()} "${name}"`, hidden: covered === 9 };
            });
            if (!stop) break;
            if (stop.hidden) hidden.push(`${key}: ${stop.name}`);
          }
        }
        expect(hidden).toEqual([]);
      });
    }
  }

  test("the home page's first words start below the nav, zoomed in and on a phone on its side", async ({ page }) => {
    await returning(page);
    for (const viewport of [ZOOM["400%"], ZOOM["200%"], { width: 844, height: 390 }, SCREENS.phone.viewport, SCREENS.laptop.viewport]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await atRest(page, { scroll: false });
      const [nav, words] = await Promise.all([page.locator("nav.fixed").boundingBox(), page.locator(".hero-prehead").boundingBox()]);
      expect(words!.y, `at ${viewport.width} by ${viewport.height}`).toBeGreaterThanOrEqual(nav!.y + nav!.height);
    }
  });
});

/*
 * A finger's room (WCAG 2.5.8): every target at least 24 by 24 CSS px, or
 * with room round it, a 24px circle on its middle touching no other target
 * and no other small one's circle. A link in a run of words is let through,
 * as the criterion lets it. A radio drawn by its label is the label's size.
 */
for (const path of PAGES) {
  test(`every target on ${path} is a finger's size, or has room round it, on a phone and a laptop (WCAG 2.5.8)`, async ({ browser }) => {
    for (const device of Object.values(SCREENS)) {
      const context = await browser.newContext({ ...device, reducedMotion: "reduce" });
      const page = await context.newPage();
      await returning(page);
      await page.goto(path);
      await atRest(page);
      const cramped = await page.evaluate(() => {
        const shown = (el: Element) => {
          if (el.closest('[aria-hidden="true"], [inert]')) return false;
          const style = getComputedStyle(el);
          if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1;
        };
        const label = (el: Element) => (el instanceof HTMLInputElement ? el.labels?.[0] : undefined);
        const targets = [
          ...document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="slider"], [role="switch"], [role="radio"], [role="tab"], [tabindex="0"]'),
        ].filter((el) => shown(el) || (label(el) && shown(label(el)!)));
        const boxes = targets.map((el) => {
          const owner = label(el);
          const r = (owner && shown(owner) ? owner : el).getBoundingClientRect();
          return { l: r.left, t: r.top + window.scrollY, r: r.right, b: r.bottom + window.scrollY, w: r.width, h: r.height };
        });
        const inSentence = (el: Element) =>
          el.tagName === "A" &&
          getComputedStyle(el).display === "inline" &&
          /\S/.test([...el.parentElement!.childNodes].filter((n) => n !== el).map((n) => n.textContent).join(""));
        const out: string[] = [];
        targets.forEach((el, i) => {
          const a = boxes[i];
          if ((a.w >= 24 && a.h >= 24) || inSentence(el)) return;
          const x = (a.l + a.r) / 2;
          const y = (a.t + a.b) / 2;
          const clash = boxes.some((o, j) => {
            if (j === i || targets[j].contains(el) || el.contains(targets[j])) return false;
            if (Math.hypot(Math.max(o.l - x, 0, x - o.r), Math.max(o.t - y, 0, y - o.b)) < 12) return true;
            return (o.w < 24 || o.h < 24) && Math.hypot((o.l + o.r) / 2 - x, (o.t + o.b) / 2 - y) < 24;
          });
          const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
          if (clash) out.push(`${el.tagName.toLowerCase()} "${name}" ${Math.round(a.w)} by ${Math.round(a.h)}`);
        });
        return out;
      });
      expect(cramped, `on a ${device.viewport.width}px screen`).toEqual([]);
      await context.close();
    }
  });
}

/*
 * What a screen reader is given, beyond the rules: what was found reading
 * each page's tree, held so it stays fixed. docs/accessibility.md, "Headings
 * and names".
 */
test.describe("what a screen reader is given", () => {
  test.use({ ...SCREENS.laptop, reducedMotion: "reduce" });

  test("each band of the home page starts with a heading, to go band to band by", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    await atRest(page, { scroll: false });
    const bands = await page.locator("main section").evaluateAll((sections) =>
      sections.map((section) => ({ band: section.id || section.className.split(" ")[0], heading: Boolean(section.querySelector("h1, h2")) })),
    );
    expect(bands.length).toBeGreaterThan(3);
    expect(bands.filter((band) => !band.heading)).toEqual([]);
    // the Experience Design band is "Denot Builds", its kicker over its title
    await expect(page.locator("#experience-design").getByRole("heading", { level: 2 })).toHaveAccessibleName(/^\S+ \S+/);
  });

  for (const path of PAGES) {
    test(`no control on ${path} is named twice over, by words beside it`, async ({ page }) => {
      await returning(page);
      await page.goto(path);
      await atRest(page);
      const tree = (await page.locator("body").ariaSnapshot()).split("\n");
      const twice: string[] = [];
      tree.forEach((line, i) => {
        const control = line.match(/^(\s*)- (link|button) "(.+?)"/);
        if (!control) return;
        const [, indent, , name] = control;
        // the next thing at its own depth, past its own insides
        const next = tree.slice(i + 1).find((later) => later.match(/^\s*/)![0].length <= indent.length);
        const said = next?.match(/^\s*- text: "?(.+?)"?$/)?.[1];
        if (said && name.startsWith(said)) twice.push(`${name} / ${said}`);
      });
      expect(twice).toEqual([]);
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
