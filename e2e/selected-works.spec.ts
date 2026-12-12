import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { FLICK_WITHIN_MS } from "../src/components/folio/flip-math";
import { AnalyticsRecorder, acceptAll } from "./support/analytics";
import { holdStill } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * Selected Work: the book on the home page (src/components/folio) and the
 * case studies it opens (src/components/case-study, src/app/work).
 *
 * The book holds the case studies numbered in the stand-in Notion's Work rows,
 * in that order (BOOK_ORDER, e2e/support/fake-notion-data.mts): REPO THEM
 * second, and Mobile Free Mondays, with no number, left out.
 */

const WORKS = ["Starboard Manifest", "REPO THEM", "Sea-Buddies", "How to Puzzle Out AI Writing", "Dead Good Club"];

const folio = (page: Page) => page.getByRole("region", { name: "Selected work" });
/** The numeral under the book that turns to a work: named by the numeral it shows, then the work (Folio.tsx). */
const numeral = (page: Page, i: number) => folio(page).getByRole("button", { name: `${["I", "II", "III", "IV", "V"][i]} ${WORKS[i]}`, exact: true });
/** The way into the case study at the foot of the page: named by its own words, described by the work's name (FolioPages.tsx). */
const study = (page: Page) => folio(page).getByRole("link", { name: "Read the case study", exact: true });
const book = (page: Page) => folio(page).locator("> div").first();
const leaf = (page: Page) => folio(page).locator("[inert]");
const panel = (page: Page) => page.locator("dialog[open]");

/** Which work the book rests on, from 0. It only changes once a turn has finished. */
async function expectWork(page: Page, index: number) {
  await expect(folio(page)).toHaveAttribute("data-folio-index", String(index));
  await expect(leaf(page)).toHaveCount(0);
}

/**
 * The wide and the phone pages are both in the document and the stylesheet
 * shows one, so text is matched among what is visible.
 */
const shown = (page: Page, text: string) => folio(page).getByText(text, { exact: true }).filter({ visible: true });

/**
 * Put the book in the middle of the screen and wait for it to stay there.
 * Jumping straight to the section skips everything above it, which is still
 * loading and nudging the layout for a moment; a click aimed meanwhile misses.
 */
async function centreBook(page: Page) {
  for (let pass = 0; pass < 2; pass++) {
    await folio(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForFunction(
      () =>
        new Promise<boolean>((resolve) => {
          const el = document.querySelector("[data-folio-index]")!;
          const top = el.getBoundingClientRect().top;
          const y = window.scrollY;
          setTimeout(() => resolve(el.getBoundingClientRect().top === top && window.scrollY === y), 500);
        })
    );
  }
}

/**
 * Open the home page with the book in the middle of the screen, nothing over
 * it, at rest.
 *
 * About 0.7s after the book comes into view its first page lifts a corner, for
 * about 1.5s (`peek`, src/components/folio/use-flip.ts). While a page is in
 * the air the book's links are taken out, so a link found just before the
 * lift is gone when it is used: its box is null. So this waits until the
 * corner has lifted and fallen back. With reduced motion it never lifts.
 */
async function openBook(page: Page) {
  // A visitor who has answered the cookie banner and the season bookmark:
  // neither comes up over the book (e2e/support/visitor.ts).
  await returning(page);
  // Noted from the first script on, as the lift can come and go before the
  // test looks.
  await page.addInitScript(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector("[data-folio-index] [inert]")) return;
      (window as Window & { bookLifted?: boolean }).bookLifted = true;
      watch.disconnect();
    });
    watch.observe(document, { childList: true, subtree: true });
  });
  await page.goto("/");
  await centreBook(page);
  await page.waitForFunction(
    () => (window as Window & { bookLifted?: boolean }).bookLifted || matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  await expectWork(page, 0);
}

/** A point on the book, as fractions of its width and height. */
async function point(target: Locator, fx: number, fy: number) {
  const box = (await target.boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
}

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

test.describe("Selected Work on a wide screen", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the first work as a spread that fills the section", { tag: "@smoke" }, async ({ page }) => {
    await openBook(page);
    const box = (await book(page).boundingBox())!;
    expect(Math.round(box.x)).toBe(0);
    expect(Math.round(box.width)).toBe(page.viewportSize()!.width);

    await expect(folio(page).getByRole("heading", { name: WORKS[0] })).toBeVisible();
    await expect(shown(page, "Page I of V")).toBeVisible();
    await expect(shown(page, "The Problem")).toBeVisible();
    await expect(folio(page).locator('[data-device="desktop"]').first()).toBeVisible();
    await expect(folio(page).locator('[data-device="phone"]').first()).toBeVisible();
    await expect(folio(page).getByRole("button", { name: "Previous page" })).toBeDisabled();
  });

  test("each work links out to the live product, with screenshots on both screens", async ({ page }) => {
    await openBook(page);
    const visit = folio(page).getByRole("link", { name: "Visit starboardmanifest.com (opens in a new tab)" }).filter({ visible: true });
    await expect(visit).toHaveCount(1);
    await expect(visit).toHaveText("Visit starboardmanifest.com");
    await expect(visit).toHaveAttribute("href", "https://www.starboardmanifest.com/");
    await expect(visit).toHaveAttribute("target", "_blank");
    await expect(visit).toHaveAttribute("rel", "noopener noreferrer");
    // It sits under the screenshots, on the left page.
    const [link, shot] = await Promise.all([visit.boundingBox(), folio(page).locator('[data-device="desktop"]').first().boundingBox()]);
    expect(link!.y).toBeGreaterThan(shot!.y + shot!.height - 1);
    expect(link!.x + link!.width).toBeLessThan(720);

    // REPO THEM's is the repository.
    await numeral(page, 1).click();
    await expectWork(page, 1);
    await expect(folio(page).getByRole("link", { name: /^Visit the repo on GitHub/ }).filter({ visible: true })).toHaveAttribute("href", "https://github.com/maewills/repo-them-cms");

    // Sea-Buddies has its own site, and a screenshot on each screen. (A frame
    // with none says "Coming soon": src/components/folio/Folio.test.tsx.)
    await numeral(page, 2).click();
    await expectWork(page, 2);
    await expect(folio(page).getByRole("link", { name: "Visit Sea-Buddies (opens in a new tab)", exact: true }).filter({ visible: true })).toHaveAttribute("href", "https://sea-buddies.deadgoodclub.com/");
    await expect(folio(page).getByRole("img", { name: /^Sea-Buddies on a phone/ }).filter({ visible: true })).toBeVisible();
    await expect(folio(page).locator("[data-soon]").filter({ visible: true })).toHaveCount(0);
    await expect(shown(page, "Fig. III: Sea-Buddies, a decorated tank")).toBeVisible();
  });

  test("a case study links to the product at its top, on its screenshots and at its end", async ({ page }) => {
    await page.goto("/work/starboard");
    const visit = page.getByRole("link", { name: "Visit starboardmanifest.com (opens in a new tab)" });
    await expect(visit).toHaveCount(3);
    for (const link of await visit.all()) {
      await expect(link).toHaveAttribute("href", "https://www.starboardmanifest.com/");
      await expect(link).toHaveAttribute("target", "_blank");
    }
    await expect(visit.first()).toHaveText("Visit starboardmanifest.com ↗");
    await expect(visit.first()).toBeInViewport();

    await page.goto("/work/how-to-puzzle-out-ai-writing");
    await expect(page.getByRole("link", { name: "Visit AI Writing Tells (opens in a new tab)" }).first()).toHaveAttribute("href", "https://crossword.deadgoodclub.com/");
    await expect(page.locator("[data-soon]")).toHaveCount(0);
  });

  test("turns a page on a click: right page forward, left page back", { tag: "@smoke" }, async ({ page }) => {
    await openBook(page);
    const right = await point(book(page), 0.8, 0.12);
    const left = await point(book(page), 0.2, 0.12);

    await page.mouse.click(right.x, right.y);
    // The page is in the air before the book rests on the next work.
    await expect(leaf(page)).toHaveCount(1);
    await expectWork(page, 1);
    await expect(folio(page).getByRole("heading", { name: WORKS[1] })).toBeVisible();

    await page.mouse.click(right.x, right.y);
    await expectWork(page, 2);
    await page.mouse.click(left.x, left.y);
    await expectWork(page, 1);
  });

  test("the corner lift on arrival gives way to the reader's own turn", async ({ page }) => {
    await page.goto("/");
    await folio(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    // About 0.7s after the book comes into view, the first page lifts its corner.
    await expect(leaf(page)).toHaveCount(1, { timeout: 10_000 });
    await folio(page).getByRole("button", { name: "Next page", exact: true }).dispatchEvent("click");
    await expectWork(page, 1);
  });

  test("turns with the keyboard and with the controls under the book", async ({ page }) => {
    await openBook(page);
    await folio(page).focus();
    await page.keyboard.press("ArrowRight");
    await expectWork(page, 1);
    await page.keyboard.press("ArrowLeft");
    await expectWork(page, 0);

    await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
    await expectWork(page, 1);
    await folio(page).getByRole("button", { name: "Next Sea-Buddies", exact: true }).click();
    await expectWork(page, 2);

    // A numeral jumps there, riffling through the pages in between.
    await numeral(page, 0).click();
    await expectWork(page, 0);
    await numeral(page, 4).click();
    await expectWork(page, 4);
    await expect(folio(page).getByRole("button", { name: "Next page", exact: true })).toBeDisabled();
    await expect(folio(page).getByText("Finis").filter({ visible: true })).toBeVisible();
  });

  test("follows a drag: far enough turns the page, a nudge lets it fall back", async ({ page }) => {
    await openBook(page);
    await drag(page, await point(book(page), 0.9, 0.5), await point(book(page), 0.4, 0.5));
    await expectWork(page, 1);

    await page.mouse.move(...(Object.values(await point(book(page), 0.9, 0.5)) as [number, number]));
    await page.mouse.down();
    await page.mouse.move(...(Object.values(await point(book(page), 0.86, 0.5)) as [number, number]), { steps: 4 });
    await expect(leaf(page)).toHaveCount(1);
    // Hold still, so the release carries no flick: the page reads that from
    // the events' own times, so real time has to pass, past FLICK_WITHIN_MS.
    await holdStill(page, FLICK_WITHIN_MS);
    await page.mouse.up();
    await expectWork(page, 1);

    await drag(page, await point(book(page), 0.2, 0.5), await point(book(page), 0.7, 0.5));
    await expectWork(page, 0);
    // Dragging selects no text and never slides the page sideways.
    expect(await page.evaluate(() => String(getSelection()))).toBe("");
    expect(await page.evaluate(() => [document.body.scrollLeft, window.scrollX])).toEqual([0, 0]);
  });

  test("a drag that starts on a link turns nothing and opens nothing", async ({ page, context }) => {
    await openBook(page);
    const opened: string[] = [];
    context.on("page", (popup) => opened.push(popup.url()));
    const controls = [
      study(page),
      folio(page).getByRole("link", { name: /^Visit starboardmanifest\.com/ }).filter({ visible: true }),
    ];
    for (const control of controls) {
      const box = (await control.boundingBox())!;
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await drag(page, from, { x: from.x - 400, y: from.y });
      await expect(leaf(page)).toHaveCount(0);
      await expectWork(page, 0);
      await expect(page).toHaveURL(/\/$/);
      await expect(panel(page)).toHaveCount(0);
    }
    expect(opened).toEqual([]);
    // The page beside them still turns.
    await drag(page, await point(book(page), 0.9, 0.12), await point(book(page), 0.4, 0.12));
    await expectWork(page, 1);
  });

  test("every work's pages fit, with nothing cut off", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [1920, 1440, 1100, 900]) {
      await page.setViewportSize({ width, height: 900 });
      await openBook(page);
      for (let i = 0; i < WORKS.length; i++) {
        if (i) await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
        await expectWork(page, i);
        const spill = await folio(page).evaluate((el) =>
          Math.max(
            0,
            ...[...el.querySelectorAll<HTMLElement>("h3")]
              // the pages on show, not the copies the book is sized by
              .filter((h) => h.offsetParent && !h.closest('[aria-hidden="true"]'))
              .map((h) => {
                const pad = h.parentElement!.parentElement!;
                const box = pad.getBoundingClientRect();
                return Math.max(
                  pad.scrollHeight - pad.clientHeight,
                  ...[...pad.children].map((child) => child.getBoundingClientRect().bottom - box.bottom),
                  // a title too long for one line wraps; it is never cut at the page's edge
                  h.scrollWidth - h.clientWidth,
                  h.getBoundingClientRect().right - box.right
                );
              })
          )
        );
        expect(spill, `${WORKS[i]} at ${width}px`).toBeLessThanOrEqual(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    }
  });

  /*
   * The book is as tall as its fullest page (Folio.module.css, .sizer): at
   * 1280 px a stand-in page needs more than the height it is drawn at. All
   * that is drawn the book's height takes that height too: the pages at rest
   * and in the air, their shadows, and the ring round it on the keyboard.
   */
  test("when its words make the book taller, a page in the air and the ring are as tall as it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openBook(page);
    const tall = await book(page).evaluate((el) => {
      const width = el.getBoundingClientRect().width / 2;
      return { height: el.getBoundingClientRect().height, drawn: Math.min(Math.max(600, width * 0.9), 820) };
    });
    expect(tall.height, "taller than drawn, so the rest is tested at a height of its words' making").toBeGreaterThan(tall.drawn + 1);

    // the ring, drawn by the book's region on itself, just inside the book's edge
    await folio(page).focus();
    const ring = await folio(page).evaluate((el) => ({ visible: el.matches(":focus-visible"), height: parseFloat(getComputedStyle(el, "::after").height) }));
    expect(ring.visible).toBe(true);
    expect(Math.abs(ring.height - (tall.height - 6))).toBeLessThan(1);
    await folio(page).evaluate((el) => (el as HTMLElement).blur());

    // a page held in the air, halfway over
    const from = await point(book(page), 0.9, 0.12);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - tall.height * 0.5, from.y, { steps: 8 });
    await expect(leaf(page)).toHaveCount(1);
    // every part's own height, before the turn's 3D lean (offsetHeight, rounded as the book's is);
    // a part is known by its stylesheet class, built as a hash and then its name ("x1y2_page")
    const heights = await book(page).evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>(":scope > div, :scope > div > div, [inert] div")]
        .map((part) => ({ part, name: [...part.classList].map((c) => c.match(/(?:^|_)(leaf|strip|face|clone|page|sheet|shadow)$/)?.[1]).find(Boolean) }))
        // drawn: not in the phone's sheet, which a wide screen leaves out
        .filter(({ part, name }) => name && part.getClientRects().length > 0)
        // not the copies the book is sized by
        .filter(({ part }) => !part.closest('[aria-hidden="true"]:not([inert])'))
        .map(({ part, name }) => ({ part: name!, height: part.offsetHeight }))
    );
    expect(new Set(heights.map(({ part }) => part))).toEqual(new Set(["leaf", "strip", "face", "clone", "page", "sheet", "shadow"]));
    for (const { part, height } of heights) expect(Math.abs(height - Math.round(tall.height)), part).toBeLessThanOrEqual(1);
    await page.mouse.up();
  });

  test("a click gives the book its arrow keys, without the keyboard's ring", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openBook(page);
    const right = await point(book(page), 0.8, 0.3);
    await page.mouse.click(right.x, right.y);
    await expectWork(page, 1);
    // focused, so the arrow keys turn it; the ring is the keyboard's (WCAG 2.4.7), not the mouse's
    expect(await folio(page).evaluate((el) => ({ focused: document.activeElement === el, ring: el.matches(":focus-visible") }))).toEqual({ focused: true, ring: false });
    await page.keyboard.press("ArrowRight");
    await expectWork(page, 2);
  });

  test("with reduced motion a turn is an instant swap", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openBook(page);
    const right = await point(book(page), 0.8, 0.12);
    await page.mouse.click(right.x, right.y);
    await expect(folio(page)).toHaveAttribute("data-folio-index", "1");
    await expect(leaf(page)).toHaveCount(0);
  });

  test("a case study opens as a panel at its own address, and Back returns to the book", { tag: "@smoke" }, async ({ page }) => {
    await openBook(page);
    await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
    await expectWork(page, 1);
    const scrolled = await page.evaluate(() => window.scrollY);

    await expect(study(page)).toHaveAccessibleDescription("REPO THEM");
    await study(page).click();
    await expect(page).toHaveURL(/\/work\/repothem$/);
    await expect(panel(page)).toBeVisible();
    await expect(panel(page).getByRole("heading", { level: 2, name: "REPO THEM" })).toBeVisible();
    // its place among every study, counted through the Work page's chapters
    await expect(panel(page).getByText("Case study II of VI")).toBeVisible();
    // It is a panel over the page, not the page itself: the book is still there behind it.
    const side = () => panel(page).locator("[data-case-study-panel]").boundingBox();
    await expect.poll(async () => Math.round((await side())!.x + (await side())!.width)).toBe(1440);
    expect((await side())!.width).toBeLessThan(800);
    await expect(folio(page)).toBeAttached();

    // The next study (the Work page's order: Indie builds is Starboard, REPO
    // THEM, The Dead Good Club, Mobile Free Mondays) replaces this one, and
    // the book behind follows along.
    await panel(page).getByRole("link", { name: /Next study: Dead Good Club/ }).click();
    await expect(page).toHaveURL(/\/work\/deadgoodclub$/);
    await expect(panel(page).getByRole("heading", { level: 2, name: "Dead Good Club" })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(panel(page)).toHaveCount(0);
    await expectWork(page, 4);
    // The page behind is where it was left.
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrolled)).toBeLessThan(5);
  });

  test("the panel closes from its button, from Escape, from the backdrop and from Back, and the keyboard goes on from the link that opened it", async ({ page }) => {
    await openBook(page);
    const open = async () => {
      await expect(study(page)).toHaveAccessibleDescription("Starboard Manifest");
      // opened from the keyboard, as a screen reader opens it
      await study(page).focus();
      await page.keyboard.press("Enter");
      await expect(panel(page)).toBeVisible();
    };
    const closed = async () => {
      await expect(panel(page)).toHaveCount(0);
      await expect(page).toHaveURL(/\/$/);
      await expectWork(page, 0);
      // a dialog taken out of the page gives the focus to nobody; the panel
      // gives it back to the link (WCAG 2.4.3)
      await expect(study(page)).toBeFocused();
    };

    await open();
    await panel(page).getByRole("button", { name: "Back to all work" }).click();
    await closed();

    await open();
    await page.keyboard.press("Escape");
    await closed();

    await open();
    await page.mouse.click(120, 450);
    await closed();

    await open();
    await page.goBack();
    await closed();
  });

  test("opened directly, a case study is a page of its own", { tag: "@smoke" }, async ({ page }) => {
    await returning(page);
    const response = await page.goto("/work/deadgoodclub");
    expect(response!.status()).toBe(200);
    await expect(page).toHaveTitle("Dead Good Club: case study - Denot");
    await expect(page.getByRole("heading", { level: 1, name: "Dead Good Club" })).toBeVisible();
    await expect(page.locator("dialog")).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://denot.app/work/deadgoodclub");
    for (const heading of ["The problem", "What I did", "What came of it", "Field notes"]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }

    // Next study reads on in the Work page's order, read here off its own
    // contents: the piece after The Dead Good Club, whether a Selected Work
    // study or other work in the same chapter
    const work = await page.context().newPage();
    await work.goto("/work");
    const order = await work.locator(".pg-toc-list a").evaluateAll((links) => links.map((a) => a.getAttribute("href")!.slice(1)));
    await work.close();
    const next = order[order.indexOf("deadgoodclub") + 1];
    expect(next).toBeTruthy();
    await page.getByRole("link", { name: /^Next study: / }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${next}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // a study's number counts through the Work page, not the book: Mobile
    // Free Mondays, left out of the book, is the last study on the Work page
    expect(order.indexOf("mobilefreemondays")).toBeGreaterThan(order.indexOf("deadgoodclub"));
    await page.goto("/work/mobilefreemondays");
    await expect(page.getByText("Case study VI of VI")).toBeVisible();

    await page.getByRole("link", { name: "All work", exact: true }).click();
    await expect(page).toHaveURL(/\/#work$/);
    await expect(folio(page)).toBeVisible();
  });

  test("a study that does not exist is a 404, and the studies are in the sitemap", { tag: "@smoke" }, async ({ page, request }) => {
    expect((await page.goto("/work/not-a-project"))!.status()).toBe(404);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const id of ["starboard", "deadgoodclub", "sea-buddies", "how-to-puzzle-out-ai-writing", "mobilefreemondays", "repothem"]) {
      expect(sitemap).toContain(`<loc>https://denot.app/work/${id}</loc>`);
    }
    // hidden for now: no page, and not in the sitemap
    for (const id of ["wagscouts", "jungrdryas"]) {
      expect(sitemap).not.toContain(`/work/${id}<`);
      expect((await request.get(`/work/${id}`)).status(), id).toBe(404);
    }
  });

  test("the book follows the Order set in Notion, and a study left out keeps its page and plate", { tag: "@smoke" }, async ({ page, request }) => {
    await openBook(page);
    // one numeral per work in the book, in Notion's order, and none for the one left out
    const numerals = folio(page).locator("ol li button");
    // each named by its numeral, as it reads, and then the work, with no label over its words
    expect(await numerals.evaluateAll((buttons) => buttons.map((b) => [b.getAttribute("aria-label"), b.textContent]))).toEqual(
      WORKS.map((name, i) => [null, `${["I", "II", "III", "IV", "V"][i]} ${name}`])
    );
    await expect(folio(page).getByRole("button", { name: /Mobile Free Mondays/ })).toHaveCount(0);
    await expect(folio(page).getByRole("button", { name: "Next REPO THEM", exact: true }).filter({ visible: true })).toBeVisible();

    // left out of the book, Mobile Free Mondays is still a page and a plate
    expect((await request.get("/work/mobilefreemondays")).status()).toBe(200);
    await page.goto("/work");
    await expect(page.locator("#mobilefreemondays")).toBeVisible();
    // and each chapter reads in the same order: numbered first, the rest after
    // (its Work row's Theme files Mobile Free Mondays under Small worlds and play)
    const names = (title: string) =>
      page.getByRole("navigation", { name: "Themes" }).locator(".pg-toc-chapter").filter({ hasText: title }).locator("li").allInnerTexts();
    const order = async (title: string, ...works: string[]) => {
      const listed = await names(title);
      const at = works.map((name) => listed.findIndex((text) => text.includes(name)));
      expect(at, title).not.toContain(-1);
      expect(at, title).toEqual([...at].sort((a, b) => a - b));
    };
    await order("Zero-to-one products", "Starboard Manifest", "REPO THEM", "Dead Good Club");
    await order("Small worlds and play", "Sea-Buddies", "How to Puzzle Out AI Writing", "Mobile Free Mondays");
  });

  test("turning a page and opening a study are tracked", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/");
    await acceptAll(page);
    await centreBook(page);

    await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
    await expectWork(page, 1);
    await expect.poll(() => rec.posthogEvent("work_page_turned")?.properties).toMatchObject({
      project: "REPO THEM",
      project_index: 1,
      method: "nav",
    });
    await expect.poll(() => rec.gaEvent("work_page_turned")?.params.get("ep.method")).toBe("nav");

    await expect(study(page)).toHaveAccessibleDescription("REPO THEM");
    await study(page).click();
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => rec.posthogEvent("case_study_opened")?.properties).toMatchObject({
      project: "REPO THEM",
      project_index: 1,
      surface: "panel",
    });
    expect(rec.failures).toEqual([]);
  });
});

test.describe("Selected Work on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("shows one page per work and turns on a tap or a swipe", async ({ page }) => {
    await openBook(page);
    const box = (await book(page).boundingBox())!;
    expect(Math.round(box.width)).toBe(390);
    await expect(folio(page).getByRole("heading", { name: WORKS[0] })).toBeVisible();
    await expect(shown(page, "Tap or swipe to turn the page")).toBeVisible();
    // The right-hand page's long text is for wide screens only.
    await expect(shown(page, "The Problem")).toHaveCount(0);
    await expect(folio(page).getByRole("link", { name: /^Visit starboardmanifest\.com/ }).filter({ visible: true })).toHaveAttribute("href", "https://www.starboardmanifest.com/");

    const right = await point(book(page), 0.8, 0.3);
    const left = await point(book(page), 0.2, 0.3);
    await page.touchscreen.tap(right.x, right.y);
    await expectWork(page, 1);
    await page.touchscreen.tap(left.x, left.y);
    await expectWork(page, 0);

    await drag(page, await point(book(page), 0.85, 0.4), await point(book(page), 0.25, 0.4));
    await expectWork(page, 1);
    await drag(page, await point(book(page), 0.2, 0.4), await point(book(page), 0.8, 0.4));
    await expectWork(page, 0);
  });

  test("the characters keep their own colours: the ghost stays near white, not the paper's tan", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openBook(page);
    // No filter or blend on any of them, which would darken each into the paper.
    const looks = await folio(page).locator('img[class*="mascot"]').evaluateAll((all) => all.map((img) => [getComputedStyle(img).filter, getComputedStyle(img).mixBlendMode]));
    expect(looks.length).toBeGreaterThan(0);
    for (const look of looks) expect(look).toEqual(["none", "normal"]);

    // Dead Good Club's ghost as it is on screen: drawn a pale, near-neutral
    // grey-white, about a quarter of its box (multiplied into the paper, as it
    // was, a sixteenth; the rest is the warm page around it).
    for (let i = 1; i < WORKS.length; i++) {
      await folio(page).press("ArrowRight");
      await expectWork(page, i);
    }
    const ghost = folio(page).locator('img[class*="mascot"][src*="ghost"]').filter({ visible: true });
    await expect.poll(() => ghost.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const { data, info } = await sharp(await ghost.screenshot()).raw().toBuffer({ resolveWithObject: true });
    let pale = 0;
    for (let at = 0; at < data.length; at += info.channels) {
      const [lo, hi] = [Math.min(data[at], data[at + 1], data[at + 2]), Math.max(data[at], data[at + 1], data[at + 2])];
      if (hi - lo <= 30 && (data[at] + data[at + 1] + data[at + 2]) / 3 >= 170) pale++;
    }
    expect(pale / (info.width * info.height)).toBeGreaterThan(0.15);

    // The Work page's drawings (an entry with no screenshots) are not blended either.
    await page.goto("/work");
    const drawing = await page.evaluate(() => {
      const figure = Object.assign(document.createElement("figure"), { className: "pg-folio-drawing" });
      const img = figure.appendChild(document.createElement("img"));
      document.body.append(figure);
      return [getComputedStyle(img).filter, getComputedStyle(img).mixBlendMode];
    });
    expect(drawing).toEqual(["none", "normal"]);
  });

  test("every work fits the page, and the page never scrolls sideways", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [430, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await openBook(page);
      for (let i = 0; i < WORKS.length; i++) {
        if (i) await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
        await expectWork(page, i);
        const spill = await folio(page).evaluate((el) => {
          const pad = [...el.querySelectorAll<HTMLElement>("h3")].find((h) => h.offsetParent && !h.closest('[aria-hidden="true"]'))!.parentElement!.parentElement!;
          const box = pad.getBoundingClientRect();
          return Math.max(
            pad.scrollHeight - pad.clientHeight,
            ...[...pad.children].map((child) => child.getBoundingClientRect().bottom - box.bottom)
          );
        });
        expect(spill, `${WORKS[i]} at ${width}px`).toBeLessThanOrEqual(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    }
  });

  test("the numerals have a row to themselves under the book, never running under the arrows, however many works Notion holds", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [430, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await openBook(page);
      // The stand-in has five works; Notion can hold more (a ticked Work row
      // is live). Numerals are added for the sixth to the ninth, as a longer
      // book would draw them, to measure where they fall.
      for (const works of [5, 6, 9]) {
        const laid = await folio(page).evaluate((el, works) => {
          const numerals = el.querySelector("ol")!;
          const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
          while (numerals.children.length < works) {
            const more = numerals.lastElementChild!.cloneNode(true) as HTMLElement;
            more.querySelector("button")!.removeAttribute("aria-current");
            more.querySelector("button")!.firstChild!.textContent = roman[numerals.children.length];
            numerals.append(more);
          }
          const box = (node: Element) => {
            const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
            return { left, right, top, bottom, width, height };
          };
          const shown = (node: Element) => (node as HTMLElement).offsetParent !== null;
          return {
            numerals: [...numerals.querySelectorAll("button")].map(box),
            arrows: [...el.querySelectorAll('button[aria-label$="page"]')].filter(shown).map(box),
            hint: box([...el.querySelectorAll("p")].find((p) => shown(p) && /swipe/i.test(p.textContent ?? ""))!),
          };
        }, works);
        const at = `${works} works at ${width}px`;
        const apart = (a: typeof laid.hint, b: typeof laid.hint) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
        expect(laid.numerals, at).toHaveLength(works);
        expect(laid.arrows, at).toHaveLength(2);
        for (const numeral of laid.numerals) {
          // each still a whole 44 px target, on the screen
          expect(numeral.width, at).toBeGreaterThanOrEqual(44);
          expect(numeral.height, at).toBeGreaterThanOrEqual(44);
          expect(numeral.left, at).toBeGreaterThanOrEqual(0);
          expect(numeral.right, at).toBeLessThanOrEqual(width);
          for (const arrow of laid.arrows) expect(apart(numeral, arrow), at).toBe(true);
        }
        for (const [i, numeral] of laid.numerals.entries()) for (const other of laid.numerals.slice(i + 1)) expect(apart(numeral, other), at).toBe(true);
        // the arrows, below the numerals, either side of the hint
        const [prev, next] = laid.arrows;
        const lowest = Math.max(...laid.numerals.map((n) => n.bottom));
        expect(prev.top, at).toBeGreaterThanOrEqual(lowest - 0.5);
        expect(prev.right, at).toBeLessThanOrEqual(laid.hint.left + 0.5);
        expect(next.left, at).toBeGreaterThanOrEqual(laid.hint.right - 0.5);
        expect(Math.round(prev.top), at).toBe(Math.round(next.top));
        expect(prev.left, at).toBeGreaterThanOrEqual(0);
        expect(next.right, at).toBeLessThanOrEqual(width);
        // and a book of five or six works keeps its numerals on one line
        if (works <= 6) expect(new Set(laid.numerals.map((n) => Math.round(n.top))).size, at).toBe(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    }
  });

  test("a case study takes the whole screen, and Back returns to the same work", async ({ page }) => {
    await openBook(page);
    await folio(page).getByRole("button", { name: "Next page", exact: true }).click();
    await expectWork(page, 1);

    await expect(study(page)).toHaveAccessibleDescription("REPO THEM");
    await study(page).click();
    await expect(page).toHaveURL(/\/work\/repothem$/);
    const side = () => panel(page).locator("[data-case-study-panel]").boundingBox();
    await expect.poll(async () => [Math.round((await side())!.x), Math.round((await side())!.y), Math.round((await side())!.width)]).toEqual([0, 0, 390]);
    await expect(panel(page).getByRole("heading", { level: 2, name: "REPO THEM" })).toBeVisible();
    // The bar with the way back stays put while the study scrolls under it.
    await panel(page).locator("[data-case-study-panel]").evaluate((el) => el.scrollTo(0, 600));
    await expect(panel(page).getByRole("button", { name: "Back to all work" })).toBeInViewport();

    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
    await expectWork(page, 1);
  });
});
