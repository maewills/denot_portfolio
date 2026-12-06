// @vitest-environment node
/** The stylesheet reader the tests share (css.ts): it reads what CSS says, whatever its layout. */
import { describe, expect, it } from "vitest";

import { allRules, css, declared, keyframes, media, property, rule, rules, section, stylesheet, uses } from "./css";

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

describe("media", () => {
  it("gathers every block with the condition, whatever its spacing, as one sheet", () => {
    const phone = media(sheet, "(max-width: 767px)");
    expect(rule(phone, ".a, .b")).toEqual({ color: "green" });
    expect(rule(phone, ".d")).toEqual({ "font-family": "var(--font-hand)" });
    expect(() => media(sheet, "(min-width: 768px)")).toThrow("no @media (min-width: 768px)");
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
