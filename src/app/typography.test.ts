// @vitest-environment node
/**
 * The site's type, read from the source itself: Fraunces for display,
 * Ysabeau Office for body and UI, and a handwriting face for the few words a
 * previous reader pencilled in. Three rules set the first two.
 *   1. Large Fraunces headings are tracked in (-0.03em) and set solid (1.0).
 *   2. Ysabeau Office paragraphs are tightened slightly (-0.01em).
 *   3. Small UI text is Medium (500) or SemiBold (600), never lighter.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const css = read("src/app/globals.css");
const layout = read("src/app/layout.tsx");

/** The declarations of the first rule whose selector list is exactly `selector`. */
const rule = (source: string, selector: string) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/,\s*/g, ",\\s*");
  const match = new RegExp(`(?:^|[}\\n])\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(source);
  if (!match) throw new Error(`no rule for ${selector}`);
  return Object.fromEntries(
    match[1]
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split(";")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]),
  );
};

const sources = (dir: string): string[] =>
  readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(file);
    return /\.(tsx?|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
  });

describe("the fonts the site loads", () => {
  const href = /href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/.exec(layout)?.[1] ?? "";
  const families = [...href.matchAll(/family=([^:&]+)/g)].map((m) => m[1].replace(/\+/g, " "));

  it("asks Google Fonts for Fraunces, Ysabeau Office and the pencil's handwriting face, and nothing else", () => {
    expect(families).toEqual(["Fraunces", "Ysabeau Office", "Reenie Beanie"]);
    expect(href).toContain("display=swap");
  });

  it("loads every weight the site sets: Fraunces to 900, Ysabeau Office 300 to 700, both with italics", () => {
    expect(href).toMatch(/Fraunces:ital,opsz,wght,SOFT@0,9\.\.144,300\.\.900,[^&]*;1,9\.\.144,300\.\.900/);
    expect(href).toMatch(/Ysabeau\+Office:ital,wght@0,300\.\.700;1,300\.\.700/);
  });

  it("names them in the display and sans tokens, and defines the serif token pages use", () => {
    expect(css).toMatch(/--font-display:\s*"Fraunces"/);
    expect(css).toMatch(/--font-sans:\s*"Ysabeau Office"/);
    expect(css).toMatch(/--font-serif:\s*var\(--font-display\)/);
    expect(css).toMatch(/--font-hand:\s*"Reenie Beanie"/);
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
    const users = [...css.matchAll(/([^{}]+)\{[^{}]*var\(--font-hand\)[^{}]*\}/g)].map((m) => m[1].trim().split("\n").pop());
    expect(users).toEqual([".hand", ".fn-signoff-mark"]);
    const inline = sources("src").filter((file) => file.endsWith(".tsx") && read(file).includes("--font-hand"));
    expect(inline).toEqual([]);
  });
});

describe("large Fraunces headings", () => {
  const solid = { "letter-spacing": "-0.03em", "line-height": "1" };

  it("are tracked in to -0.03em and set solid at 1.0", () => {
    expect(rule(css, "h1.text-display, h2.text-display, .text-display.leading-tight")).toMatchObject(solid);
    expect(rule(css, ".fn-title")).toMatchObject(solid);
    expect(rule(css, ".fn-article-title")).toMatchObject(solid);
  });

  it("hold in the case study and the Selected Work book too", () => {
    const study = read("src/components/case-study/CaseStudy.module.css");
    const folio = read("src/components/folio/Folio.module.css");
    expect(rule(study, ".title")["letter-spacing"]).toBe("-0.03em");
    expect(rule(study, ".title").font).toMatch(/\/ 1 var\(--font-display\)$/);
    expect(rule(folio, ".name")).toMatchObject(solid);
  });

  it("hold where a heading sets its own type inline", () => {
    const hero = read("src/components/Hero.tsx");
    expect(hero.match(/letterSpacing: "-0\.03em",\s*lineHeight: 1,/g)).toHaveLength(2);
    for (const page of ["src/app/privacy/page.tsx", "src/app/terms/page.tsx"]) {
      expect(read(page)).toMatch(/letterSpacing: '-0\.03em',[\s\S]{0,80}lineHeight: 1,/);
    }
  });
});

describe("Ysabeau Office paragraphs", () => {
  it("are tightened to -0.01em on the body and wherever body copy is set", () => {
    expect(rule(css, "body")["letter-spacing"]).toBe("-0.01em");
    expect(rule(css, ".text-body")["letter-spacing"]).toBe("-0.01em");
    expect(rule(css, ".fn-prose")["letter-spacing"]).toBe("-0.01em");
  });

  it("leave monospace alone", () => {
    const mono = [...css.matchAll(/font-family: ui-monospace[^;]*;\s*([a-z-]+: [^;]+;)/g)].map((m) => m[1]);
    expect(mono.length).toBeGreaterThanOrEqual(3);
    expect(new Set(mono)).toEqual(new Set(["letter-spacing: 0;"]));
  });
});

describe("small UI text", () => {
  it("is Medium or SemiBold in the shared classes", () => {
    for (const selector of [".btn", ".text-small", ".text-caption"]) {
      expect(Number(rule(css, selector)["font-weight"])).toBeGreaterThanOrEqual(500);
    }
    expect(rule(css, ".btn-small")["font-weight"]).toBe("600");
    expect(rule(css, ".section-label")["font-weight"]).toBe("600");
  });

  it("is never lighter than Medium anywhere a rule sets type under 0.9rem", () => {
    const light = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, selector, body]) => ({
        selector: selector.trim(),
        size: Number(/font-size:\s*(0\.\d+)rem/.exec(body)?.[1] ?? 1),
        weight: Number(/font-weight:\s*(\d+)/.exec(body)?.[1] ?? NaN),
      }))
      .filter(({ size, weight }) => size < 0.9 && weight < 500)
      .map(({ selector }) => selector);
    expect(light).toEqual([]);
  });

  it("is SemiBold at 0.7rem and under in Field Notes", () => {
    const thin = [...css.slice(css.indexOf("/* ─── Field Notes")).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => {
        const size = Number(/font-size:\s*(0\.\d+)rem/.exec(body)?.[1] ?? 1);
        const weight = /font-weight:\s*(\d+)/.exec(body)?.[1];
        return size <= 0.7 && weight !== undefined && Number(weight) < 600;
      })
      .map(([, selector]) => selector.trim());
    expect(thin).toEqual([]);
  });
});
