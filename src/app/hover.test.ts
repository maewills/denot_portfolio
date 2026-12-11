// @vitest-environment node
/**
 * A phone has no pointer to rest on a link, but its browser still gives a
 * link the :hover state when a finger lands on it, and keeps it there after
 * the finger lifts or the page scrolls on: a contents entry touched on the
 * way down the Work page stayed underlined in pencil as if chosen. So every
 * :hover rule sits under `@media (hover: hover)`, where only a device whose
 * main pointer can hover (a mouse, a trackpad) draws it. Keyboard focus
 * (:focus-visible) keeps its own rule outside, for every device. Tailwind's
 * own `hover:` variant is written under the same query.
 */
import type { AtRule, Container } from "postcss";
import { describe, expect, it } from "vitest";

import { css as parse, stylesheet } from "@/test/css";
import { sourceFiles } from "@/test/files";

const QUERY = "(hover: hover)";

/** Every rule in `scope` that names :hover but no hover-only @media holds. */
function ungated(scope: Container): string[] {
  const found: string[] = [];
  scope.walkRules((node) => {
    if (!/:hover\b/.test(node.selector)) return;
    for (let at = node.parent; at && at.type !== "root"; at = at.parent) {
      if (at.type === "atrule" && (at as AtRule).name === "media" && (at as AtRule).params.includes(QUERY)) return;
    }
    found.push(node.selector.replace(/\s+/g, " "));
  });
  return found;
}

describe("ungated", () => {
  it("finds a :hover rule outside the hover query, alone or in a list", () => {
    expect(ungated(parse("a:hover { color: red } .b, .c:hover::after { color: red }"))).toEqual(["a:hover", ".b, .c:hover::after"]);
  });

  it("passes one under the query, however deep, and one that names no :hover", () => {
    const sheet = parse(`
      @media (hover: hover) { a:hover { color: red } }
      @media (prefers-reduced-motion: reduce) { @media (hover: hover) { a:hover { translate: none } } }
      a:focus-visible, a[aria-current="page"] { color: red }
    `);
    expect(ungated(sheet)).toEqual([]);
  });

  it("does not count a query that only mentions hover some other way", () => {
    expect(ungated(parse("@media (hover: none) { a:hover { color: red } }"))).toEqual(["a:hover"]);
  });
});

describe("hover effects are drawn only where a pointer can hover", () => {
  const sheets = sourceFiles("src", /\.css$/);

  it("reads every stylesheet of the site", () => {
    expect(sheets).toEqual(expect.arrayContaining(["src/app/globals.css", "src/app/site-pages.css", "src/components/case-study/CaseStudy.module.css"]));
  });

  it("puts every :hover rule under @media (hover: hover), so a touch never leaves one drawn", () => {
    const offenders = sheets.flatMap((file) => ungated(stylesheet(file)).map((selector) => `${file}: ${selector}`));
    expect(offenders).toEqual([]);
  });
});
