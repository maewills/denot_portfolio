// @vitest-environment node
import { describe, expect, it } from "vitest";

import { calmBlock, calmDashes, calmProperty, calmRow, calmRuns } from "./dashes";
import type { NotionRow, RichRun } from "./types";

/** The dashes, written as escapes so this file holds none (no-em-dash.test). */
const EM = "\u2014";
const BAR = "\u2015";
const EN = "\u2013";

const run = (text: string, extra: Partial<RichRun> = {}): RichRun => ({ type: "text", plain_text: text, text: { content: text }, ...extra });
const texts = (runs: RichRun[]) => runs.map((r) => r.plain_text);

describe("calmDashes", () => {
  it.each([
    [`work ${EM} and play`, "work, and play"],
    [`work${EM}and play`, "work, and play"],
    [`one ${EM} two ${EM} three`, "one, two, three"],
    [`a ${BAR} b`, "a, b"],
    [`a ${EN} b`, "a, b"],
    [`Denot ${EM} AppCraft`, "Denot, AppCraft"],
    [`a ${EM}${EM} b`, "a, b"],
    [`a\u00a0${EM}\u00a0b`, "a, b"],
  ])("makes a dash between words a comma: %s", (input, output) => {
    expect(calmDashes(input)).toBe(output);
  });

  it.each([
    [`${EM} Doctor Who`, "Doctor Who"],
    [`Wait for it ${EM}`, "Wait for it"],
    [`line one\n${EM} quoted\nend ${EM}\nnext`, "line one\nquoted\nend\nnext"],
    [`so, ${EM} then`, "so, then"],
    [`then ${EM}.`, "then."],
    [`("${EM} aside")`, '("aside")'],
    [`(${EM}aside)`, "(aside)"],
    [`aside ${EM})`, "aside)"],
  ])("drops a dash where a comma would sit badly: %s", (input, output) => {
    expect(calmDashes(input)).toBe(output);
  });

  it("keeps an en dash in a range, and leaves text with no dash as it is", () => {
    expect(calmDashes(`2019${EN}2024`)).toBe(`2019${EN}2024`);
    expect(calmDashes(`pp. 4${EN}9`)).toBe(`pp. 4${EN}9`);
    const plain = "no dashes, here";
    expect(calmDashes(plain)).toBe(plain);
    expect(calmDashes("a - b")).toBe("a - b");
  });
});

describe("calmRuns", () => {
  it("reads across runs: the comma goes where the dash was, spaces from both sides go", () => {
    const out = calmRuns([run("Bold "), run(`${EM} `, { annotations: { bold: true } }), run("and on")]);
    expect(texts(out)).toEqual(["Bold", ", ", "and on"]);
    expect(out[1].text?.content).toBe(", ");
    expect(out[1].annotations?.bold).toBe(true);
  });

  it("sees a line start or end in the runs beside a dash", () => {
    expect(texts(calmRuns([run("Line one\n"), run(`${EM} Doctor Who`)]))).toEqual(["Line one\n", "Doctor Who"]);
    expect(texts(calmRuns([run("Last word "), run(EM)]))).toEqual(["Last word"]);
  });

  it("drops a run left empty, and keeps links and mentions", () => {
    const out = calmRuns([run("a "), run(EM), run(" b", { href: "https://denot.app" })]);
    expect(texts(out)).toEqual(["a", ", ", "b"]);
    expect(out[2].href).toBe("https://denot.app");
    const mention: RichRun = { type: "mention", plain_text: `Notes ${EM} one`, mention: { type: "page" } };
    const [calmed] = calmRuns([mention]);
    expect(calmed.plain_text).toBe("Notes, one");
    expect(calmed.mention).toEqual({ type: "page" });
    expect(calmed.text).toBeUndefined();
  });

  it("keeps code and equations as written; a dash beside one still becomes a comma", () => {
    const code = run(`x ${EM} y`, { annotations: { code: true } });
    const equation: RichRun = { type: "equation", plain_text: `a${EM}b`, equation: { expression: `a${EM}b` } };
    const out = calmRuns([run(`see ${EM} `), code, run(` ${EM} `), equation]);
    expect(out[1]).toBe(code);
    expect(out[3]).toBe(equation);
    expect(texts(out)).toEqual(["see, ", `x ${EM} y`, ", ", `a${EM}b`]);
  });

  it("hands back the same runs when there is nothing to change", () => {
    const runs = [run("calm"), run(" words")];
    expect(calmRuns(runs)).toBe(runs);
  });
});

describe("calmProperty and calmRow", () => {
  it("calms titles, rich text and option names, and leaves the rest", () => {
    expect(calmProperty({ type: "title", title: [run(`Field Notes ${EM} Denot`)] }).title?.[0].plain_text).toBe("Field Notes, Denot");
    expect(calmProperty({ type: "rich_text", rich_text: [run(`a ${EM} b`)] }).rich_text?.[0].text?.content).toBe("a, b");
    expect(calmProperty({ type: "select", select: { name: `Craft ${EM} Code` } }).select?.name).toBe("Craft, Code");
    expect(calmProperty({ type: "status", status: { name: `Done ${EM} now` } }).status?.name).toBe("Done, now");
    expect(calmProperty({ type: "multi_select", multi_select: [{ name: `x ${EM} y` }, { name: "z" }] }).multi_select).toEqual([{ name: "x, y" }, { name: "z" }]);
    const link = { type: "url", url: `https://example.com/a${EM}b` };
    expect(calmProperty(link)).toBe(link);
  });

  it("calms every property of a row", () => {
    const row: NotionRow = {
      id: "r",
      properties: { Title: { type: "title", title: [run(`meta ${EM} title`)] }, Text: { type: "rich_text", rich_text: [run(`Hello ${EM} there`)] } },
    };
    const out = calmRow(row);
    expect(out.id).toBe("r");
    expect(out.properties?.Title?.title?.[0].plain_text).toBe("meta, title");
    expect(out.properties?.Text?.rich_text?.[0].plain_text).toBe("Hello, there");
    expect(row.properties?.Title?.title?.[0].plain_text).toBe(`meta ${EM} title`);
  });
});

describe("calmBlock", () => {
  it("calms a block's text and caption", () => {
    const para = calmBlock({ id: "p", type: "paragraph", paragraph: { rich_text: [run(`a ${EM} b`)], color: "default" } });
    expect(para.paragraph.rich_text[0].plain_text).toBe("a, b");
    expect(para.paragraph.color).toBe("default");
    const image = calmBlock({ id: "i", type: "image", image: { caption: [run(`Moon ${EM} rising`)], type: "file" } });
    expect(image.image.caption[0].plain_text).toBe("Moon, rising");
  });

  it("keeps a code block's code and an equation's expression, calming the code's caption", () => {
    const code = calmBlock({ id: "c", type: "code", code: { rich_text: [run(`a ${EM} b`)], caption: [run(`x ${EM} y`)], language: "js" } });
    expect(code.code.rich_text[0].plain_text).toBe(`a ${EM} b`);
    expect(code.code.caption[0].plain_text).toBe("x, y");
    const equation = { id: "e", type: "equation", equation: { expression: `a${EM}b` } };
    expect(calmBlock(equation)).toEqual(equation);
  });

  it("calms table cells and a child page's title", () => {
    const row = calmBlock({ id: "t", type: "table_row", table_row: { cells: [[run(`a ${EM} b`)], [run("c")]] } });
    expect(row.table_row.cells.map((cell: RichRun[]) => cell[0].plain_text)).toEqual(["a, b", "c"]);
    expect(calmBlock({ id: "p", type: "child_page", child_page: { title: `Old ${EM} page` } }).child_page.title).toBe("Old, page");
  });

  it("passes anything else through", () => {
    const divider = { id: "d", type: "divider", divider: {} };
    expect(calmBlock(divider)).toEqual(divider);
    expect(calmBlock({ id: "x" })).toEqual({ id: "x" });
  });
});
