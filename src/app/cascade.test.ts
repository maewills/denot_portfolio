// @vitest-environment node
/**
 * Tailwind writes its utilities in @layer utilities, and a rule outside every
 * layer beats every layered one, whatever its specificity. So an unlayered
 * rule for every element, or for a bare element type, silently undoes a
 * utility on it: the site's `*` reset once sat there and zeroed every margin
 * and padding utility (mt-4, space-y-6, pt-8 all measured 0px). Rules scoped
 * by a class stay unlayered: they are meant to win where they apply.
 * e2e/spacing.spec.ts checks the same in the browser, utility by utility.
 */
import postcss from "postcss";
import { describe, expect, it } from "vitest";

import { allRules, layer, rule, stylesheet, unlayered } from "@/test/css";

/** The sheets every page, or a whole page, loads: not CSS modules, whose selectors are their own classes. */
const GLOBAL_SHEETS = [
  "src/app/globals.css",
  "src/app/site-pages.css",
  "src/app/season-tokens.css",
  "src/app/seasons.css",
  "src/app/season-lights.css",
  "src/app/links/links.css",
];

const PSEUDO_ELEMENT = /::?(before|after|marker|placeholder|selection|backdrop|first-line|first-letter|file-selector-button)\b/g;

/** Whether a selector picks elements by their type alone (`*`, `p`, `ul li`, `*::before`): no class, id, attribute or state to scope it. */
const bare = (selector: string): boolean =>
  selector
    .replace(PSEUDO_ELEMENT, "")
    .split(/\s*[>+~]\s*|\s+/)
    .filter(Boolean)
    .every((compound) => /^(\*|[a-z][a-z0-9-]*)$/.test(compound));

describe("bare", () => {
  it("knows a selector that reaches elements by type alone", () => {
    for (const selector of ["*", "*::before", "p", "ul li", "body > *", "h1 + p", "::selection"]) expect(bare(selector), selector).toBe(true);
  });

  it("knows one a class, id, attribute or state scopes", () => {
    for (const selector of [".a", "p.lead", ".fn-prose p", "#intro p", "[data-x] li", "a:hover", ":root"]) expect(bare(selector), selector).toBe(false);
  });
});

describe("the cascade leaves Tailwind's utilities in force", () => {
  it("resets margin, padding and box-sizing in @layer base, under the utilities", () => {
    const base = layer(stylesheet("src/app/globals.css"), "base");
    expect(rule(base, "*, *::before, *::after")).toEqual({ "box-sizing": "border-box", margin: "0", padding: "0" });
  });

  it("gives no margin or padding, outside every layer, to every element or to a bare element type", () => {
    const offenders = GLOBAL_SHEETS.flatMap((file) =>
      allRules(unlayered(stylesheet(file)))
        .filter(({ selector }) => postcss.list.comma(selector).some(bare))
        .flatMap(({ selector, declarations }) =>
          Object.keys(declarations)
            .filter((prop) => /^(margin|padding)(-|$)/.test(prop))
            .map((prop) => `${file}: ${selector} { ${prop} }`),
        ),
    );
    expect(offenders).toEqual([]);
  });

  it("would catch the reset back outside its layer", () => {
    const sheet = postcss.parse("*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0 }");
    const caught = allRules(unlayered(sheet)).filter(({ selector }) => postcss.list.comma(selector).some(bare));
    expect(caught.map(({ declarations }) => Object.keys(declarations))).toEqual([["box-sizing", "margin", "padding"]]);
  });
});
