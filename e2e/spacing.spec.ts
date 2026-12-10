import { expect, test, type Page } from "@playwright/test";
import { hydrated } from "./support/settle";

/**
 * Tailwind's margin and padding utilities are in force. They live in
 * @layer utilities, and a rule outside every layer, or an inline style, beats
 * them whatever its specificity: the site's `*` reset once sat outside its
 * layer and every mt-4, space-y-6 and pt-8 measured 0px, so the pages were
 * drawn round spacing that was not there. Here the browser's own cascade is
 * asked, element by element, whether any spacing utility is beaten
 * (src/app/cascade.test.ts holds the stylesheets to the same).
 */

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

/** One of each kind of page. */
const PAGES = ["/", "/about", "/work", "/work/starboard", "/cv", "/art", "/links", "/sponsor", "/privacy", "/field-notes", "/field-notes/small-spells", "/field-notes/tag/code"];

/** A class that is a margin or padding utility, a variant before it or not (mt-4, md:pt-8, not-first:mt-8, -mx-2). */
const SPACING_CLASS = /(^|\s|:)-?(m|p)[trblxyse]?-\S/;
const SPACE_BETWEEN = /(^|\s|:)-?space-[xy]-\S/;

const LOGICAL: Record<string, string> = { "block-start": "top", "block-end": "bottom", "inline-start": "left", "inline-end": "right" };
const physical = (name: string) => name.replace(/-(block-start|block-end|inline-start|inline-end)$/, (_, side: string) => `-${LOGICAL[side]}`);
const SPACING_PROP = /^(margin|padding)-(top|right|bottom|left)$/;

type Prop = { name: string; value: string; important?: boolean; disabled?: boolean; parsedOk?: boolean };
type Matched = {
  inlineStyle?: { cssProperties: Prop[] };
  matchedCSSRules?: { rule: { origin: string; selectorList: { text: string }; style: { cssProperties: Prop[] }; layers?: { text: string }[] } }[];
};

/** Every spacing utility on the page that an unlayered rule or an inline style overrides, as "utility property <- winner (element)". */
async function beatenUtilities(page: Page): Promise<string[]> {
  // the elements a spacing utility can reach: those carrying one, and the children of a space-x/space-y
  const count = await page.evaluate(
    ([own, between]) => {
      const ownRe = new RegExp(own), betweenRe = new RegExp(between);
      let n = 0;
      for (const el of document.querySelectorAll("body *")) {
        const cls = el.getAttribute("class") ?? "";
        const parent = el.parentElement?.getAttribute("class") ?? "";
        if (ownRe.test(cls) || betweenRe.test(parent)) {
          el.setAttribute("data-spacing-probe", "");
          n++;
        }
      }
      return n;
    },
    [SPACING_CLASS.source, SPACE_BETWEEN.source],
  );
  if (!count) return [];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "[data-spacing-probe]" });
  const beaten: string[] = [];
  const set = (props: Prop[]) => props.filter((p) => p.value && !p.disabled && p.parsedOk !== false).map((p) => ({ ...p, name: physical(p.name) }));
  for (const nodeId of nodeIds) {
    const matched = (await cdp.send("CSS.getMatchedStylesForNode", { nodeId })) as Matched;
    const utilities: { selector: string; props: Prop[] }[] = [];
    const winners: { by: string; props: Prop[] }[] = [];
    for (const { rule } of matched.matchedCSSRules ?? []) {
      if (rule.origin !== "regular") continue;
      const layers = (rule.layers ?? []).map((l) => l.text);
      const props = set(rule.style.cssProperties);
      if (layers.at(-1) === "utilities") utilities.push({ selector: rule.selectorList.text, props });
      else if (!layers.length) winners.push({ by: rule.selectorList.text, props });
    }
    if (matched.inlineStyle) winners.push({ by: "an inline style", props: set(matched.inlineStyle.cssProperties) });
    const { outerHTML } = await cdp.send("DOM.getOuterHTML", { nodeId });
    for (const utility of utilities) {
      for (const prop of utility.props) {
        if (!SPACING_PROP.test(prop.name) || prop.important) continue;
        const winner = winners.find((w) => w.props.some((p) => p.name === prop.name));
        if (winner) beaten.push(`${utility.selector} ${prop.name} <- ${winner.by} (${outerHTML.slice(0, outerHTML.indexOf(">") + 1)})`);
      }
    }
  }
  await cdp.detach();
  return [...new Set(beaten)];
}

test.describe("Tailwind's spacing utilities", () => {
  for (const viewport of [PHONE, DESKTOP]) {
    test(`are in force on every kind of page at ${viewport.width}px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      for (const path of PAGES) {
        await page.goto(path);
        await hydrated(page);
        expect(await beatenUtilities(page), path).toEqual([]);
      }
    });
  }
});

/** Distances, in px, between the bottom of one element and the top of the next one named. */
const gap = (page: Page, upper: string, lower: string) =>
  page.evaluate(
    ([a, b]) => Math.round(document.querySelector(b)!.getBoundingClientRect().top - document.querySelector(a)!.getBoundingClientRect().bottom),
    [upper, lower],
  );

test.describe("the home page's spacing", () => {
  test.beforeEach(async ({ page }) => {
    // no entrance under way: every piece stands where it rests
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  for (const viewport of [PHONE, DESKTOP]) {
    test(`sets Intro's lines and About's traits apart, each label as far from its title as Selected Works' at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await hydrated(page);

      // Intro's card, a pencil edit (globals.css, .intro-edit): the turn
      // close under its set-up, the lines that answer it further off
      const [turn, answer] = await page.locator("#intro .content-block > p").evaluateAll((lines) =>
        lines.slice(1, 3).map((line) => parseFloat(getComputedStyle(line).marginTop)),
      );
      expect(turn).toBeGreaterThan(0);
      expect(answer).toBeGreaterThan(turn);
      // Intro's column: its words, the heading over the list and the list, a rem and a quarter apart (gap-5),
      // level with the card's top, as the card is as tall as the column and its words in its middle
      const column = "#intro .intro-element.flex-col";
      expect(await gap(page, `${column} > p:first-child`, `${column} > p:nth-child(2)`)).toBe(20);
      expect(await gap(page, `${column} > p:nth-child(2)`, `${column} > .builds`)).toBe(20);
      expect(await page.locator(column).evaluate((el) => getComputedStyle(el).paddingTop)).toBe("0px");

      // About's traits: apart from what comes before them, a little apart from each other
      const traits = page.locator("#about .font-light");
      expect(await traits.count()).toBeGreaterThan(1);
      const [first, second] = await traits.evaluateAll((lines) => lines.slice(0, 2).map((line) => line.getBoundingClientRect()));
      expect(Math.round(second.top - first.bottom)).toBe(16);
      expect(await gap(page, "#about .italic", "#about .font-light")).toBe(32);

      // each section's label stands off its title by the same space
      const work = await gap(page, "#work .section-label", "#work .work-title");
      expect(work).toBe(viewport === PHONE ? 8 : 24);
      expect(await gap(page, "#intro .section-label", "#intro .text-display")).toBe(work);
      expect(await gap(page, "#about .section-label", "#about .text-display")).toBe(work);
    });
  }
});
