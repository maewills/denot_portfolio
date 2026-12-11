// @vitest-environment node
/** The stylesheet reader the tests share (css.ts): it reads what CSS says, whatever its layout. */
import { describe, expect, it } from "vitest";

import { allRules, canonical, css, declared, keyframes, layer, media, property, rule, rules, section, styleOf, stylesheet, unlayered, uses } from "./css";

const sheet = css(`
  /* a comment */
  .a, .b
  { color: red; margin: 0 }
  .a, .b { margin: 1px !important; }
  @layer base { .c { color: blue; } }
  @media (max-width: 767px) {
    .a, .b { color: green; }
  }
  @media   (max-width:  767px) { .d { font-family: var(--font-hand); } }
  @keyframes spin { 0%, 50% { opacity: 0.5 } to { opacity: 1; transform: rotate(1deg) } }
  @property --enter { syntax: "<number>"; inherits: true; initial-value: 1; }
  @theme { --font-sans: "Ysabeau Office", sans-serif; }
  /* ─── Later */
  .e { color: var(--font-hand); }
`);

describe("rule", () => {
  it("reads a rule's declarations by its selector list, whatever its spacing, merging repeats, the last winning", () => {
    expect(rule(sheet, ".a,   .b")).toEqual({ color: "red", margin: "1px !important" });
  });

  it("reads through @layer, which conditions nothing, but not into @media", () => {
    expect(rule(sheet, ".c")).toEqual({ color: "blue" });
    expect(() => rule(sheet, ".d")).toThrow("no rule for .d");
  });

  it("asks for the list in order, item for item", () => {
    expect(() => rule(sheet, ".b, .a")).toThrow();
    expect(() => rule(sheet, ".a")).toThrow();
  });

  it("lists every unconditioned rule; allRules adds those under a condition", () => {
    expect(rules(sheet).map(({ selector }) => selector)).toEqual([".a, .b", ".a, .b", ".c", ".e"]);
    expect(allRules(sheet).map(({ selector }) => selector)).toEqual([".a, .b", ".a, .b", ".c", ".a, .b", ".d", ".e"]);
  });
});

describe("canonical", () => {
  it("writes a selector one way, whatever its spacing, quotes or order of its parts", () => {
    expect(canonical("a.b[data-x = 'y']>.c  ~  .d")).toEqual(canonical('a[data-x="y"].b > .c ~ .d'));
    expect(canonical("a.b[data-x = 'y']>.c  ~  .d")).toEqual(['a.b[data-x="y"] > .c ~ .d']);
    expect(canonical("p:hover.y.x::before")).toEqual(["p.x.y:hover::before"]);
    expect(canonical('[href$=".pdf"].a')).toEqual(['.a[href$=".pdf"]']);
  });

  it("opens :is() and :where() out into the selectors they stand for", () => {
    expect(canonical(":root .z :is(.a, [data-b]) > :where(i, b)")).toEqual([
      ":root .z .a > i",
      ":root .z .a > b",
      ":root .z [data-b] > i",
      ":root .z [data-b] > b",
    ]);
  });

  it("leaves :not() as it is, and tells different selectors apart", () => {
    expect(canonical("a:not(.b, .c)")).toEqual(["a:not(.b, .c)"]);
    expect(canonical(".a .b")).not.toEqual(canonical(".a > .b"));
    expect(canonical(".a.b")).not.toEqual(canonical(".a .b"));
  });
});

describe("styleOf", () => {
  const grouped = css(`
    .b, .a { color: red }
    :is(.a, .x) { margin: 0 }
    .z  >  [data-k='v'].a { opacity: 0 }
    @media (max-width: 767px) { .a { color: green } }
  `);

  it("gathers what every rule naming a selector gives it, however the rule groups or writes it", () => {
    expect(styleOf(grouped, ".a")).toEqual({ color: "red", margin: "0" });
    expect(styleOf(grouped, '.z > .a[data-k="v"]')).toEqual({ opacity: "0" });
  });

  it("reads only what is directly in its scope, and throws when nothing names the selector", () => {
    expect(styleOf(media(grouped, "(max-width: 767px)"), ".a")).toEqual({ color: "green" });
    expect(() => styleOf(grouped, ".c")).toThrow("no rule for .c");
  });

  it("asks of an :is() that a rule name everything it stands for", () => {
    expect(styleOf(grouped, ":is(.a, .x)")).toEqual({ margin: "0" });
  });
});

describe("media", () => {
  it("gathers every block with the condition, whatever its spacing, as one sheet", () => {
    const phone = media(sheet, "(max-width: 767px)");
    expect(rule(phone, ".a, .b")).toEqual({ color: "green" });
    expect(rule(phone, ".d")).toEqual({ "font-family": "var(--font-hand)" });
    expect(() => media(sheet, "(min-width: 768px)")).toThrow("no @media (min-width: 768px)");
  });
});

describe("layer and unlayered", () => {
  const layered = css(`
    @layer theme, base;
    .a { color: red }
    @layer base { .b { margin: 0 } }
    @media (max-width: 767px) { .c { color: green } @layer base { .d { padding: 0 } } }
    @layer   base { .e { margin: 1px } }
    @layer utilities { .f { margin: 2px } }
  `);

  it("gathers every block of one layer, whatever its spacing, as one sheet", () => {
    expect(rules(layer(layered, "base")).map(({ selector }) => selector)).toEqual([".b", ".d", ".e"]);
    expect(rule(layer(layered, "utilities"), ".f")).toEqual({ margin: "2px" });
    expect(() => layer(layered, "components")).toThrow("no @layer components");
  });

  it("keeps what lies outside every layer, conditioned or not, and leaves the sheet it reads as it was", () => {
    expect(allRules(unlayered(layered)).map(({ selector }) => selector)).toEqual([".a", ".c"]);
    expect(allRules(layered)).toHaveLength(6);
  });
});

describe("keyframes, property, declared, uses and section", () => {
  it("reads a keyframes' steps as written", () => {
    expect(keyframes(sheet, "spin")).toEqual([
      { at: "0%, 50%", declarations: { opacity: "0.5" } },
      { at: "to", declarations: { opacity: "1", transform: "rotate(1deg)" } },
    ]);
    expect(() => keyframes(sheet, "none")).toThrow();
  });

  it("reads an @property's descriptors", () => {
    expect(property(sheet, "--enter")).toEqual({ syntax: '"<number>"', inherits: "true", "initial-value": "1" });
  });

  it("finds every value a property is given, and every rule using a value", () => {
    expect(declared(sheet, "--font-sans")).toEqual(['"Ysabeau Office", sans-serif']);
    expect(uses(sheet, "var(--font-hand)").map(({ selector }) => selector)).toEqual([".d", ".e"]);
  });

  it("reads the part of a sheet after a heading comment", () => {
    expect(rules(section(sheet, "─── Later")).map(({ selector }) => selector)).toEqual([".e"]);
    expect(() => section(sheet, "─── Nowhere")).toThrow();
  });
});

describe("stylesheet", () => {
  it("reads one of the project's sheets, once", () => {
    const globals = stylesheet("src/app/globals.css");
    expect(stylesheet("src/app/globals.css")).toBe(globals);
    expect(rule(globals, "html")["background-color"]).toBe("var(--nav-bg)");
  });
});
