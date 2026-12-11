/**
 * The block primitives a Work row's body and a Page row's both read
 * (./body-blocks.ts), and the blocks a page's words are written as.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import type { RichRun } from "@/lib/notion/types";
import { block, headingLevel, ITEMS, LINES, p, plainOf, splitBold, wordsOf } from "./body-blocks";
import { readPageBody } from "./page-body";
import { readWorkBody } from "./work-body";
import { richTextOf } from "@/lib/notion/payloads";
import { plainText } from "@/lib/notion/properties";

const run = (text: string, bold = false): RichRun => ({ type: "text", plain_text: text, ...(bold ? { annotations: { bold: true } } : {}) }) as RichRun;
const read = (type: string, ...runs: RichRun[]): ReadBlock => ({ id: type, type, [type]: { rich_text: runs } });

describe("a block's words", () => {
  it("are its runs joined: Notion's plain_text, or a written block's text", () => {
    expect(plainText([run("One "), run(" two")])).toBe("One  two");
    expect(plainText(richTextOf(p("Written to be sent")))).toBe("Written to be sent");
  });

  it("are plain: spaces collapsed, ends trimmed, no em dashes", () => {
    expect(plainOf([run("  A \n line\u2014with a dash ")])).not.toMatch(/\s{2}|\u2014/);
    expect(wordsOf(read("paragraph", run(" Hello "), run(" world ")))).toBe("Hello world");
  });

  it("are none for a block with no rich text", () => {
    expect(richTextOf({ type: "divider", divider: {} })).toEqual([]);
    expect(wordsOf({ type: "image" })).toBe("");
  });
});

describe("splitBold", () => {
  it("splits runs where their opening bold ends", () => {
    const runs = [run("234", true), run(" more", true), run(" people came")];
    expect(splitBold(runs)).toEqual({ bold: runs.slice(0, 2), rest: runs.slice(2) });
  });

  it("keeps all of a line bold all through as its bold, and none of a line that opens plain", () => {
    const bold = [run("All", true), run(" bold", true)];
    expect(splitBold(bold)).toEqual({ bold, rest: [] });
    const plain = [run("Plain "), run("then bold", true)];
    expect(splitBold(plain)).toEqual({ bold: [], rest: plain });
  });
});

describe("the kinds of block", () => {
  it("know a heading by its level, lines and list items by their type", () => {
    expect(["heading_1", "heading_2", "heading_3", "paragraph"].map((type) => headingLevel({ type }))).toEqual([1, 2, 3, undefined]);
    expect([...LINES]).toEqual(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout"]);
    expect([...ITEMS].every((type) => LINES.has(type))).toBe(true);
  });

  it("read the same words in a Work row's body and a Page row's", () => {
    const line = read("bulleted_list_item", run("  A  line\u2014 "), run("with runs "));
    const work = readWorkBody([read("heading_2", run("The problem")), line]);
    const page = readPageBody([read("heading_2", run("The problem")), line]);
    expect(work.parts.problem).toEqual([page.sections[0].lines[0].text]);
  });
});

describe("block", () => {
  it("writes runs Notion takes: at most 2000 characters each, bold where asked", () => {
    const written = block("paragraph", [{ text: "Label", bold: true }, { text: "x".repeat(2001) }]);
    const runs = (written.paragraph as { rich_text: { text: { content: string }; annotations?: unknown }[] }).rich_text;
    expect(runs.map((each) => each.text.content.length)).toEqual([5, 2000, 1]);
    expect(runs[0].annotations).toEqual({ bold: true });
    expect(runs[1].annotations).toBeUndefined();
  });
});
