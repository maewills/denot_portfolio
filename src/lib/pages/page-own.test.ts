import { describe, expect, it } from "vitest";

import type { PageBody, PageLine, PageSection } from "./page-lines";
import { sortSections, type OwnPart } from "./page-own";

const line = (text: string, item = false): PageLine => ({ text, item });
const section = (name: string, lines: string[] = [], extra: Partial<PageSection> = {}): PageSection => ({ name, lines: lines.map((text) => line(text)), entries: [], ...extra });
const body = (...sections: PageSection[]): PageBody => ({ opening: section(""), sections });

/** Two parts named by real slots, with other names a body may use. */
const PARTS: OwnPart<"short" | "questions">[] = [
  { part: "short", slot: "profile.ui.short", also: ["Bio", "Short bio"] },
  { part: "questions", slot: "profile.ui.questions", also: ["FAQ"] },
];

describe("sortSections", () => {
  it("sorts parts by the name the page gives them, whatever the case", () => {
    const { known, closing } = sortSections(body(section("in short", ["One line."]), section("QUESTIONS", ["Q?"])), PARTS, {});
    expect(known.short?.lines.map((l) => l.text)).toEqual(["One line."]);
    expect(known.questions?.lines.map((l) => l.text)).toEqual(["Q?"]);
    expect(closing).toBeUndefined();
  });

  it("knows a part by its other names, and by its Site Copy words", () => {
    expect(sortSections(body(section("Bio", ["a"])), PARTS, {}).known.short?.lines[0].text).toBe("a");
    expect(sortSections(body(section("Ask me anything", ["b"])), PARTS, { "profile.ui.questions": "Ask me anything" }).known.questions?.lines[0].text).toBe("b");
  });

  it("knows a part the page no longer shows (no slot) by its other names alone", () => {
    const parts: OwnPart<"short" | "old">[] = [{ part: "short", slot: "profile.ui.short", also: [] }, { part: "old", also: ["Elsewhere"] }];
    const { known, closing } = sortSections(body(section("In short", ["a"]), section("elsewhere", ["- kept"])), parts, {});
    expect(known.old?.lines.map((l) => l.text)).toEqual(["- kept"]);
    expect(closing).toBeUndefined();
    // and nothing else is taken for it
    expect(sortSections(body(section("Somewhere", ["b"])), parts, {}).known.old).toBeUndefined();
  });

  it("prefers the part whose own name matches over one that only lists it as another name", () => {
    const parts: OwnPart<"a" | "b">[] = [
      { part: "a", slot: "profile.ui.short", also: ["Questions"] },
      { part: "b", slot: "profile.ui.questions", also: [] },
    ];
    expect(Object.keys(sortSections(body(section("Questions", ["x"])), parts, {}).known)).toEqual(["b"]);
  });

  it("reads a part written twice as one, keeping the first name", () => {
    const entry = { name: "Who?", lines: [line("Her.")] };
    const { known } = sortSections(body(section("Questions", ["first"]), section("FAQ", ["second"], { entries: [entry] })), PARTS, {});
    expect(known.questions).toEqual({ name: "Questions", lines: [line("first"), line("second")], entries: [entry] });
  });

  it("ignores dividers and parts it does not know", () => {
    const { known } = sortSections(body(section("Bio", ["kept"]), section("", ["after rule"], { rule: true }), section("Unknown", ["?"]), section("FAQ")), PARTS, {});
    expect(known.short?.lines.map((l) => l.text)).toEqual(["kept"]);
    expect(Object.keys(known).sort()).toEqual(["questions", "short"]);
  });

  it("takes a last unknown part after a known one as the closing", () => {
    const last = section("Get in touch", ["Write to me."]);
    expect(sortSections(body(section("Bio"), last), PARTS, {}).closing).toBe(last);
  });

  it("has no closing when the unknown part is alone, first, or followed by a known part", () => {
    expect(sortSections(body(section("Get in touch")), PARTS, {}).closing).toBeUndefined();
    expect(sortSections(body(section("Get in touch"), section("Bio")), PARTS, {}).closing).toBeUndefined();
    expect(sortSections(body(section("Mystery"), section("Get in touch")), PARTS, {}).closing).toBeUndefined();
  });

  it("never takes a divider's words as the closing", () => {
    expect(sortSections(body(section("Bio"), section("", ["after"], { rule: true })), PARTS, {}).closing).toBeUndefined();
  });

  it("does not sort a part with no name", () => {
    expect(sortSections(body(section("", ["x"])), PARTS, {}).known).toEqual({});
  });
});

