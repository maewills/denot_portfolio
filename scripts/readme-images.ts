/**
 * Takes the README's pictures of the site (docs/images) from the running
 * site, at twice the size GitHub shows them (src/lib/readme/pictures.ts).
 *
 *   npm run readme-images                                # from denot.app
 *   npm run readme-images -- --url http://localhost:3002 # from another site
 *   npm run readme-images -- book                        # only those whose path holds a word
 *
 * The visitor has answered the cookie banner "Essential Only", so nothing is
 * counted, and has put the season bookmark away, as `returning()` in
 * e2e/support/visitor.ts does. A picture with a season previews it in its
 * tab, as the picker does; one without is autumn, as a first visit sees it.
 * The opening plays out before the window is taken; for a part of a page,
 * what is fixed over it (the nav, the Festive lightbulb, the falling leaves)
 * is put out of the way, since it would cover whatever it happened to be
 * over. Pictures run in Chromium, the end-to-end tests' browser
 * (`npx playwright install chromium`), through the proxy in HTTPS_PROXY when
 * there is one.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";

import { ANALYTICS_CONSENT_KEY, CHOICE, COOKIE_CONSENT_KEY } from "@/lib/analytics/consent";
import { LIVE_SITE, MAX_BYTES, README_PICTURES, SCALE, WINDOW, type ReadmePicture } from "@/lib/readme/pictures";
import { INVITE_TIMES } from "@/lib/season/picker";
import { FOLLOW, type Season } from "@/lib/season/season";
import { ASKED_KEY, INVITED_KEY, PREVIEW_KEY, SEASON_KEY } from "@/lib/season/storage";

import { fail } from "./run";

const ROOT = path.resolve(__dirname, "..");

/** How long the home page's opening takes to settle once its stars have gone. */
const SETTLE_MS = 2500;
/** How long a part of a page has to come in once it is scrolled to. */
const ARRIVE_MS = 3000;

/** What the browser remembers before the first page loads. */
function remembered(season?: Season): { local: Record<string, string>; session: Record<string, string> } {
  const local: Record<string, string> = {
    [ANALYTICS_CONSENT_KEY]: "false",
    [COOKIE_CONSENT_KEY]: CHOICE.denied,
    [ASKED_KEY]: "1",
    [INVITED_KEY]: String(INVITE_TIMES),
  };
  if (!season) return { local, session: {} };
  return { local: { ...local, [SEASON_KEY]: FOLLOW }, session: { [PREVIEW_KEY]: season } };
}

/**
 * Waits until every picture in `scope` that is in the window has loaded and
 * been decoded; a lazy one further down the page is not asked for, and is
 * not in the picture.
 */
async function picturesLoaded(scope: Page | Locator) {
  await scope.locator("img").evaluateAll((images, wait) => {
    const inWindow = (img: HTMLImageElement) => {
      const box = img.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    };
    const loaded = (img: HTMLImageElement) =>
      new Promise<void>((done) => {
        if (img.complete) return done();
        img.addEventListener("load", () => done(), { once: true });
        img.addEventListener("error", () => done(), { once: true });
        setTimeout(done, wait);
      }).then(() => img.decode().catch(() => {}));
    return Promise.all((images as HTMLImageElement[]).filter(inWindow).map(loaded));
  }, ARRIVE_MS * 3);
}

/** Puts what is fixed over the page out of sight, so a part of it is photographed alone. */
async function clearFixed(page: Page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      const { position } = getComputedStyle(el);
      if (position === "fixed" || position === "sticky") el.style.visibility = "hidden";
    }
  });
}

/** Room left round a part of a page, in CSS pixels. */
const MARGIN = 40;

/**
 * Where a part of the page is drawn, in the page's own coordinates, with
 * MARGIN round it: across, its own box; down, everything drawn inside it,
 * since a frame hung lower than its neighbour hangs past its chapter's box.
 * A decoration that is the part's own child and hidden from assistive
 * technology (the flourish that divides one chapter from the last) is left
 * out: it belongs between parts, not to one.
 */
async function drawnBox(part: Locator) {
  return part.evaluate((root, margin) => {
    const between = [...root.children].filter((child) => child.getAttribute("aria-hidden") === "true");
    const drawn = [...root.querySelectorAll("*")]
      .filter((el) => !between.some((decoration) => decoration.contains(el)))
      .filter((el) => getComputedStyle(el).visibility !== "hidden")
      .map((el) => el.getBoundingClientRect())
      // a visually hidden label is a pixel square, wherever it was put
      .filter((box) => box.width > 1 && box.height > 1);
    const own = root.getBoundingClientRect();
    const top = Math.max(0, Math.min(...drawn.map((box) => box.top)) + scrollY - margin);
    const bottom = Math.max(...drawn.map((box) => box.bottom)) + scrollY + margin;
    const left = Math.max(0, own.left);
    const right = Math.min(document.documentElement.clientWidth, own.right);
    return { x: left, y: top, width: right - left, height: bottom - top };
  }, MARGIN);
}

/** The Art page's chapter with the most frames hung in it (the first, on a tie). */
async function mostFramed(page: Page): Promise<Locator> {
  const chapters = page.locator("main section:has(.pg-mount)");
  const counts = await chapters.evaluateAll((sections) => sections.map((section) => section.querySelectorAll(".pg-mount").length));
  if (!counts.length) fail(`No chapter on ${page.url()} hangs a frame.`);
  return chapters.nth(counts.indexOf(Math.max(...counts)));
}

async function take(browser: Browser, site: string, picture: ReadmePicture): Promise<Buffer> {
  const context = await browser.newContext({ viewport: WINDOW, deviceScaleFactor: SCALE, ignoreHTTPSErrors: true });
  await context.addInitScript(({ local, session }) => {
    for (const [key, value] of Object.entries(local)) localStorage.setItem(key, value);
    for (const [key, value] of Object.entries(session)) sessionStorage.setItem(key, value);
  }, remembered(picture.season));
  const page = await context.newPage();
  const response = await page.goto(new URL(picture.page, site).href, { waitUntil: "networkidle" });
  if (!response?.ok()) fail(`${picture.page} answered ${response?.status() ?? "nothing"} on ${site}.`);
  await page.evaluate(() => document.fonts.ready);
  // the home page's opening stars lie over the whole window until it has played (TwinklingStars.tsx)
  await page.locator("[data-opening-stars]").waitFor({ state: "detached", timeout: 15_000 });
  await page.waitForTimeout(SETTLE_MS);

  let shot: Buffer;
  if (picture.shot === "window") {
    await picturesLoaded(page);
    shot = await page.screenshot({ type: "png" });
  } else {
    const part = picture.shot === "book" ? page.locator("#work") : await mostFramed(page);
    await part.scrollIntoViewIfNeeded();
    await page.waitForTimeout(ARRIVE_MS);
    await picturesLoaded(part);
    await clearFixed(page);
    shot = await page.screenshot({ type: "png", fullPage: true, clip: await drawnBox(part) });
  }
  await context.close();
  return sharp(shot).resize({ width: picture.width, withoutEnlargement: true, kernel: "lanczos3" }).webp({ quality: 82, smartSubsample: true, effort: 6 }).toBuffer();
}

export async function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf("--url");
  const site = at >= 0 ? args[at + 1] : LIVE_SITE;
  if (!site || !/^https?:\/\//.test(site)) fail(`--url needs an address, such as http://localhost:3002.`);
  const words = args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--url");
  const chosen = README_PICTURES.filter((picture) => !words.length || words.some((word) => picture.path.includes(word)));
  if (!chosen.length) fail(`No README picture's path holds ${words.join(" or ")}.`);

  const proxy = process.env.HTTPS_PROXY ?? process.env.https_proxy;
  const browser = await chromium.launch(proxy && !/localhost|127\.0\.0\.1/.test(site) ? { proxy: { server: proxy } } : {});
  const heavy: string[] = [];
  try {
    for (const picture of chosen) {
      const started = Date.now();
      const data = await take(browser, site, picture);
      const out = path.join(ROOT, picture.path);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, data);
      if (data.length > MAX_BYTES) heavy.push(picture.path);
      console.log(`${picture.path.padEnd(34)} ${(data.length / 1024).toFixed(1).padStart(7)} KB  in ${Date.now() - started} ms`);
    }
  } finally {
    await browser.close();
  }
  if (heavy.length) fail(`Over ${MAX_BYTES / 1024} KB, too heavy for the README: ${heavy.join(", ")}.`);
}
