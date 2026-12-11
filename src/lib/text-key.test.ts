import { describe, expect, it } from "vitest";

import { filedUnder } from "@/lib/pages/work-words";
import { personNamed, type Person } from "@/lib/notion/rows";
import { foldText, headingKey, nameKey } from "./text-key";

describe("foldText", () => {
  it("makes apostrophes plain and sets case aside, keeping the words' length", () => {
    const written = "  What’s NEXT ";
    expect(foldText(written)).toBe("  what's next ");
    expect(foldText(written)).toHaveLength(written.length);
  });
});

describe("nameKey", () => {
  it("sets aside outer spaces, runs of spaces, curly apostrophes and case", () => {
    expect(nameKey("  Mae’s   Studio\n")).toBe("mae's studio");
    expect(nameKey("MAE'S STUDIO")).toBe(nameKey("Mae‘s studio"));
  });

  it("keeps a closing colon or full stop: a name's own words", () => {
    expect(nameKey("Mae W.")).toBe("mae w.");
  });
});

describe("headingKey", () => {
  it("is a name's key without a closing colon or full stop", () => {
    expect(headingKey(" The Problem: ")).toBe("the problem");
    expect(headingKey("What I’d do next.")).toBe("what i'd do next");
    expect(headingKey("Built   with")).toBe("built with");
  });

  it("keeps a colon inside the words", () => {
    expect(headingKey("Time: 10")).toBe("time: 10");
  });
});

describe("one key for every name the site matches", () => {
  it("matches a Person row's name and a Work row's Theme as it matches a heading", () => {
    const people = [{ name: "Mae’s  Studio" }] as Person[];
    expect(personNamed(people, "mae's studio")).toBe(people[0]);
    expect(filedUnder({ mobilefreemondays: { theme: "  Public   and community " } })).toEqual({ mobilefreemondays: "public" });
  });
});
