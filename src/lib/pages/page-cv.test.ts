import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import { CV_PAGE, datesOf } from "./page-cv";
import type { NewBlock } from "./body-blocks";
import type { PageBody, PageEntry, PageLine, PageSection } from "./page-outline";

const line = (text: string, item = false): PageLine => ({ text, item });
const entry = (name: string, ...lines: string[]): PageEntry => ({ name, lines: lines.map((text) => line(text)) });
const section = (name: string, lines: PageLine[] = [], entries: PageEntry[] = []): PageSection => ({ name, lines, entries });
const body = (opening: PageLine[], ...sections: PageSection[]): PageBody => ({ opening: section("", opening), sections });
const read = (b: PageBody) => CV_PAGE.words(b, {});
const textOf = (b: NewBlock) => (b[b.type] as { rich_text: { text: { content: string } }[] }).rich_text.map((r) => r.text.content).join("");
const code = (key: string) => (DEFAULT_COPY as Record<string, string>)[key];

describe("datesOf", () => {
  it("reads two ends joined by words, an en dash, a comma or a hyphen", () => {
    expect(datesOf("2021 to 2026")).toEqual({ from: "2021", to: "2026" });
    expect(datesOf("2026 until present")).toEqual({ from: "2026", to: "present" });
    expect(datesOf("2019–2021")).toEqual({ from: "2019", to: "2021" });
    expect(datesOf("2019, 2021")).toEqual({ from: "2019", to: "2021" });
    expect(datesOf("May 2019 - June 2021")).toEqual({ from: "May 2019", to: "June 2021" });
    expect(datesOf("2019-2021")).toEqual({ from: "2019", to: "2021" });
  });

  it("takes one value alone as when it began, and nothing as nothing", () => {
    expect(datesOf(" 2024 ")).toEqual({ from: "2024" });
    expect(datesOf("   ")).toEqual({});
  });
});

describe("CV_PAGE.words", () => {
  it("reads the opening and Profile lines as the whole intro", () => {
    const { slots, lists } = read(body([line("Hello.")], section("Profile", [line("More.")])));
    expect(lists["cv.intro"]).toBe(2);
    expect([slots["cv.intro.1"], slots["cv.intro.2"]]).toEqual(["Hello.", "More."]);
  });

  it("reads What I do's list items as the list and its paragraphs as the range", () => {
    const { slots, lists } = read(body([], section("Services", [line("Design", true), line("Wide range."), line("Research", true), line("Deep too.")])));
    expect(lists["cv.do"]).toBe(2);
    expect(slots["cv.do.2"]).toBe("Research");
    expect(slots["cv.range"]).toBe("Wide range.\n\nDeep too.");
  });

  it("matches a piece of work by name and reads its summary", () => {
    const { slots } = read(body([], section("Projects", [], [entry(code("cv.work.1.name"), "New summary.")])));
    expect(slots["cv.work.1.summary"]).toBe("New summary.");
  });

  it("reads each job's fields by their labels, its other lines its summary, and the whole list", () => {
    const { slots, lists } = read(
      body([], section("Experience", [], [entry("Designer", "Company: Acme", "Client: Google", "Years: 2021 to 2023", "Did things."), entry("Intern", "Dates: 2019")])),
    );
    expect(lists["cv.job"]).toBe(2);
    expect(slots["cv.job.1.title"]).toBe("Designer");
    expect(slots["cv.job.1.organisation"]).toBe("Acme");
    expect(slots["cv.job.1.client"]).toBe("Google");
    expect([slots["cv.job.1.from"], slots["cv.job.1.to"]]).toEqual(["2021", "2023"]);
    expect(slots["cv.job.1.summary.1"]).toBe("Did things.");
    expect(slots["cv.job.2.from"]).toBe("2019");
    expect(slots["cv.job.2.to"]).toBeUndefined();
  });

  it("blanks a job's client when the body names none, so another job's never shows", () => {
    expect(read(body([], section("Experience", [], [entry("Designer")]))).slots["cv.job.1.client"]).toBe("");
  });

  it("reads an Earlier entry as the earlier career, never as a job", () => {
    const { slots, lists } = read(body([], section("Experience", [], [entry("Before that", "Ballet."), entry("Designer")])));
    expect(slots["cv.earlier"]).toBe("Ballet.");
    expect(lists["cv.job"]).toBe(1);
    expect(slots["cv.job.1.title"]).toBe("Designer");
  });

  it("reads each skills line as area and detail, the whole list", () => {
    const { slots, lists } = read(body([], section("Skills & tools", [line("Design: Figma", true), line("Writing", true)])));
    expect(lists["cv.skill"]).toBe(2);
    expect(slots["cv.skill.1.area"]).toBe("Design");
    expect(slots["cv.skill.1.detail"]).toBe("Figma");
    expect(slots["cv.skill.2.area"]).toBe("Writing");
    expect(slots["cv.skill.2.detail"]).toBeUndefined();
  });

  it("reads each named award with its school and place; a place it does not name is blank", () => {
    const { slots, lists } = read(body([], section("Qualifications", [], [entry("MSc", "University: LSBF", "Where: London"), entry("BA", "School: Elsewhere"), entry("", "ignored")])));
    expect(lists["cv.education"]).toBe(2);
    expect(slots["cv.education.1.school"]).toBe("LSBF");
    expect(slots["cv.education.1.place"]).toBe("London");
    expect(slots["cv.education.2.place"]).toBe("");
  });

  it("reads a last unknown heading after the CV's parts as the closing", () => {
    const { slots } = read(body([], section("Education"), section("Say hello", [line("Write."), line("Soon.")])));
    expect(slots["cv.closing.heading"]).toBe("Say hello");
    expect(slots["cv.closing.body"]).toBe("Write.\n\nSoon.");
  });

  it("leaves every slot and list as it was for an empty body", () => {
    expect(read(body([]))).toEqual({ slots: {}, lists: {}, edited: {} });
  });
});

describe("CV_PAGE.blocks", () => {
  const blocks = CV_PAGE.blocks(makeT(resolveCopy({}, CV_PAGE.slots)));
  const texts = blocks.map(textOf);

  it("writes each job with its fields, Dates joined with `to`", () => {
    const at = texts.indexOf(code("cv.job.1.title"));
    expect(blocks[at].type).toBe("heading_3");
    expect(texts[at + 1]).toBe(`Organisation: ${code("cv.job.1.organisation")}`);
    expect(texts.slice(at + 1, at + 4)).toContain(`Dates: ${code("cv.job.1.from")} to ${code("cv.job.1.to")}`);
  });

  it("writes the earlier career under an Earlier entry, and the closing as the last part", () => {
    const earlier = texts.indexOf("Earlier");
    expect(blocks[earlier].type).toBe("heading_3");
    expect(texts[earlier + 1]).toBe(code("cv.earlier"));
    expect(texts.slice(-2)).toEqual([code("cv.closing.heading"), code("cv.closing.body")]);
  });

  it("writes skills as `Area: detail` bullets after What I do's", () => {
    expect(texts).toContain(`${code("cv.skill.1.area")}: ${code("cv.skill.1.detail")}`);
    expect(blocks.filter((b) => b.type === "bulleted_list_item").map(textOf)).toContain(code("cv.do.1"));
  });

  it("writes Site Copy's part names", () => {
    const named = CV_PAGE.blocks(makeT(resolveCopy({ "cv.ui.heading.skills": "Toolbox" }, CV_PAGE.slots)));
    expect(named.filter((b) => b.type === "heading_2").map(textOf)).toContain("Toolbox");
  });
});
