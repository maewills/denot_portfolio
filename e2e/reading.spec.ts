import { expect, test, type Locator, type Page } from "@playwright/test";

import { frames, hydrated, scrollRest } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * How the site's words sit on the page, as read: the home Intro's card set
 * as a pencil edit, framed and balanced beside its list, a line between the About
 * band's paragraphs, a case study read down one column, a sprig beside a
 * quote and clear of its words, a pencilled link underlined line by line when
 * its words wrap on a phone, a case study's visit button that keeps a long
 * address on a phone's screen, a pencilled button whose line runs under its
 * words at every width, the About page's buttons centred under the quote
 * they follow, the CV's two profiles on one line on a phone, and a link in the
 * Work page's contents that lands at the first click, even while the wheel's
 * glide is still running, and that a finger touching on the way down leaves
 * unmarked.
 */

const PHONE = { width: 320, height: 720 };

/** Where an element is laid out on the page, whatever an entrance is doing
 *  to how it is drawn (offsets ignore transforms). */
function laidOut(element: Locator) {
  return element.evaluate((el) => {
    let top = 0;
    let left = 0;
    for (let at: HTMLElement | null = el as HTMLElement; at; at = at.offsetParent as HTMLElement | null) {
      top += at.offsetTop;
      left += at.offsetLeft;
    }
    return { top, left, width: (el as HTMLElement).offsetWidth, height: (el as HTMLElement).offsetHeight };
  });
}

/** Where an element's words sit once it has finished rising into place. */
async function rested(element: Locator) {
  await element.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((run) => run.finished.catch(() => undefined))));
}

test.describe("the home Intro's card", () => {
  for (const size of [{ width: 1440, height: 900 }, PHONE]) {
    test(`is a pencil edit framed by its florals, its words in the middle, ${size.width} wide`, async ({ page }) => {
      await page.setViewportSize(size);
      await returning(page);
      await page.goto("/");
      await hydrated(page);
      const card = page.locator("#intro .content-block.intro-edit");
      await card.scrollIntoViewIfNeeded();
      await rested(card);
      const read = await card.evaluate((el) => {
        const box = el as HTMLElement;
        const words = [...box.children] as HTMLElement[];
        const first = words[0];
        const last = words[words.length - 1];
        const struck = box.querySelector<HTMLElement>(".intro-struck")!;
        const turn = box.querySelector<HTMLElement>(".intro-turn")!;
        const underline = turn.querySelector<HTMLElement>(".pencil-underline")!;
        const setup = box.querySelector<HTMLElement>(".intro-setup")!;
        const beside = box.parentElement!.firstElementChild as HTMLElement;
        const style = (x: Element, pseudo?: string) => getComputedStyle(x, pseudo);
        return {
          above: first.offsetTop,
          below: box.offsetHeight - (last.offsetTop + last.offsetHeight),
          height: box.offsetHeight,
          besideHeight: beside.offsetHeight,
          sideBySide: beside.offsetTop === box.offsetTop && beside !== box,
          overflow: box.scrollWidth - box.clientWidth,
          struckDrawn: style(struck).backgroundImage,
          struckClone: style(struck).boxDecorationBreak || style(struck).getPropertyValue("-webkit-box-decoration-break"),
          underlineClone: style(underline).boxDecorationBreak || style(underline).getPropertyValue("-webkit-box-decoration-break"),
          turnSize: parseFloat(style(turn).fontSize),
          setupSize: parseFloat(style(setup).fontSize),
          turnItalic: style(turn).fontStyle,
          corners: [style(box, "::before"), style(box, "::after")].map((c) => c.content),
        };
      });
      // its florals stay, one in each corner
      expect(read.corners).toEqual(['""', '""']);
      // the quoted words struck through in pencil, line by line; the turn
      // larger, in italic, and underlined line by line
      expect(read.struckDrawn).toContain("url(");
      expect(read.struckClone).toBe("clone");
      expect(read.underlineClone).toBe("clone");
      expect(read.turnItalic).toBe("italic");
      expect(read.turnSize).toBeGreaterThan(read.setupSize * 1.3);
      // its words in the middle of it, and nothing wider than it
      expect(Math.abs(read.above - read.below)).toBeLessThanOrEqual(2);
      expect(read.overflow).toBeLessThanOrEqual(0);
      // on a wide screen it is as tall as the list beside it, so the two
      // columns balance
      if (read.sideBySide) expect(read.height).toBeGreaterThanOrEqual(read.besideHeight - 1);
      else expect(size.width).toBeLessThan(768);
    });
  }
});

test.describe("the About band on the home page", () => {
  test("keeps a line's space between each of its paragraphs, its traits a rem apart", async ({ page }) => {
    await returning(page);
    await page.goto("/");
    const copy = page.locator(".about-copy");
    await copy.scrollIntoViewIfNeeded();
    await rested(copy);
    // the band's own rule (globals.css, .about-copy): a paragraph after a
    // paragraph, a line apart (by layout, so an entrance still moving the
    // paragraphs changes nothing)
    const gaps = await copy.evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>(":scope > .text-body + .text-body")].map((p) => {
        const before = p.previousElementSibling as HTMLElement;
        const line = parseFloat(getComputedStyle(p).lineHeight);
        const trait = (el: Element) => el.classList.contains("font-light");
        const kind = trait(p) ? (trait(before) ? "between traits" : "into the traits") : "paragraph";
        return { gap: p.offsetTop - (before.offsetTop + before.offsetHeight), line, kind };
      }),
    );
    expect(gaps.length).toBeGreaterThan(3);
    expect(gaps.map(({ kind }) => kind)).toContain("between traits");
    for (const { gap, line, kind } of gaps) {
      // the traits (light lines): two rem from what is before them, a rem from each other
      if (kind === "between traits") expect(gap).toBe(16);
      else if (kind === "into the traits") expect(gap).toBe(32);
      else expect(gap).toBeGreaterThanOrEqual(line - 1);
    }
  });
});

test.describe("a case study", () => {
  test("reads The problem, then What I did under it, in one column, with no proof of the book's", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await returning(page);
    await page.goto("/work/repothem");
    const article = page.locator("article").first();
    const problem = article.locator("div", { has: page.getByRole("heading", { name: "The problem", exact: true }) }).last();
    const did = article.locator("div", { has: page.getByRole("heading", { name: "What I did", exact: true }) }).last();
    await did.scrollIntoViewIfNeeded();
    await rested(article);
    const [a, b] = [await laidOut(problem), await laidOut(did)];
    expect(b.top).toBeGreaterThanOrEqual(a.top + a.height - 1);
    expect(Math.abs(b.left - a.left)).toBeLessThan(1);
    expect(Math.abs(b.width - a.width)).toBeLessThan(1);
    // the proof, a figure and its caption, is the book's alone
    await expect(article.locator("figcaption")).toHaveCount(0);
  });
});

/** The sprig beside a quote (globals.css, .sprig-quote), and its words. */
async function sprigAndWords(quote: Locator) {
  // All of it measured from the quote's own top left, by layout: an entrance
  // moving the quote and the label above apart changes nothing here.
  return quote.evaluate((el) => {
    const quote = el as HTMLElement;
    const box = quote.getBoundingClientRect();
    const sprig = getComputedStyle(quote, "::before");
    const left = parseFloat(sprig.left);
    const top = parseFloat(sprig.top);
    const range = document.createRange();
    range.selectNodeContents(quote);
    const lines = [...range.getClientRects()].filter((rect) => rect.width > 1);
    const above = quote.previousElementSibling as HTMLElement | null;
    const sameParent = above && above.offsetParent === quote.offsetParent;
    return {
      sprig: { left, top, right: left + parseFloat(sprig.width), bottom: top + parseFloat(sprig.height) },
      words: { left: Math.min(...lines.map((rect) => rect.left)) - box.left, top: Math.min(...lines.map((rect) => rect.top)) - box.top },
      quote: { top: 0, bottom: quote.offsetHeight },
      above: sameParent ? above.offsetTop + above.offsetHeight - quote.offsetTop : null,
    };
  });
}

test.describe("a quote with a sprig", () => {
  for (const size of [{ width: 1440, height: 900 }, PHONE]) {
    test(`stands its sprig beside the first line, clear of the words and of what is above, ${size.width} wide`, async ({ page }) => {
      await page.setViewportSize(size);
      await returning(page);
      const quotes: [string, string][] = [
        ["/", ".about-copy .pull-quote"],
        ["/about", ".pg-quote"],
        ["/work/repothem", "blockquote.sprig-quote"],
        ["/field-notes/haunting-the-grid", "blockquote.n-quote"],
      ];
      for (const [path, selector] of quotes) {
        await page.goto(path);
        const quote = page.locator(selector).first();
        await quote.scrollIntoViewIfNeeded();
        await rested(quote);
        await frames(page);
        const { sprig, words, quote: box, above } = await sprigAndWords(quote);
        const at = `${path} ${selector}`;
        // beside the words, with room between, never under them
        expect(words.left - sprig.right, at).toBeGreaterThanOrEqual((sprig.right - sprig.left) * 0.5);
        // level with the first line: starts within the quote, near its top
        expect(sprig.top, at).toBeGreaterThanOrEqual(box.top - 0.5);
        expect(sprig.top - words.top, at).toBeLessThan(sprig.bottom - sprig.top);
        // and whole inside it, so it never reaches into the label above
        expect(sprig.bottom, at).toBeLessThanOrEqual(box.bottom + 0.5);
        if (above !== null) expect(sprig.top, at).toBeGreaterThan(above);
      }
    });
  }
});

/** A pencilled link's words: their own lines, and the link around them. */
async function pencilled(link: Locator) {
  return link.evaluate((a) => {
    const words = a.querySelector(".pencil-underline")!;
    const style = getComputedStyle(words);
    const lines = [...words.getClientRects()].filter((rect) => rect.width > 1);
    const anchor = getComputedStyle(a);
    // the pencil arrow after the words, if the link has one
    const arrow = getComputedStyle(a, "::after");
    const arrowWidth = arrow.content === "none" || arrow.content === "normal" ? 0 : parseFloat(arrow.marginLeft) + parseFloat(arrow.width);
    const last = lines[lines.length - 1];
    return {
      lines: lines.length,
      clone: style.boxDecorationBreak === "clone" || style.getPropertyValue("-webkit-box-decoration-break") === "clone",
      drawn: style.backgroundImage.includes("svg"),
      // the stroke sits under the descenders: its room is the padding below the words
      room: parseFloat(style.paddingBottom) >= parseFloat(style.backgroundSize.split(" ")[1] ?? "0") - 0.5,
      ownLine: getComputedStyle(a, "::before").content,
      lineHeight: parseFloat(anchor.lineHeight),
      height: a.getBoundingClientRect().height - parseFloat(anchor.paddingTop) - parseFloat(anchor.paddingBottom),
      // how far the arrow, after the last word, reaches past the link's own box
      overhang: arrowWidth ? last.right + arrowWidth - a.getBoundingClientRect().right : 0,
    };
  });
}

async function expectLineByLine(page: Page, link: Locator, name: string, wraps: boolean) {
  await link.scrollIntoViewIfNeeded();
  await frames(page);
  const seen = await pencilled(link);
  if (wraps) expect(seen.lines, `${name} wraps on a phone`).toBeGreaterThan(1);
  expect(seen.clone, `${name}: each line keeps its stroke`).toBe(true);
  expect(seen.drawn, `${name}: drawn in pencil`).toBe(true);
  expect(seen.room, `${name}: under the descenders`).toBe(true);
  // no stroke on the link's own box, which ran through wrapped words
  expect(["none", "normal"], name).toContain(seen.ownLine);
  // the arrow rides with the last word: no line of its own
  expect(seen.height, `${name}: no line for the arrow alone`).toBeLessThan((seen.lines + 0.5) * seen.lineHeight);
  // and within the link, in the room kept for it on the right
  expect(seen.overhang, `${name}: the arrow inside the link`).toBeLessThanOrEqual(1);
}

test.describe("a pencilled link on a phone", () => {
  test.use({ viewport: PHONE, isMobile: true, hasTouch: true });

  test("is underlined line by line when its words wrap, never struck through", async ({ page }) => {
    await returning(page);
    await page.goto("/sponsor");
    await hydrated(page);
    const actions = page.locator(".pg-sponsor-actions a");
    const count = await actions.count();
    expect(count).toBeGreaterThan(3);
    let wrapped = 0;
    for (let i = 0; i < count; i++) {
      const link = actions.nth(i);
      const name = (await link.innerText()).trim();
      const { lines } = await pencilled(link);
      if (lines > 1) wrapped++;
      await expectLineByLine(page, link, name, false);
    }
    // at this width the long ones do wrap, so the check above saw them
    expect(wrapped).toBeGreaterThan(0);

    // a case study's way on: the next study's name, often long
    await page.goto("/work/sea-buddies");
    const next = page.locator("a", { hasText: /^Next study:/ }).first();
    await expectLineByLine(page, next, "Next study", true);

    // the About page's facets and the home page's links on
    await page.goto("/about");
    await expectLineByLine(page, page.locator(".pg-facet .pg-more-link").first(), "About facet", false);
  });
});

test.describe("the Work page's contents", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("lands on a chapter or plate at the first click, even while the wheel's glide runs", async ({ page }) => {
    await returning(page);
    await page.goto("/work");
    await hydrated(page);
    await page.mouse.move(640, 450);
    await page.mouse.wheel(0, 500);
    // the click comes while the glide is still under way (it runs over a
    // second), on the link itself: the page under the pointer is moving
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    const link = page.locator(".pg-toc-list a").nth(8);
    const id = (await link.getAttribute("href"))!.slice(1);
    const gliding = await page.evaluate(() => document.documentElement.classList.contains("lenis-scrolling"));
    await link.dispatchEvent("click");
    await scrollRest(page);
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    const top = await page.locator(`[id="${id}"]`).evaluate((el) => el.getBoundingClientRect().top);
    // at the top of the window (under the bar), not pulled back up the page
    expect(top).toBeGreaterThanOrEqual(-2);
    expect(top).toBeLessThan(220);
    // and the click did come mid-glide
    expect(gliding).toBe(true);
  });
});

/**
 * The lines a link's words are laid out on, as written (before any capitals),
 * and whether each line after the first begins at a fair place: after a space
 * (which hangs at the end of the line before, so it is not drawn) or at an
 * address's dot or slash.
 */
function laidLines(link: Locator) {
  return link.evaluate((el) => {
    const lines: string[] = [];
    const fair: boolean[] = [];
    const text = el.textContent ?? "";
    let at = 0;
    let top = -Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (let i = 0; i < node.length; i++, at++) {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getClientRects()[0];
        if (!rect || !rect.height) continue;
        if (rect.top > top + rect.height / 2) {
          if (lines.length) fair.push(/\s/.test(text[at - 1]) || /[./]/.test(text[at]));
          lines.push("");
          top = rect.top;
        }
        lines[lines.length - 1] += node.data[i];
      }
    }
    return { lines: lines.map((line) => line.trim()), fair };
  });
}

/** A case study's buttons out to the work's own site, at its head and its foot (not its pictures, which link there too). */
const visitButtons = (page: Page) => page.locator("main").getByRole("link", { name: /^Visit .* \(opens in a new tab\)$/ }).filter({ hasText: "\u2197" });

test.describe("a case study's visit button on a phone", () => {
  for (const width of [320, 390]) {
    test(`keeps every address on the screen, broken before a dot, never at a hyphen, the arrow with the last word, ${width} wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await returning(page);
      await page.goto("/work");
      const studies = await page.locator("article.pg-folio a.btn").evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
      expect(studies.length).toBeGreaterThan(10);
      let visited = 0;
      for (const href of studies) {
        await page.goto(href);
        // the button at the head of the study and the one at its foot
        const buttons = visitButtons(page);
        const count = await buttons.count();
        if (!count) continue;
        visited++;
        for (let i = 0; i < count; i++) {
          const button = buttons.nth(i);
          await button.scrollIntoViewIfNeeded();
          await rested(button);
          const box = (await button.boundingBox())!;
          const where = `${href} (${i ? "foot" : "head"}) at ${width}px`;
          expect(box.x, where).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, where).toBeLessThanOrEqual(width);
          const { lines: laid, fair } = await laidLines(button);
          const shown = `${where}: ${JSON.stringify(laid)}`;
          expect(laid.length, shown).toBeLessThanOrEqual(width < 360 ? 3 : 2);
          // each line breaks at a space or before an address's dot or slash, never at a hyphen
          expect(fair, shown).not.toContain(false);
          for (const line of laid.slice(0, -1)) expect(line, shown).not.toMatch(/-$/);
          // the arrow ends the last line, after a word of its own
          expect(laid.at(-1), where).toMatch(/\S\u00a0\u2197$/);
        }
      }
      // every Selected Work with a site, and the other work with one
      expect(visited).toBeGreaterThanOrEqual(6);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }

  test("sets a long address on two lines, split at its dot, and a name or words that fit on one", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await returning(page);
    const head = () => visitButtons(page).first();
    const lines = async (link: Locator) => (await rested(link), (await laidLines(link)).lines);
    // an address: World Zombie Day: London's, as the stand-in Notion moves it (e2e/support/fake-notion-data.mts)
    await page.goto("/work/world-zombie-day-london");
    const address = await lines(head());
    expect(address).toHaveLength(2);
    expect(address[1]).toMatch(/^\.[^\s]+\u00a0\u2197$/);
    // a work named by its name
    await page.goto("/work/sea-buddies");
    expect(await lines(head())).toEqual(["Visit Sea-Buddies\u00a0\u2197"]);
    await page.setViewportSize({ width: 430, height: 932 });
    await page.goto("/work/repothem");
    expect(await lines(head())).toEqual(["Visit the repo on GitHub\u00a0\u2197"]);
  });
});

test.describe("the Work page's contents under a finger", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("leaves an entry the finger touched unmarked: no pencil line stays under it", async ({ page }) => {
    await returning(page);
    await page.goto("/work");
    await hydrated(page);
    // a phone's finger does not hover, so no hover effect is drawn at all
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const entry = page.locator(".pg-toc-list a").nth(2);
    await entry.scrollIntoViewIfNeeded();
    await entry.tap();
    await scrollRest(page);
    const name = entry.locator(".pg-toc-name");
    expect(await name.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
    const chapter = page.locator(".pg-toc-ch").first();
    await chapter.scrollIntoViewIfNeeded();
    await chapter.tap();
    await scrollRest(page);
    expect(await chapter.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
  });
});

test.describe("the Work page's contents under a mouse", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("underlines in pencil the entry the pointer rests on, and only that one", async ({ page }) => {
    await returning(page);
    await page.goto("/work");
    await hydrated(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(true);
    const names = page.locator(".pg-toc-list .pg-toc-name");
    const drawn = () => names.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage !== "none"));
    expect(await drawn()).not.toContain(true);
    await names.nth(2).hover();
    const marked = await drawn();
    expect(marked.indexOf(true)).toBe(2);
    expect(marked.lastIndexOf(true)).toBe(2);
  });
});

/** A pencilled button: where its words are, and where its line (its ::before) is drawn. */
function buttonLine(button: Locator) {
  return button.evaluate((a) => {
    const box = a.getBoundingClientRect();
    const line = getComputedStyle(a, "::before");
    const range = document.createRange();
    range.selectNodeContents(a);
    const words = range.getBoundingClientRect();
    return {
      words: { left: words.left, right: words.right },
      line: { left: box.left + parseFloat(line.left), right: box.right - parseFloat(line.right) },
    };
  });
}

test.describe("a pencilled button", () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    test(`draws its line under its own words, ${viewport.width} wide`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await returning(page);
      const buttons: [string, string][] = [
        ["/about", ".pg-about .pg-actions a.btn-secondary"],
        ["/work", "article.pg-folio a.btn-secondary"],
        ["/sponsor", "main a.btn-secondary.btn-arrow"],
      ];
      for (const [path, selector] of buttons) {
        await page.goto(path);
        const button = page.locator(selector).first();
        await button.scrollIntoViewIfNeeded();
        await rested(button);
        const { words, line } = await buttonLine(button);
        const at = `${path} ${selector} at ${viewport.width}px`;
        // the line starts with the words and ends with them (the arrow after them has none)
        expect(Math.abs(line.left - words.left), at).toBeLessThanOrEqual(4);
        expect(Math.abs(line.right - words.right), at).toBeLessThanOrEqual(4);
      }
    });
  }
});

test.describe("the About page's ways on", () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 900 }, { width: 1440, height: 900 }]) {
    test(`stand centred under the quote's words, not its sprig's margin, ${viewport.width} wide`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await returning(page);
      await page.goto("/about");
      const actions = page.locator(".pg-about .pg-actions");
      await actions.scrollIntoViewIfNeeded();
      await rested(actions);
      const centres = await page.evaluate(() => {
        const paragraphs = [...document.querySelectorAll(".pg-quote p")].map((p) => p.getBoundingClientRect());
        const words = (Math.min(...paragraphs.map((r) => r.left)) + Math.max(...paragraphs.map((r) => r.right))) / 2;
        const links = [...document.querySelectorAll(".pg-about .pg-actions a")].map((a) => a.getBoundingClientRect());
        const pair = (Math.min(...links.map((r) => r.left)) + Math.max(...links.map((r) => r.right))) / 2;
        return { words, pair, primary: (links[0].left + links[0].right) / 2, stacked: links[0].top !== links[1].top };
      });
      // side by side, the pair is centred; stacked on a phone, each is
      expect(Math.abs((centres.stacked ? centres.primary : centres.pair) - centres.words)).toBeLessThanOrEqual(2);
    });
  }
});

test.describe("the CV's contact line on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("links LinkedIn and GitHub side by side, each by its mark and handle", async ({ page }) => {
    await returning(page);
    await page.goto("/cv");
    const linkedin = page.locator('.pg-cv-contact a[data-social="linkedin"]');
    const github = page.locator('.pg-cv-contact a[data-social="github"]');
    await expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/maewills/");
    await expect(github).toHaveAttribute("href", "https://github.com/maewills");
    await expect(linkedin.locator(".pg-cv-handle")).toBeVisible();
    await expect(linkedin.locator(".pg-cv-address")).toBeHidden();
    await expect(linkedin.locator('svg[data-icon="linkedin"]')).toBeVisible();
    const [a, b] = await Promise.all([linkedin.boundingBox(), github.boundingBox()]);
    expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(1);
    expect(b!.x).toBeGreaterThan(a!.x + a!.width);
    // on paper, each its address instead
    await page.emulateMedia({ media: "print" });
    await expect(linkedin.locator(".pg-cv-address")).toBeVisible();
    await expect(linkedin.locator(".pg-cv-handle")).toBeHidden();
    await expect(linkedin.locator("svg")).toBeHidden();
  });
});
