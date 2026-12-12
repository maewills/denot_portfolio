import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { DEFAULT_COPY } from "../src/lib/copy/site-copy";
import { CIRCUITS, LIGHT_CYCLE, levelAt, lightAnimation } from "../src/lib/season/scene/lights";
import { INVITE_AFTER_MS, INVITE_MS, INVITE_TIMES, TURN_HOLD_MS } from "../src/lib/season/picker";
import { frames, hydrated, jumpBy, runClock, runPast } from "./support/settle";
import { returning, starsGone } from "./support/visitor";
import { html, navControls, pick, bulb, bookmark, glyphShown, startsAgain, scrollDown, turnButton } from "./support/seasons";

/**
 * The picker in the nav: it changes season at any time. Doing so turns the
 * seasons on, and the season picked is a preview for the rest of the visit.
 * Seasons: docs/seasons.md; shared helpers: e2e/support/seasons.ts.
 */

test.describe("the picker", () => {
  test("on the home page, falls to night and starts the page again from the top, in the new season", async ({ page }) => {
    await returning(page);
    const blossoms: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/spring/")) blossoms.push(request.url());
    });
    await page.goto("/");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    await expect(navControls(page).getByRole("radio", { name: "Autumn" })).toBeChecked();
    // Autumn downloads none of another season's artwork.
    expect(blossoms).toEqual([]);
    // Smooth scrolling may still be moving when the season is picked: the page starts at the top all the same.
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400);

    await startsAgain(page, async () => {
      await pick(page, "Spring");
      // Dusk first: the page goes only once it is dark.
      await expect(page.locator(".season-night")).toBeVisible();
    });
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(navControls(page).getByRole("radio", { name: "Spring" })).toBeChecked({ timeout: 15_000 });
    // The seasons are on, and spring is this tab's (a preview, unless it is spring outside).
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season"))).toBe("follow");
    // The opening plays again: the hero starts in spring's night (black, never green) and breaks into day.
    const overlay = page.locator(".hero-overlay");
    await expect(overlay).toHaveCSS("background-image", /rgba\(11, 12, 16, 0\.85\)/);
    await expect.poll(() => overlay.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 10_000 }).toBeLessThan(0.05);
    await expect(page.locator(".season-night")).toBeHidden();
    await expect(page.locator('canvas[data-season-particles="spring"]')).toBeAttached();
    // What falls in spring is the illustrated blossom and petals.
    await expect.poll(() => blossoms.some((url) => url.includes("blossom-")) && blossoms.some((url) => url.includes("petal-"))).toBe(true);
    // Autumn's leaf piles give way to the illustrated blossom piles.
    await expect(page.locator(".season-autumn-ground")).toHaveCSS("display", "none");
    await expect(page.locator('[data-ground="spring"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="spring"] img[src*="/seasons/spring/pile-"]').first()).toBeAttached();
    await expect(page.locator('[data-ground="winter"]')).toHaveCSS("display", "none");

    // The preview goes on to the next page of the visit.
    await page.goto("/field-notes");
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator("main.page-frame")).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim())).toBe("#f6efe0");
  });

  test("elsewhere, changes season through night in place, where the visitor is", async ({ page }) => {
    await returning(page, {}, { season: "spring" });
    await page.goto("/about");
    await expect(navControls(page)).toBeVisible({ timeout: 15_000 });
    const scrolled = await scrollDown(page, 900);
    await page.evaluate(() => Object.assign(window, { __sameVisit: true }));

    await pick(page, "Autumn");
    await expect(page.locator(".season-night")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await expect(page.locator(".season-night")).toBeHidden({ timeout: 10_000 });
    // No reload, and the page has not moved.
    expect(await page.evaluate(() => "__sameVisit" in window)).toBe(true);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrolled)).toBeLessThan(2);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season"))).toBe("follow");
  });

  test("winter brings the illustrated snow: piles at the foot, snowballs and snowflakes falling", async ({ page }) => {
    await returning(page, {}, { season: "winter" });
    const snow: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/winter/")) snow.push(request.url());
    });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await expect(page.locator('canvas[data-season-particles="winter"]')).toBeAttached();
    await expect.poll(() => snow.some((url) => url.includes("snowball-")) && snow.some((url) => url.includes("snowflake-"))).toBe(true);
    await expect(page.locator('[data-ground="winter"]')).toHaveCSS("display", "block");
    await expect(page.locator('[data-ground="winter"] img[src*="/seasons/winter/pile-"]').first()).toBeAttached();
    await expect(page.locator(".season-autumn-ground")).toHaveCSS("display", "none");
  });

  test("summer brings the illustrated grass, dandelions standing in it and seeds rising", async ({ page }) => {
    await returning(page, {}, { season: "summer" });
    const art: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/seasons/summer/")) art.push(request.url());
    });
    await page.goto("/");
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(page.locator('canvas[data-season-particles="summer"]')).toBeAttached();
    await expect.poll(() => art.some((url) => url.includes("seed-"))).toBe(true);
    await expect(page.locator('[data-ground="summer"]')).toHaveCSS("display", "block");
    // no piles: the tufts are the ground, single clocks standing sparsely in it
    await expect(page.locator('[data-ground="summer"] .season-ground-piles img')).toHaveCount(0);
    await expect(page.locator('[data-ground="summer"] img.season-ground-standing')).toHaveCount(11);
    // whole clocks only, alone or with two seeds drifting off: none half blown, which looked cut off
    const clocks = await page.locator('[data-ground="summer"] img.season-ground-standing').evaluateAll((all) => all.map((img) => img.getAttribute("src")));
    expect(new Set(clocks)).toEqual(new Set(["/seasons/summer/stem-1.webp", "/seasons/summer/stem-seeds.webp"]));
    // thick grass behind the clocks, tufts along the front over the footer;
    // nothing is faded out with a mask
    await expect(page.locator('[data-ground="summer"] img.season-ground-behind')).toHaveCount(6);
    await expect(page.locator('[data-ground="summer"] img.season-ground-front')).toHaveCount(26);
    // the owner's olive tufts among them, both pictures
    const olive = await page.locator('[data-ground="summer"] img.season-ground-front[src*="/front-tuft-"]').evaluateAll((all) => all.map((img) => img.getAttribute("src")));
    expect(olive).toHaveLength(10);
    expect(new Set(olive)).toEqual(new Set(["/seasons/summer/front-tuft-1.webp", "/seasons/summer/front-tuft-2.webp"]));
    const layers = await page.locator('[data-ground="summer"]').evaluate((ground) => {
      const z = (selector: string) => Number(getComputedStyle(ground.querySelector(selector)!).zIndex);
      return { stems: z("img.season-ground-standing"), behind: z("img.season-ground-behind"), piles: z(".season-ground-piles"), front: z("img.season-ground-front") };
    });
    expect(layers.behind).toBeLessThan(layers.piles);
    expect(layers.behind).toBeGreaterThanOrEqual(layers.stems);
    expect(layers.front).toBeGreaterThan(layers.piles);
    await expect(page.locator('[data-ground="summer"] .season-ground-piles')).toHaveCSS("mask-image", "none");
  });

  test("summer's dandelions stand sparsely across the whole width, never over the closing words", async ({ page }) => {
    await returning(page, {}, { season: "summer" });
    // short windows and tall: the words are centred in a section as tall as the window
    const windows = [[390, 664], [390, 844], [600, 900], [767, 600], [767, 1024], [1024, 600], [1024, 768], [1280, 800], [1440, 700], [1440, 900], [1920, 1080]];
    for (const [width, height] of windows) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      // below 768 px the footer swaps to the phone's arrangement once script
      // has run, which moves the ground: brought into view after that, or a
      // slow runner measured clocks that had since gone off the screen
      await hydrated(page);
      const ground = page.locator('[data-ground="summer"]');
      await ground.scrollIntoViewIfNeeded();
      await expect(ground.locator("img.season-ground-standing").first()).toBeVisible();
      // every piece loaded (they are lazy): one not yet in is no height at all
      await expect
        .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
        .toBe(true);
      const seen = await page.evaluate(() => {
        const box = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        const closing = [...document.querySelectorAll("p")].find((p) => p.textContent!.includes("kind of work gets built"))!;
        // every line of the words in that column, the closing line and those above it
        const lines = [...closing.parentElement!.querySelectorAll("p")].flatMap((p) => {
          const range = document.createRange();
          range.selectNodeContents(p);
          return [...range.getClientRects()].map((line) => ({ ...box(line), text: p.textContent!.slice(0, 30) }));
        });
        const ground = document.querySelector('[data-ground="summer"]')!;
        return {
          lines,
          clocks: [...ground.querySelectorAll("img.season-ground-standing")].map((img) => box(img.getBoundingClientRect())),
          // where the grass behind the clocks comes to, at its lowest
          grassTop: Math.max(...[...ground.querySelectorAll("img.season-ground-behind")].map((img) => img.getBoundingClientRect().top)),
        };
      });
      const where = `${width} x ${height}`;
      expect(seen.clocks, where).toHaveLength(width < 768 ? 5 : 11);
      // from one edge to the other, with no stretch bare of them
      const centres = seen.clocks.map((clock) => (clock.left + clock.right) / 2 / width).sort((a, b) => a - b);
      expect(centres[0], where).toBeLessThan(width < 768 ? 0.12 : 0.08);
      expect(centres[centres.length - 1], where).toBeGreaterThan(width < 768 ? 0.85 : 0.9);
      for (let i = 1; i < centres.length; i++) expect(centres[i] - centres[i - 1], where).toBeLessThan(width < 768 ? 0.27 : 0.15);
      const wordsRight = Math.max(...seen.lines.map((line) => line.right));
      for (const clock of seen.clocks) {
        // under the words, never taller than the grass, in any window
        if (clock.left < wordsRight) expect(clock.top, `${where}: a clock under the words`).toBeGreaterThanOrEqual(seen.grassTop - 1);
        // and in a window of usual height, clear of every line of them
        if (height < 768) continue;
        for (const line of seen.lines) {
          const over = clock.left < line.right && clock.right > line.left && clock.top < line.bottom && clock.bottom > line.top;
          expect(over, `${where}: a clock over "${line.text}"`).toBe(false);
        }
      }
    }
  });

  test("every summer clock shows its head above the grass, on a phone and a desktop", async ({ page }) => {
    // the rising seeds hold still, so two pictures of the page differ only in the grass
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, {}, { season: "summer" });
    for (const width of [390, 600, 767, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      // below 768 px the footer swaps to the phone's arrangement once script
      // has run, which moves the ground: brought into view after that, or a
      // slow runner measured clocks that had since gone off the screen
      await hydrated(page);
      const ground = page.locator('[data-ground="summer"]');
      await ground.scrollIntoViewIfNeeded();
      await expect
        .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
        .toBe(true);
      // and the clocks have come to rest: below 768 px the footer first draws
      // the desktop's arrangement and swaps to the phone's once script has run
      // (Footer.tsx, isMobile), so they are measured once two looks a quarter
      // of a second apart agree, each clock's picture in
      let last = "";
      await expect
        .poll(
          async () => {
            const now = await ground.locator("img.season-ground-standing").evaluateAll((all) =>
              JSON.stringify(
                all.map((img) => {
                  const box = img.getBoundingClientRect();
                  return [(img as HTMLImageElement).naturalWidth > 0, ...[box.left, box.top, box.width, box.height].map(Math.round)];
                }),
              ),
            );
            const still = now === last && !now.includes("false");
            last = now;
            return still;
          },
          { intervals: [250] },
        )
        .toBe(true);
      // the top 30 % of each clock's box holds its head
      const heads = await ground.locator("img.season-ground-standing").evaluateAll((all) =>
        all.map((img) => {
          const box = img.getBoundingClientRect();
          return { x: Math.round(box.left), y: Math.round(box.top), w: Math.round(box.width), h: Math.round(0.3 * box.height) };
        }),
      );
      // the white of each head on screen: bright and near neutral, where grass and page are not
      const white = async () => {
        const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
        return heads.map(({ x, y, w, h }) => {
          let count = 0;
          for (let row = Math.max(0, y); row < Math.min(info.height, y + h); row++) {
            for (let col = Math.max(0, x); col < Math.min(info.width, x + w); col++) {
              const at = (row * info.width + col) * info.channels;
              const [lo, hi] = [Math.min(data[at], data[at + 1], data[at + 2]), Math.max(data[at], data[at + 1], data[at + 2])];
              if (lo >= 200 && hi - lo <= 30) count++;
            }
          }
          return count;
        });
      };
      // a count once two looks a quarter of a second apart agree: a picture
      // taken straight after the grass is hidden can still show it
      const settledWhite = async () => {
        let last = "";
        let counts: number[] = [];
        await expect
          .poll(
            async () => {
              counts = await white();
              const now = JSON.stringify(counts);
              const still = now === last;
              last = now;
              return still;
            },
            { intervals: [250] },
          )
          .toBe(true);
        return counts;
      };
      const shown = await settledWhite();
      await ground.locator("img.season-ground-behind, img.season-ground-front").evaluateAll((all) => all.forEach((img) => ((img as HTMLElement).style.visibility = "hidden")));
      const whole = await settledWhite();
      for (const [i, count] of whole.entries()) {
        expect(count, `${width} px, clock ${i}: its head is on screen`).toBeGreaterThan(40);
        expect(shown[i] / count, `${width} px, clock ${i}: how much of its head shows`).toBeGreaterThan(0.5);
      }
    }
  });

  /** Goes to `path` in summer in a `width` x `height` window, at the foot of the page with every piece of the ground in. */
  async function summerFoot(page: Page, path: string, width: number, height: number) {
    await page.setViewportSize({ width, height });
    await page.goto(path);
    const ground = page.locator('[data-ground="summer"]');
    await ground.scrollIntoViewIfNeeded();
    await expect
      .poll(() => ground.locator("img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
      .toBe(true);
    // the phone's arrangement once script has run (Footer.tsx, isMobile)
    await expect(ground.locator("img.season-ground-standing")).toHaveCount(width < 768 ? 5 : 11);
    return ground;
  }

  type Clip = { x: number; y: number; width: number; height: number };
  /** The mean colour of a strip of the window, as [red, green, blue]. */
  async function meanColour(page: Page, clip: Clip) {
    const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i += info.channels) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    return sum.map((total) => total / (data.length / info.channels));
  }
  /** The mean colours of strips of the window once the page has come to rest:
   *  the opening's stars have gone from over it (they hold still until they
   *  go, so looks alone cannot tell), and, as its colours fade in while it
   *  opens, two looks a quarter of a second apart agree. */
  async function restingColours(page: Page, clips: Clip[]) {
    await starsGone(page);
    const look = () => Promise.all(clips.map((clip) => meanColour(page, clip)));
    let last = await look();
    await expect
      .poll(
        async () => {
          const now = await look();
          const still = now.every((rgb, i) => rgb.every((value, c) => Math.abs(value - last[i][c]) < 0.1));
          last = now;
          return still;
        },
        { intervals: [250] },
      )
      .toBe(true);
    return last;
  }

  test("summer's grass and clocks glow softly, the same on a phone and a desktop, from the footer's edge to above every head", async ({ page }) => {
    // the rising seeds hold still, so two pictures of the page differ only in the glow
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, {}, { season: "summer" });
    const lift: number[] = [];
    for (const [width, height] of [[390, 844], [1440, 900], [1920, 1080]]) {
      const ground = await summerFoot(page, "/", width, height);
      const where = `${width} px`;
      const glow = ground.locator(".season-ground-glow");
      await expect(glow, where).toHaveCount(1);
      await expect(glow, where).toBeVisible();
      const seen = await page.evaluate(() => {
        const ground = document.querySelector('[data-ground="summer"]')!;
        const glow = ground.querySelector<HTMLElement>(".season-ground-glow")!;
        const clocks = [...ground.querySelectorAll("img.season-ground-standing")];
        return {
          glow: glow.getBoundingClientRect().toJSON() as DOMRect,
          footerTop: ground.closest("footer")!.getBoundingClientRect().top,
          heads: clocks.map((img) => img.getBoundingClientRect().toJSON() as DOMRect),
          glowZ: Number(getComputedStyle(glow).zIndex),
          clockZ: Number(getComputedStyle(clocks[0]).zIndex),
          events: getComputedStyle(glow).pointerEvents,
          layers: getComputedStyle(glow).backgroundImage,
          capped: glow.getBoundingClientRect().height < parseFloat(getComputedStyle(glow).height) - 1,
          halos: clocks.map((img) => getComputedStyle(img).filter),
          grassTop: Math.min(...[...ground.querySelectorAll("img.season-ground-behind")].map((img) => img.getBoundingClientRect().top)),
        };
      });
      // its foot on the footer's top edge: nothing glows on the footer
      expect(Math.abs(seen.glow.bottom - seen.footerTop), where).toBeLessThanOrEqual(1);
      // from edge to edge, up past every clock's head
      expect(seen.glow.left, where).toBeLessThanOrEqual(0);
      expect(seen.glow.right, where).toBeGreaterThanOrEqual(width);
      for (const head of seen.heads) expect(head.top - seen.glow.top, where).toBeGreaterThanOrEqual(30);
      // the grass's tips two fifths of the way up it, on a phone as on a
      // desktop, in a window tall enough that the nav does not cut it short
      expect(seen.capped, where).toBe(false);
      const tips = (seen.glow.bottom - seen.grassTop) / seen.glow.height;
      expect(tips, where).toBeGreaterThan(0.36);
      expect(tips, where).toBeLessThan(0.44);
      // behind the clocks and the grass, and never in the way of a click
      expect(seen.glowZ, where).toBeLessThan(seen.clockZ);
      expect(seen.events, where).toBe("none");
      expect(seen.layers, where).toContain("radial-gradient");
      // each clock wears a halo of it, two fifths or so of its head across
      for (const [i, halo] of seen.halos.entries()) {
        const blur = Number(/drop-shadow\(.*?\) 0px 0px ([\d.]+)px\)/.exec(halo)?.[1]);
        const head = 0.25 * seen.heads[i].height;
        expect(blur / head, `${where}, clock ${i}: ${halo}`).toBeGreaterThan(0.25);
        expect(blur / head, `${where}, clock ${i}: ${halo}`).toBeLessThan(0.6);
      }

      // and it is there to see: just above the grass the page is lighter and
      // warmer with it than without it
      const band = { x: 0, y: Math.round(seen.glow.top + (seen.grassTop - seen.glow.top) * 0.8), width, height: 12 };
      const [lit] = await restingColours(page, [band]);
      await glow.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
      const unlit = await meanColour(page, band);
      const light = (rgb: number[]) => rgb[0] + rgb[1] + rgb[2];
      lift.push(light(lit) - light(unlit));
      expect(light(lit) - light(unlit), `${where}: lighter`).toBeGreaterThan(30);
      // warm, golden rather than a cold white: it adds more green than blue
      expect(lit[1] - unlit[1], `${where}: warmer`).toBeGreaterThan(lit[2] - unlit[2]);
    }
    // as plain on a desktop as on a phone
    expect(Math.min(...lift) / Math.max(...lift)).toBeGreaterThan(0.4);
    // a light of summer's evenings only
    await expect(page.locator('[data-ground="spring"] .season-ground-glow, [data-ground="winter"] .season-ground-glow')).toHaveCount(0);
  });

  test("summer's glow keeps clear of words: they read exactly as without it, on the home page and the others", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, {}, { season: "summer" });
    // windows of a laptop's height, where the closing words come down into
    // the glow, and wide ones, where it rises to a page's last lines
    const visits: [string, number, number][] = [
      ["/", 390, 844], ["/", 1024, 768], ["/", 1280, 720], ["/", 1366, 768], ["/", 1440, 900],
      ["/about", 1920, 1080], ["/sponsor", 1920, 1080], ["/work", 1920, 1080],
    ];
    let inside = 0;
    for (const [path, width, height] of visits) {
      const ground = await summerFoot(page, path, width, height);
      const where = `${path} at ${width} x ${height}`;
      // every line of words reaching into the glow's box
      const lines = await page.evaluate(() => {
        const glow = document.querySelector('[data-ground="summer"] .season-ground-glow')!.getBoundingClientRect();
        const found: { x: number; y: number; width: number; height: number; text: string }[] = [];
        for (const root of document.querySelectorAll("[data-ground-clear]")) {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent!.trim() || node.parentElement!.closest('[aria-hidden="true"]')) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const line of range.getClientRects()) {
              const top = Math.max(line.top, glow.top, 0);
              const bottom = Math.min(line.bottom, glow.bottom, window.innerHeight);
              if (line.width < 1 || bottom - top < 4 || line.right <= 0 || line.left >= window.innerWidth) continue;
              // the part of it in the glow, and not under the grass, whose tips come to the glow's two fifths
              if (top > glow.bottom - 0.4 * glow.height) continue;
              found.push({ x: Math.max(0, Math.floor(line.left)), y: Math.floor(top), width: Math.ceil(Math.min(line.right, window.innerWidth) - Math.max(0, line.left)), height: Math.ceil(bottom - top), text: node.textContent!.trim().slice(0, 30) });
            }
          }
        }
        return found;
      });
      inside += lines.length;
      const lit = await restingColours(page, lines);
      await ground.locator(".season-ground-glow").evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
      const unlit = await Promise.all(lines.map((line) => meanColour(page, line)));
      for (const [i, line] of lines.entries()) {
        const change = Math.max(...lit[i].map((value, c) => Math.abs(value - unlit[i][c])));
        expect(change, `${where}: "${line.text}"`).toBeLessThan(1.5);
      }
    }
    // the windows do bring words into the glow's box: the test is not idle
    expect(inside).toBeGreaterThan(5);
  });

  test("summer's glow never rises behind the nav, scrolled to the foot of a short window", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await returning(page, {}, { season: "summer" });
    for (const [path, width, height] of [["/", 1440, 700], ["/", 1024, 600], ["/about", 1366, 768], ["/", 390, 664]] as const) {
      await summerFoot(page, path, width, height);
      // as far down as the page goes
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              window.scrollTo(0, document.documentElement.scrollHeight);
              return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            }),
          { intervals: [250] },
        )
        .toBe(true);
      const seen = await page.evaluate(() => ({
        glow: document.querySelector('[data-ground="summer"] .season-ground-glow')!.getBoundingClientRect().top,
        bar: document.querySelector("[data-ground-ceiling]")!.getBoundingClientRect().bottom,
      }));
      expect(seen.glow, `${path} at ${width} x ${height}`).toBeGreaterThanOrEqual(seen.bar);
    }
  });

  test("Festive is off by default, shows the season's pieces, and survives a reload and a change of season", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toHaveAttribute("aria-checked", "false", { timeout: 15_000 });
    await expect(page.locator(".season-scene")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    // In every landscape on the page: the hero and the "How we work" band.
    // One pair of eyes, in the hero's trees; none in the band.
    await expect(page.locator('#hero .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(1);
    await expect(page.locator('#about .season-scene[data-scene="autumn"]')).toBeAttached();
    await expect(page.locator('#about .season-scene[data-scene="autumn"] .season-eyes')).toHaveCount(0);
    // Autumn also gets pumpkins on the ground of both pictures and a bat at the right edge.
    await expect(page.locator('#hero .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(3);
    await expect(page.locator('#about .season-pumpkin image[href="/seasons/autumn/pumpkin.webp"]')).toHaveCount(2);
    // each a jack-o'-lantern: its face lit from inside, the light it throws, flickering as a candle
    await expect(page.locator('#hero .season-pumpkin image.season-lantern[href="/seasons/autumn/pumpkin-glow.webp"]')).toHaveCount(3);
    await expect(page.locator("#hero .season-pumpkin .season-lantern-light")).toHaveCount(3);
    await expect(page.locator("#hero .season-lantern").first()).toHaveCSS("animation-name", "season-candle");
    await expect(page.locator("#hero .season-lantern-light").first()).toHaveCSS("animation-name", "season-candle");
    const bat = page.locator('.season-bat img[src="/seasons/autumn/bat.webp"]');
    await expect(bat).toBeVisible();
    const width = page.viewportSize()!.width;
    // it slides in from the right, then stays: most of it on screen, the cut end of the branch off it
    await expect.poll(async () => (await page.locator(".season-bat").boundingBox())!.x, { timeout: 15_000 }).toBeLessThan(width - 60);
    const box = (await page.locator(".season-bat").boundingBox())!;
    expect(box.x).toBeGreaterThan(width * 0.75);
    expect(box.x + box.width).toBeGreaterThan(width);
    expect(await page.locator(".season-bat").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator("#hero .season-eyes").first()).toBeAttached({ timeout: 15_000 });

    await startsAgain(page, () => pick(page, "Summer"));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(page.locator('#hero .season-scene[data-scene="summer"] .season-firefly')).toHaveCount(46, { timeout: 15_000 });
    await expect(page.locator(".season-eyes")).toHaveCount(0);
    await expect(page.locator(".season-pumpkin")).toHaveCount(0);
    await expect(page.locator(".season-bat")).toHaveCount(0);

    await festive.click();
    await expect(page.locator(".season-scene")).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-decorations"))).toBeNull();
  });

  test("Festive is an easter egg: a lightbulb, small, in the bottom right-hand corner of the home page and not in the nav", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toBeVisible({ timeout: 15_000 });
    // A switch named Festive, with no words of its own; its tooltip says what the season brings out.
    await expect(page.getByRole("switch", { name: "Festive", exact: true })).toHaveCount(1);
    await expect(page.locator("nav").getByRole("switch")).toHaveCount(0);
    await expect(festive).toHaveAttribute("title", DEFAULT_COPY["nav.season.festive.autumn"]);
    await expect(festive).toHaveText("");
    // the owner's drawing, loaded
    const picture = festive.locator("img");
    await expect(picture).toHaveAttribute("alt", "");
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await picture.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain("festive%2Flightbulb.png");

    // Where a chat helper sits: in the corner, small, and there wherever the page is scrolled
    const { width, height } = page.viewportSize()!;
    const at = (await festive.boundingBox())!;
    expect(at.width).toBeLessThanOrEqual(56);
    expect(at.width).toBeGreaterThanOrEqual(44);
    expect(width - (at.x + at.width)).toBeGreaterThanOrEqual(12);
    expect(width - (at.x + at.width)).toBeLessThanOrEqual(28);
    expect(height - (at.y + at.height)).toBeGreaterThanOrEqual(12);
    expect(height - (at.y + at.height)).toBeLessThanOrEqual(28);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
    expect(await festive.boundingBox()).toEqual(at);

    // On: the bulb flickers alight in a warm glow with the season's colour round it, and throws sparkles.
    const halo = festive.locator(".festive-ring");
    await expect(halo).toHaveCSS("box-shadow", "none");
    await festive.click();
    await expect(festive).toHaveAttribute("aria-checked", "true");
    await expect(html(page)).toHaveAttribute("data-deco", "on");
    await expect(festive.locator(".festive-sparks i")).toHaveCount(8);
    // The outer glow is the season's colour, mixed exactly as the stylesheet mixes it.
    const accent = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "color-mix(in srgb, var(--season-accent) 38%, transparent)";
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect.poll(() => halo.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(accent);
    await expect(festive.locator("img")).toHaveCSS("animation-name", "festive-flicker");
    // The keyboard turns it off again.
    await festive.focus();
    await page.keyboard.press("Space");
    await expect(festive).toHaveAttribute("aria-checked", "false");
    await expect(html(page)).toHaveAttribute("data-deco", "off");

    await expect(page.locator(".season-night")).toBeHidden();

    // The home page only, where the Festive pieces are: no bulb on any other page.
    for (const path of ["/about", "/work", "/field-notes"]) {
      await page.goto(path);
      await expect(page.locator("nav").first(), path).toBeVisible({ timeout: 15_000 });
      await expect(bulb(page), path).toHaveCount(0);
    }
  });

  test("the bulb pulses twice once the visitor has scrolled past the storybook, and not before", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toBeVisible({ timeout: 15_000 });
    const storybook = page.locator("#work");
    await expect(storybook).toHaveAttribute("data-festive-nudge", "");
    // reading the storybook: still
    await storybook.scrollIntoViewIfNeeded();
    await jumpBy(page, 1); // a scroll the page hears, then the frame its watcher looks in
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");
    // past it: two pulses, then rest
    await page.evaluate(() => {
      const book = document.querySelector("#work")!;
      window.scrollBy({ top: book.getBoundingClientRect().bottom + 40, behavior: "instant" });
    });
    await expect(festive).toHaveAttribute("data-nudging", "");
    // the nudge, twice, after the bulb's entrance clock, which it keeps running
    // (seasons.css; docs/entrances.md)
    await expect(festive).toHaveCSS("animation-name", "enter-anyway, festive-nudge");
    await expect(festive).toHaveCSS("animation-iteration-count", "1, 2");
    await expect(festive).not.toHaveAttribute("data-nudging", { timeout: 5_000 });
    // once a page: back up and past it again, it stays still
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");

    // With Festive already on, there is nothing to point out.
    await festive.click();
    await page.reload();
    await expect(festive).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
    await hydrated(page);
    await jumpBy(page, 1e6);
    await frames(page, 3);
    await expect(festive).not.toHaveAttribute("data-nudging");
  });

  test("in spring, Festive puts one tree in heavy blossom, soft and a little see-through, lit as for yozakura with paper lanterns, and dew that glitters", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await returning(page, { "denot-decorations": "on" }, { season: "spring" });
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
    await expect(festive).toHaveAttribute("title", DEFAULT_COPY["nav.season.festive.spring"]);

    // The owner's blossom, thick on the one crown right of the words, and nowhere else.
    const tree = page.locator("#hero .season-blossom-tree image");
    await expect.poll(() => tree.count(), { timeout: 15_000 }).toBeGreaterThan(60);
    const crown = await page.evaluate(() => {
      const hero = document.querySelector("#hero")!.getBoundingClientRect();
      const boxes = [...document.querySelectorAll("#hero .season-blossom-tree image")].map((el) => el.getBoundingClientRect());
      const left = Math.min(...boxes.map((b) => b.left));
      const right = Math.max(...boxes.map((b) => b.right));
      const top = Math.min(...boxes.map((b) => b.top));
      const bottom = Math.max(...boxes.map((b) => b.bottom));
      const sources = new Set([...document.querySelectorAll("#hero .season-blossom-tree image")].map((el) => el.getAttribute("href")));
      return { left: left / hero.width, right: right / hero.width, top: (top - hero.top) / hero.height, bottom: (bottom - hero.top) / hero.height, sources: [...sources] };
    });
    expect(crown.left).toBeGreaterThan(0.5);
    expect(crown.right).toBeLessThan(0.75);
    expect(crown.right - crown.left).toBeLessThan(0.22);
    expect(crown.top).toBeGreaterThan(0.02);
    expect(crown.bottom).toBeLessThan(0.36);
    // the owner's flowers, and loose petals among them
    expect(crown.sources.every((src) => /^\/seasons\/spring\/(blossom-[123]|petal-[1-7])\.webp$/.test(src!))).toBe(true);
    expect(crown.sources.some((src) => src!.includes("/petal-"))).toBe(true);
    await expect.poll(() => tree.first().evaluate((img: SVGImageElement) => img.getBBox().width)).toBeGreaterThan(0);
    // soft: every flower drawn through a blur, and the whole crown a little see-through
    expect(await page.locator("#hero .season-blossom-tree image").evaluateAll((all) => all.every((img) => /url\(#.+-(far|near)\)/.test(img.parentElement!.getAttribute("filter") ?? "")))).toBe(true);
    expect(Number(await page.locator("#hero .season-blossom-tree").getAttribute("opacity"))).toBeLessThan(1);

    // Dew, mostly in the grass and a little on the leaves; nothing in the sky, no beams.
    // (the two sparkle shapes, kept in <defs> for the drops to use, draw nothing themselves)
    await expect(page.locator("#hero .season-beam, #hero .season-cloud, #hero .season-glint, #hero .season-glisten, #hero .season-scene path:not(defs path)")).toHaveCount(0);
    await expect(page.locator("#hero .season-scene defs path")).toHaveCount(2);
    const inGrass = await page.locator('#hero .season-dewdrop[data-on="grass"]').count();
    const onLeaves = await page.locator('#hero .season-dewdrop[data-on="leaf"]').count();
    expect(onLeaves).toBeGreaterThan(0);
    expect(inGrass).toBeGreaterThan(onLeaves * 2.5);
    // Each drop glitters at its own random moments: two patterns of spark, every drop on its own cycle.
    const glitter = page.locator("#hero .season-glitter");
    expect(await glitter.count()).toBe(inGrass + onLeaves);
    const timings = await glitter.evaluateAll((all) => all.map((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, cycle: style.animationDuration, opacity: style.opacity };
    }));
    expect(new Set(timings.map((t) => t.name))).toEqual(new Set(["season-glitter", "season-glitter-alt"]));
    expect(new Set(timings.map((t) => t.cycle)).size).toBeGreaterThan(timings.length * 0.8);
    // dark between sparks, so most are out at any moment
    expect(timings.filter((t) => Number(t.opacity) < 0.05).length).toBeGreaterThan(timings.length * 0.8);
    // at its spark, a drop is fully lit, and a moment later dark again
    const spark = await glitter.first().evaluate((el) => {
      const [animation] = el.getAnimations();
      animation.pause();
      const timing = animation.effect!.getTiming();
      const cycle = Number(timing.duration);
      const at = el.classList.contains("season-glitter-alt") ? 0.642 : 0.012;
      const seek = (share: number) => {
        // a CSS animation's current time counts from before its (negative) delay
        animation.currentTime = Number(timing.delay) + cycle * (1 + share);
        return Number(getComputedStyle(el).opacity);
      };
      return { peak: seek(at), after: seek(at + 0.05) };
    });
    expect(spark.peak).toBeGreaterThan(0.95);
    expect(spark.after).toBe(0);

    // Small paper lanterns hung at random in the leaves, right of the words
    // and above the library stamp, no line between them, each lit and
    // swaying in its own time.
    const lanterns = page.locator("#hero .season-paper-lantern");
    expect(await lanterns.count()).toBeGreaterThanOrEqual(3);
    expect(await lanterns.count()).toBeLessThanOrEqual(12);
    await expect(page.locator("#hero .season-lantern-line, #hero .season-scene polyline:not(defs polyline)")).toHaveCount(0);
    const hung = await page.evaluate(() => {
      const hero = document.querySelector("#hero")!.getBoundingClientRect();
      const boxes = [...document.querySelectorAll("#hero .season-paper-sway use")].map((el) => el.getBoundingClientRect());
      return {
        left: Math.min(...boxes.map((b) => b.left)) / hero.width,
        bottom: Math.max(...boxes.map((b) => b.bottom)) / hero.height,
        tops: boxes.map((b) => b.top),
        tallest: Math.max(...boxes.map((b) => b.height)),
        slim: boxes.every((b) => b.height > b.width * 1.5),
      };
    });
    // right of the words, which end before the middle of the hero
    expect(hung.left).toBeGreaterThan(0.5);
    expect(hung.bottom).toBeLessThan(0.42);
    // small: a lantern with its strip of paper is under 32 px tall on a laptop, and taller than wide
    expect(hung.tallest).toBeLessThan(32);
    expect(hung.tallest).toBeGreaterThan(16);
    expect(hung.slim).toBe(true);
    // at many heights, not in a row
    expect(Math.max(...hung.tops) - Math.min(...hung.tops)).toBeGreaterThan(40);
    // and a soft light in the trees under the signature
    await expect(page.locator("#hero .season-soft-glow")).toHaveCount(1);
    const sways = await page.locator("#hero .season-paper-sway").evaluateAll((all) => all.map((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, cycle: style.animationDuration };
    }));
    expect(sways.every((sway) => sway.name === "season-paper-sway")).toBe(true);
    expect(new Set(sways.map((sway) => sway.cycle)).size).toBeGreaterThanOrEqual(sways.length - 1);
    // every lantern is drawn (the one drawing they share has a size on the page)
    expect(await page.locator("#hero .season-paper-sway use").evaluateAll((all) => all.every((use) => (use as SVGUseElement).getBBox().width > 0))).toBe(true);
    await expect(page.locator("#hero .season-paper-bloom").first()).toHaveCSS("animation-name", "season-paper-breathe");
    // The trees glow: light in the tree tops behind the blossom, the crown lit, a pool and two lamps at its foot.
    expect(await page.locator("#hero .season-tree-tops circle").count()).toBeGreaterThan(8);
    await expect(page.locator("#hero .season-crown-glow")).toHaveCount(1);
    await expect(page.locator("#hero .season-ground-lamp")).toHaveCount(2);
    const lit = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const [crown, glow, pool] = [box("#hero .season-blossom-tree"), box("#hero .season-crown-glow"), box("#hero .season-ground-pool")];
      return { round: glow.left < crown.left && glow.right > crown.right, under: pool.top > crown.top + crown.height * 0.9 };
    });
    expect(lit).toEqual({ round: true, under: true });
    // nothing pushes the page sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // The "How we work" band: its tree by the river and the six others chosen
    // to flower with it, lanterns in their leaves, and dew on its banks.
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator("#about .season-blossom-tree image").count()).toBeGreaterThan(40);
    await expect(page.locator("#about .season-blossom-tree")).toHaveCount(7);
    expect(await page.locator("#about .season-blossom-tree").evaluateAll((all) => all.every((tree) => tree.querySelectorAll("image").length > 3))).toBe(true);
    await expect(page.locator("#about .season-crown-glow")).toHaveCount(7);
    expect(await page.locator("#about .season-paper-lantern").count()).toBeGreaterThanOrEqual(3);
    // the two trees in flower behind the words glow softly
    await expect(page.locator("#about .season-soft-glow")).toHaveCount(2);
    expect(await page.locator("#about .season-dewdrop").count()).toBeGreaterThan(15);
    await expect(page.locator("#about .season-dewdrop").first()).toBeVisible();

    // Off: all of it goes.
    await festive.click();
    await expect(page.locator(".season-scene")).toHaveCount(0);
  });

  test("on a phone, the band's dew stays hidden under the words", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await returning(page, { "denot-decorations": "on" }, { season: "spring" });
    await page.goto("/");
    await expect(page.locator("#hero .season-blossom-tree image").first()).toBeAttached({ timeout: 15_000 });
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.locator("#about .season-scene")).toBeAttached();
    expect(await page.locator("#about .season-dewdrop").evaluateAll((all) => all.every((el) => getComputedStyle(el).display === "none"))).toBe(true);
    // the hero's dew is still there
    await expect(page.locator("#hero .season-dewdrop").first()).toHaveCSS("display", "inline");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("keeps festive pieces inside the hero at phone, tablet and desktop widths", async ({ page }) => {
    await returning(page, { "denot-decorations": "on" }, { season: "winter" });
    for (const [width, height] of [[390, 780], [820, 1000], [1280, 800], [1920, 1000]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const lights = page.locator("#hero .season-light");
      await expect(lights.first()).toBeAttached({ timeout: 15_000 });
      const inside = await page.evaluate(() => {
        const hero = document.querySelector("#hero")!.getBoundingClientRect();
        // each bulb's glass
        return [...document.querySelectorAll("#hero .season-light > circle:first-child")].every((dot) => {
          const box = dot.getBoundingClientRect();
          // tree tops: the upper half of the hero, never over the lower text
          return box.left >= hero.left - 30 && box.right <= hero.right + 30 && box.top < hero.top + hero.height * 0.55;
        });
      });
      expect(inside, `${width}px`).toBe(true);
      expect(await lights.count(), `${width}px`).toBeGreaterThan(8);
      // nothing pushes the page sideways
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test("winter's Christmas lights blink in a pattern: each circuit's bulbs in step, running the program", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await returning(page, { "denot-decorations": "on" }, { season: "winter" });
    await page.goto("/");
    const lit = page.locator("#hero .season-light-lit");
    await expect(lit.first()).toBeAttached({ timeout: 15_000 });
    // every bulb wired to one of the circuits, and every circuit with bulbs
    const wired = await lit.evaluateAll((els) => els.map((el) => Number(el.getAttribute("data-circuit"))));
    expect(wired.length).toBeGreaterThan(20);
    expect(new Set(wired)).toEqual(new Set([...Array(CIRCUITS).keys()]));
    // each bulb runs its circuit's part of the program, and every bulb keeps one clock
    const clocks = await page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        if (!target?.matches("#hero .season-light-lit")) return [];
        return [[target.getAttribute("data-circuit"), (animation as CSSAnimation).animationName, Number(animation.currentTime), getComputedStyle(target).animationDuration]];
      }),
    );
    expect(clocks).toHaveLength(wired.length);
    for (const [circuit, name, , duration] of clocks) {
      expect(name).toBe(lightAnimation(Number(circuit)));
      expect(duration).toBe(`${LIGHT_CYCLE}s`);
    }
    const times = clocks.map(([, , time]) => Number(time));
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(20);
    // stopped at moments through the program, every bulb is as bright as its circuit should be:
    // the flash both ways, the chase, the fill's first circuit, all lit, and the low glow
    for (const seconds of [0.35, 1.05, 5.775, 8.65, 10.6, 12.9]) {
      const seen = await page.evaluate((ms) => {
        const els = [...document.querySelectorAll("#hero .season-light-lit")];
        for (const animation of document.getAnimations()) {
          if (!els.includes((animation.effect as KeyframeEffect | null)?.target as Element)) continue;
          animation.pause();
          animation.currentTime = ms;
        }
        return els.map((el) => [Number(el.getAttribute("data-circuit")), Number(getComputedStyle(el).opacity)]);
      }, seconds * 1000);
      for (const [circuit, opacity] of seen) expect(opacity, `circuit ${circuit} at ${seconds}s`).toBeCloseTo(levelAt(circuit, seconds), 2);
      // the glass is always there, lit or not
      await expect(page.locator("#hero .season-light > circle:first-child").first()).toHaveCSS("opacity", "1");
    }
  });

  test("on a phone, is one glyph in the middle of the bar, tapped through the seasons, and not in the menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await returning(page);
    await page.goto("/about");
    const controls = navControls(page);
    await expect(controls).toBeVisible();
    const [picker, button] = await Promise.all([controls.locator(".season-picker").boundingBox(), page.getByRole("button", { name: "Open menu" }).boundingBox()]);
    expect(Math.abs(picker!.x + picker!.width / 2 - 195)).toBeLessThanOrEqual(1);
    expect(picker!.x + picker!.width).toBeLessThan(button!.x);
    // One button, round and 44 px, named for the season it shows and the next
    // a tap brings; the desktop's four radios are not there to be found.
    const turn = page.getByRole("button", { name: "Season: Autumn. Tap for Winter" });
    await expect(turn).toBeVisible();
    expect(await turn.boundingBox()).toMatchObject({ width: 44, height: 44 });
    await expect(controls.getByRole("radio")).toHaveCount(0);
    // Tapped on to a season, with no menu to open first.
    await pick(page, "Winter");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    await expect(page.locator("#nav-menu [data-season-controls]")).toHaveCount(0);
    // With the menu open it is still there, in the bar; away from the home
    // page, choosing a season leaves the menu open.
    await pick(page, "Spring");
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(page.locator("#nav-menu")).toBeVisible();
    // Festive is not in the menu, and away from the home page there is no bulb at all.
    await expect(page.locator("#nav-menu").getByRole("switch")).toHaveCount(0);
    await expect(bulb(page)).toHaveCount(0);

    // On the home page the bulb stays in its corner, under the menu while it is open.
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 15_000 });
    await expect(page.locator("#nav-menu").getByRole("switch")).toHaveCount(0);
    // out of reach: the bulb's own landmark (Nav.tsx) is made inert while the menu is open (page-hold.ts)
    const held = bulb(page).locator("xpath=ancestor-or-self::*[@inert]");
    await expect(held).toHaveCount(1);
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(held).toHaveCount(0);
    await bulb(page).click();
    await expect(html(page)).toHaveAttribute("data-deco", "on");

    // There, choosing a season starts the page again, from the top.
    await startsAgain(page, () => pick(page, "Summer"));
    await expect(html(page)).toHaveAttribute("data-season", "summer");
  });

  test("on a phone, each tap turns the glyph on, and its season is chosen as soon as it has turned, nothing drawn to wait out: passing a season by changes nothing", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await page.clock.install();
    await returning(page);
    await page.addInitScript(() => {
      // every season the page is in, as it changes
      // (watching the document: there may be no <html> yet as this runs)
      const seen: string[] = [];
      Object.assign(window, { __seasons: seen });
      new MutationObserver((records) => {
        for (const record of records) if (record.target === document.documentElement) seen.push(document.documentElement.dataset.season ?? "");
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-season"] });
    });
    await page.goto("/about");
    await hydrated(page);
    // The page's clock stands still from here but for runClock, so the wait
    // after a tap is measured to the millisecond however slowly the test runs.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200);
    const controls = navControls(page);
    const seasons = () => page.evaluate(() => (window as unknown as { __seasons: string[] }).__seasons);
    // anything drawn round the glyph, over the button (its glyphs are in .season-turn-glyphs)
    const drawnRound = controls.locator(".season-turn > svg");

    await turnButton(page).click();
    expect(await glyphShown(page)).toBe("winter");
    await expect(turnButton(page)).toHaveAttribute("aria-label", "Season: Winter. Tap for Spring");
    // said aloud, for a screen reader may not read the button's new name
    await expect(controls.locator('[aria-live="polite"]')).toHaveText("Winter");
    // nothing drawn round it to wait out
    await expect(drawnRound).toHaveCount(0);
    // the season waits only as long as the glyph takes to turn in
    const turnMs = await controls
      .locator(".season-turn-glyphs > span[data-on]")
      .evaluate((glyph) => parseFloat(getComputedStyle(glyph).animationDuration) * 1000);
    expect(turnMs).toBeGreaterThan(0);
    expect(TURN_HOLD_MS).toBeGreaterThanOrEqual(turnMs);
    expect(TURN_HOLD_MS).toBeLessThanOrEqual(turnMs + 300);
    await runClock(page, TURN_HOLD_MS - 300);
    await expect(html(page)).toHaveAttribute("data-season", "autumn");

    // Another tap, in time: on to spring, its wait starting again, and
    // spring chosen the moment it is over.
    await turnButton(page).click();
    expect(await glyphShown(page)).toBe("spring");
    await runClock(page, TURN_HOLD_MS - 1);
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await runClock(page, 1);
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    await expect(drawnRound).toHaveCount(0);
    // one change, to spring: winter, passed on the way, was never chosen
    expect(await seasons()).not.toContain("winter");
    expect(await seasons()).toContain("spring");

    // Turned all the way round, back to spring: nothing to choose.
    const before = (await seasons()).length;
    for (let tap = 0; tap < 4; tap++) await turnButton(page).click();
    expect(await glyphShown(page)).toBe("spring");
    await expect(drawnRound).toHaveCount(0);
    await runClock(page, TURN_HOLD_MS * 2);
    await expect(html(page)).toHaveAttribute("data-season", "spring");
    expect((await seasons()).length).toBe(before);
  });

  test("on a desktop, draws its glyphs bare: the season deep, a dot under it, the others quiet; each says its name under the pointer", async ({ page }) => {
    await returning(page);
    await page.goto("/about");
    await hydrated(page);
    const controls = navControls(page);
    const look = await controls.evaluate((root) => {
      const picker = root.querySelector(".season-picker")!;
      const glyphs = [...root.querySelectorAll(".season-glyph")].map((glyph) => getComputedStyle(glyph));
      return {
        paper: getComputedStyle(picker).backgroundColor,
        border: getComputedStyle(picker).borderTopWidth,
        turnShown: root.querySelector(".season-turn")!.getClientRects().length > 0,
        colours: glyphs.map((glyph) => glyph.color),
        opacities: glyphs.map((glyph) => glyph.opacity),
        discs: glyphs.map((glyph) => glyph.backgroundColor),
      };
    });
    // no pill, no disc, no phone glyph
    expect(look.paper).toBe("rgba(0, 0, 0, 0)");
    expect(look.border).toBe("0px");
    expect(look.turnShown).toBe(false);
    expect(new Set(look.discs)).toEqual(new Set(["rgba(0, 0, 0, 0)"]));
    // autumn deep (--season-deep), the rest quiet
    expect(look.colours[0]).toBe("rgb(61, 29, 92)");
    expect(look.opacities).toEqual(["1", "0.62", "0.62", "0.62"]);
    // the dot centred under the glyph drawn, a little below it
    const dotUnder = (n: number) =>
      controls.evaluate((root, n) => {
        const dot = root.querySelector(".season-dot")!.getBoundingClientRect();
        const glyph = root.querySelectorAll(".season-glyph svg")[n].getBoundingClientRect();
        const below = dot.top - glyph.bottom;
        return Math.abs(dot.left + dot.width / 2 - (glyph.left + glyph.width / 2)) <= 1 && below >= 2 && below <= 8;
      }, n);
    expect(await dotUnder(0)).toBe(true);

    // Under the pointer, a glyph lifts, darkens and says its name below it.
    const winter = controls.locator("label").nth(1);
    const tip = winter.locator(".season-tip");
    await expect(tip).toHaveCSS("opacity", "0");
    await winter.hover();
    await expect(tip).toHaveCSS("opacity", "1");
    await expect(tip).toHaveText("Winter");
    await expect(winter.locator(".season-glyph")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -2)");
    const [tipBox, glyphBox] = await Promise.all([tip.boundingBox(), winter.locator(".season-glyph").boundingBox()]);
    expect(Math.abs(tipBox!.x + tipBox!.width / 2 - (glyphBox!.x + glyphBox!.width / 2))).toBeLessThanOrEqual(1);
    expect(tipBox!.y).toBeGreaterThan(glyphBox!.y + glyphBox!.height);

    // Chosen, the dot runs to it.
    await pick(page, "Winter");
    await expect(html(page)).toHaveAttribute("data-season", "winter");
    await page.mouse.move(10, 500);
    await expect.poll(() => dotUnder(1)).toBe(true);
    await expect(tip).toHaveCSS("opacity", "0");

    // The keyboard's focus says the name too, ringed. (The click left the
    // pointer's focus on the radio: out of the group and back by keyboard.)
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.matches('[data-season-controls] input[value="winter"]'))).toBe(true);
    const focused = controls.locator("label").filter({ has: page.locator("input:focus") });
    await expect(focused.locator(".season-tip")).toHaveCSS("opacity", "1");
    await expect(focused.locator(".season-glyph")).toHaveCSS("outline-style", "solid");
  });
});

/**
 * The invite (src/lib/season/picker.ts): a visitor who has never changed
 * season is shown the picker is there to be used, once the page's opening is
 * over, on a few page loads at most. Recorded as it plays: on a desktop, the
 * glyph lit at each step; on a phone, the season the one glyph shows.
 */
test.describe("the picker's invite", () => {
  const OCTOBER = new Date("2026-10-20T10:00:00Z");
  const DECEMBER = new Date("2026-12-10T10:00:00Z");
  type Invite = { __invite: string[]; __playing: string[] };
  const invite = (page: Page) => page.evaluate(() => (window as unknown as Invite).__invite);
  const playing = (page: Page) => page.evaluate(() => (window as unknown as Invite).__playing);
  const invited = (page: Page) => page.evaluate(() => window.localStorage.getItem("denot-season-invited"));
  const PAST = INVITE_AFTER_MS + INVITE_MS + 1000;

  /** A visitor who has answered the cookie banner, nothing else; and what the invite does, recorded. */
  async function visitor(page: Page, { time = OCTOBER, stored = {} as Record<string, string> } = {}) {
    await page.clock.install({ time });
    await page.addInitScript((stored) => {
      try {
        if (!window.sessionStorage.getItem("invite-seeded")) {
          window.sessionStorage.setItem("invite-seeded", "1");
          window.localStorage.setItem("analytics-consent", "false");
          window.localStorage.setItem("cookie-consent", "essential");
          for (const [key, value] of Object.entries(stored)) window.localStorage.setItem(key, value);
        }
      } catch {}
      // its steps, in the picker drawn (both are in the page, one hidden),
      // and when it starts and ends
      const seen: string[] = [];
      const playing: string[] = [];
      Object.assign(window, { __invite: seen, __playing: playing });
      const seasons = ["autumn", "winter", "spring", "summer"];
      const drawn = (el: Element, form: string) => el.closest(form)!.getClientRects().length > 0;
      new MutationObserver((records) => {
        for (const record of records) {
          const el = record.target as Element;
          if (record.attributeName === "data-inviting") playing.push(el.hasAttribute("data-inviting") ? "start" : "end");
          else if (record.attributeName === "data-lit" && el.hasAttribute("data-lit") && drawn(el, ".season-glyphs"))
            seen.push(`lit ${[...el.parentElement!.children].indexOf(el)}`);
          else if (record.attributeName === "data-on" && el.hasAttribute("data-on") && el.parentElement?.matches(".season-turn-glyphs") && drawn(el, ".season-turn"))
            seen.push(seasons[[...el.parentElement.children].indexOf(el)]);
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-inviting", "data-lit", "data-on"] });
    }, stored);
  }

  test("on a desktop, once the opening is over: each glyph lifts in turn, the dot under it, on three page loads and no more", async ({ page }) => {
    await visitor(page);
    await page.goto("/about");
    await runPast(page, INVITE_AFTER_MS - 1000);
    expect(await playing(page)).toEqual([]);
    for (let load = 1; load <= INVITE_TIMES; load++) {
      if (load > 1) await page.reload();
      await runPast(page, PAST);
      await expect.poll(() => invite(page)).toEqual(["lit 0", "lit 1", "lit 2", "lit 3"]);
      expect(await playing(page)).toEqual(["start", "end"]);
      expect(await invited(page)).toBe(String(load));
    }
    // and never changes the season
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    await page.reload();
    await runPast(page, PAST);
    expect(await playing(page)).toEqual([]);
    expect(await invited(page)).toBe(String(INVITE_TIMES));
  });

  test("on a phone, the glyph turns through the seasons a tap would bring and home again, a ring spreading from it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await visitor(page);
    await page.goto("/about");
    await runPast(page, INVITE_AFTER_MS);
    await expect.poll(() => playing(page)).toEqual(["start"]);
    expect(await navControls(page).locator(".season-picker").evaluate((el) => getComputedStyle(el, "::before").animationName)).toBe("season-sonar");
    await runClock(page, INVITE_MS + 500);
    await expect.poll(() => invite(page)).toEqual(["winter", "spring", "summer", "autumn"]);
    expect(await playing(page)).toEqual(["start", "end"]);
    expect(await glyphShown(page)).toBe("autumn");
    await expect(html(page)).toHaveAttribute("data-season", "autumn");
    expect(await invited(page)).toBe("1");
  });

  test("never plays for a visitor who finds the picker first, and never again", async ({ page }) => {
    await visitor(page);
    await page.goto("/about");
    await hydrated(page);
    await navControls(page).locator("label").nth(2).hover();
    await runPast(page, PAST);
    expect(await playing(page)).toEqual([]);
    expect(await invited(page)).toBe(String(INVITE_TIMES));
  });

  test("never plays for a visitor who has changed season", async ({ page }) => {
    await visitor(page, { stored: { "denot-season": "follow" } });
    await page.goto("/about");
    await runPast(page, PAST);
    expect(await playing(page)).toEqual([]);
    expect(await invited(page)).toBeNull();
  });

  test("gives way on the home page to the bookmark, whose leaf invites them there, and plays on the next page", async ({ page }) => {
    await visitor(page, { time: DECEMBER });
    await page.goto("/");
    await expect(bookmark(page)).toBeVisible({ timeout: 20_000 });
    await runClock(page, INVITE_MS + 1000);
    expect(await playing(page)).toEqual([]);
    expect(await invited(page)).toBeNull();
    await page.goto("/about");
    await runPast(page, PAST);
    await expect.poll(() => invite(page)).toEqual(["lit 0", "lit 1", "lit 2", "lit 3"]);
  });
});

test.describe("the picker's invite, with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("never plays", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-10-20T10:00:00Z") });
    await page.addInitScript(() => {
      window.localStorage.setItem("analytics-consent", "false");
      window.localStorage.setItem("cookie-consent", "essential");
    });
    await page.goto("/about");
    await runPast(page, INVITE_AFTER_MS + INVITE_MS + 1000);
    await expect(navControls(page).locator(".season-picker[data-inviting]")).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("denot-season-invited"))).toBeNull();
  });
});

/**
 * The "How we work" band's picture (seasons.css): one layer fixed to the
 * screen and clipped to the band, in every season and at every width. On a
 * phone the band is several screens tall; when the picture covered the whole
 * band it was blown up five to twelve times and looked low resolution.
 */
