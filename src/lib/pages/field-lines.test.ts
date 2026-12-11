/**
 * A Page row's labelled lines (./field-lines.ts): read and written the same
 * way by the outline and by the pages with readers of their own.
 */
import { describe, expect, it } from "vitest";

import { boldLabel, fieldLine, fieldSet, labelColon, labelLine, splitLabel, startsWithLabel } from "./field-lines";
import { richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";

describe("labelColon", () => {
  it("splits a line at its first colon, the value trimmed", () => {
    expect(labelColon("Dates:  10:00 to 12:00 ")).toEqual({ label: "Dates", value: "10:00 to 12:00" });
    expect(labelColon("Time:10")).toEqual({ label: "Time", value: "10" });
  });

  it("is undefined with no colon, or nothing before it", () => {
    expect(labelColon("Just words")).toBeUndefined();
    expect(labelColon(": Dates")).toBeUndefined();
  });
});

describe("boldLabel", () => {
  it("is a line's opening bold words, with a colon just after them, and the rest", () => {
    expect(boldLabel({ text: "Updated: today", lead: "Updated", item: false })).toEqual({ label: "Updated:", rest: "today" });
    expect(boldLabel({ text: "Logs what the server keeps", lead: "Logs", item: true })).toEqual({ label: "Logs", rest: "what the server keeps" });
  });

  it("is undefined for a line with no bold opening, bold all through, or nothing after its label", () => {
    expect(boldLabel({ text: "Plain", item: false })).toBeUndefined();
    expect(boldLabel({ text: "All bold", lead: "All bold", item: false })).toBeUndefined();
    expect(boldLabel({ text: "Label:", lead: "Label", item: false })).toBeUndefined();
  });
});

describe("startsWithLabel", () => {
  it("knows a line by a label it opens with, whatever its case and apostrophes, the longest first", () => {
    expect(startsWithLabel("analytics cookies (optional) are off", ["Analytics", "Analytics Cookies"])).toEqual({ name: "Analytics Cookies", rest: "(optional) are off" });
    expect(startsWithLabel("Season’s cookie: kept", ["Season's cookie"])).toEqual({ name: "Season's cookie", rest: "kept" });
  });

  it("needs the label to end at a word, and its colon when the label ends with one", () => {
    expect(startsWithLabel("Analyticsless", ["Analytics"])).toBeUndefined();
    expect(startsWithLabel("Note here", ["Note:"])).toBeUndefined();
  });
});

describe("splitLabel", () => {
  it("splits at the first colon and space, trimming both halves", () => {
    expect(splitLabel(" Design: Figma: and more ")).toEqual(["Design", "Figma: and more"]);
  });

  it("keeps everything before with no colon and space", () => {
    expect(splitLabel(" Design ")).toEqual(["Design", ""]);
    expect(splitLabel("Time:10")).toEqual(["Time:10", ""]);
  });
});

describe("writing a labelled line", () => {
  it("writes `Label: value`, as a paragraph for a field", () => {
    expect(labelLine("Design", "Figma")).toBe("Design: Figma");
    expect(fieldLine("Dates", "2021 to 2026")).toEqual({
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ type: "text", text: { content: "Dates: 2021 to 2026" } }] },
    });
  });

  it("is read back as written, by each reader", () => {
    expect(labelColon(labelLine("Dates", "10:00 to 12:00"))).toEqual({ label: "Dates", value: "10:00 to 12:00" });
    expect(splitLabel(labelLine("Design", "Figma: and more"))).toEqual(["Design", "Figma: and more"]);
  });
});

describe("fieldSet", () => {
  const JOB = fieldSet({ org: ["Organisation", "Company"], dates: ["Dates"] });

  it("reads a field's line by any of its labels, whatever the case, value trimmed", () => {
    expect(JOB.read("Organisation:  Denot ")).toEqual(["org", "Denot"]);
    expect(JOB.read("company: Acme")).toEqual(["org", "Acme"]);
    expect(JOB.read("DATES: 10:00 to 12:00")).toEqual(["dates", "10:00 to 12:00"]);
    expect(JOB.read("Dates’: 2026")).toBeUndefined();
  });

  it("is undefined for an unknown label, no colon, a line that opens with one, or a label an object already has", () => {
    expect(JOB.read("Client: Google")).toBeUndefined();
    expect(JOB.read("Just words")).toBeUndefined();
    expect(JOB.read(": Dates")).toBeUndefined();
    expect(JOB.read("constructor: x")).toBeUndefined();
  });

  it("writes a field with its first label, which it reads back", () => {
    const line = JOB.line("org", "Denot");
    expect(plainText(richTextOf(line))).toBe("Organisation: Denot");
    expect(JOB.read(plainText(richTextOf(line)))).toEqual(["org", "Denot"]);
  });

});
