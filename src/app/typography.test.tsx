// @vitest-environment node
/**
 * The site's type, read from the source itself: Fraunces for display,
 * Ysabeau Office for body and UI, and a handwriting face for the few words a
 * previous reader pencilled in. Three rules set the first two.
 *   1. Large Fraunces headings are tracked in (-0.03em) and set solid (1.0).
 *   2. Ysabeau Office paragraphs are tightened slightly (-0.01em).
 *   3. Small UI text is Medium (500) or SemiBold (600), never lighter.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Hero } from "@/components/home/Hero";
import { LegalPage } from "@/components/LegalPage";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import type { Rule } from "postcss";

import { allRules, css as parse, declarationsOf, declared, rule, section, stylesheet, uses } from "@/test/css";
import { sourceFiles } from "@/test/files";

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const css = stylesheet("src/app/globals.css");
const layout = read("src/app/layout.tsx");

const sources = (dir: string) => sourceFiles(dir, /\.(tsx?|css)$/);

describe("the fonts the site loads", () => {
  it("are served from the site itself: nothing in the source links to Google Fonts", () => {
    // src/app/fonts.ts loads them with next/font (src/app/fonts.test.ts)
    const linked = sources("src").filter((file) => /fonts\.(googleapis|gstatic)\.com/.test(read(file)) && !file.endsWith("fonts.ts"));
    expect(linked).toEqual([]);
    expect(layout).not.toMatch(/<link[^>]*fonts\./);
  });

  it("put their variables on <html>, where the theme's tokens are read", () => {
    expect(layout).toMatch(/import \{ fontVariables \} from "\.\/fonts";/);
    expect(layout).toMatch(/<html lang="en" className=\{fontVariables\}/);
  });

  it("are named by the display, sans and hand tokens: the variable first, the family by name if it is missing", () => {
    expect(declared(css, "--font-display")).toEqual(['var(--font-fraunces, "Fraunces"), "Iowan Old Style", "Palatino Linotype", serif']);
    expect(declared(css, "--font-sans")).toEqual(['var(--font-ysabeau-office, "Ysabeau Office"), system-ui, -apple-system, sans-serif']);
    expect(declared(css, "--font-serif")).toEqual(["var(--font-display)"]);
    expect(declared(css, "--font-hand")).toEqual(['var(--font-reenie-beanie, "Reenie Beanie"), "Bradley Hand", cursive']);
  });

  it("are set through the tokens only: no rule or component names a family itself", () => {
    const named = sources("src").filter((file) => {
      if (file.endsWith("fonts.ts")) return false;
      const code = read(file).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      return /["'](Fraunces|Ysabeau Office|Reenie Beanie)["']/.test(code.replace(/--font-[a-z-]+:[^;]*;/g, ""));
    });
    expect(named).toEqual([]);
  });

  it("leaves no earlier or hard-coded face behind in the source", () => {
    const stale = sources("src").filter((file) =>
      /Cormorant|DM Sans|Georgia|Inconsolata/.test(read(file)),
    );
    expect(stale).toEqual([]);
  });
});

describe("the handwriting face", () => {
  it("is used only for pencilled words: the name inside the cover and the signatures", () => {
    const users = uses(css, "var(--font-hand)").map(({ selector }) => selector);
    expect(users).toEqual([".hand", ".fn-signoff-mark"]);
    const inline = sources("src").filter((file) => file.endsWith(".tsx") && read(file).includes("--font-hand"));
    expect(inline).toEqual([]);
  });
});

describe("large Fraunces headings", () => {
  const solid = { "letter-spacing": "-0.03em", "line-height": "1" };

  it("are tracked in to -0.03em and set solid at 1.0", () => {
    expect(rule(css, "h1.text-display, h2.text-display, .text-display.leading-tight")).toMatchObject(solid);
    expect(rule(css, ".page-title")).toMatchObject(solid);
    expect(rule(css, ".fn-article-title")).toMatchObject(solid);
  });

  it("hold in the case study and the Selected Work book too", () => {
    const study = stylesheet("src/components/case-study/CaseStudy.module.css");
    const folio = stylesheet("src/components/folio/Folio.module.css");
    expect(rule(study, ".title")["letter-spacing"]).toBe("-0.03em");
    expect(rule(study, ".title").font).toMatch(/\/ 1 var\(--font-display\)$/);
    expect(rule(folio, ".name")).toMatchObject(solid);
  });

  it("hold where a heading sets its own type inline", () => {
    /** The inline style of each heading drawn, by its tag. */
    const headings = (html: string) => [...html.matchAll(/<(h[12])\b[^>]*style="([^"]*)"/g)].map(([, tag, style]) => ({ tag, style }));
    const set = (style: string) => {
      const { "letter-spacing": tracking, "line-height": leading } = declarationsOf(parse(`a{${style}}`).first as Rule);
      return tracking === "-0.03em" && leading === "1";
    };
    const hero = headings(renderToStaticMarkup(createElement(Hero, { words: resolveCopy({}, HOME_SLOTS) })));
    expect(hero.map(({ tag }) => tag)).toEqual(["h1", "h2"]);
    for (const { style } of hero) expect(set(style), style).toBe(true);
    // Privacy and Terms: both titles are the legal page's
    const legal = headings(renderToStaticMarkup(<LegalPage back="Back" title="Title" footnote="">{null}</LegalPage>));
    expect(legal.map(({ tag }) => tag)).toEqual(["h1"]);
    expect(set(legal[0].style), legal[0].style).toBe(true);
    for (const page of ["src/app/privacy/page.tsx", "src/app/terms/page.tsx"]) expect(read(page)).toContain("<LegalPage ");
  });
});

describe("Ysabeau Office paragraphs", () => {
  it("are tightened to -0.01em on the body and wherever body copy is set", () => {
    expect(rule(css, "body")["letter-spacing"]).toBe("-0.01em");
    expect(rule(css, ".text-body")["letter-spacing"]).toBe("-0.01em");
    expect(rule(css, ".fn-prose")["letter-spacing"]).toBe("-0.01em");
  });

  it("leave monospace alone", () => {
    const mono = allRules(css).filter(({ declarations }) => declarations["font-family"]?.startsWith("ui-monospace"));
    expect(mono.length).toBeGreaterThanOrEqual(3);
    for (const { selector, declarations } of mono) expect(declarations["letter-spacing"], selector).toBe("0");
  });
});

describe("small UI text", () => {
  /** A size set in rem, else 1 (unset, or in another unit, it is not small type). */
  const rem = (size: string | undefined) => Number(/^(\d*\.?\d+)rem$/.exec(size ?? "")?.[1] ?? 1);

  it("is Medium or SemiBold in the shared classes", () => {
    for (const selector of [".btn", ".text-small", ".text-caption"]) {
      expect(Number(rule(css, selector)["font-weight"])).toBeGreaterThanOrEqual(500);
    }
    expect(rule(css, ".btn-small")["font-weight"]).toBe("600");
    expect(rule(css, ".section-label")["font-weight"]).toBe("600");
  });

  it("is never lighter than Medium anywhere a rule sets type under 0.9rem", () => {
    const light = allRules(css)
      .filter(({ declarations }) => rem(declarations["font-size"]) < 0.9 && Number(declarations["font-weight"]) < 500)
      .map(({ selector }) => selector);
    expect(light).toEqual([]);
  });

  it("is SemiBold at 0.7rem and under in Field Notes", () => {
    const thin = allRules(section(css, "─── Field Notes"))
      .filter(({ declarations }) => rem(declarations["font-size"]) <= 0.7 && Number(declarations["font-weight"]) < 600)
      .map(({ selector }) => selector);
    expect(thin).toEqual([]);
  });
});
