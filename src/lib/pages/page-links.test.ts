import { describe, expect, it } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import { BIO_LINKS } from "@/lib/site/links";
import type { NewBlock } from "./body-blocks";
import type { PageBody, PageSection } from "./page-outline";
import { LINKS_PAGE } from "./page-links";

const section = (name: string, lines: [string, boolean][] = []): PageSection => ({ name, lines: lines.map(([text, item]) => ({ text, item })), entries: [] });
const body = (opening: [string, boolean][], ...sections: PageSection[]): PageBody => ({ opening: section("", opening), sections });
const textOf = (b: NewBlock) => (b[b.type] as { rich_text: { text: { content: string } }[] }).rich_text.map((r) => r.text.content).join("");

describe("LINKS_PAGE.words", () => {
  it("reads each list item as a button, matched to the site's by its label", () => {
    const { slots } = LINKS_PAGE.words(body([["My CV: Updated this month", true]]), {});
    expect(slots).toEqual({ "links.item.2.label": "My CV", "links.item.2.note": "Updated this month" });
  });

  it("reads buttons under a Links heading too, after the opening's", () => {
    const { slots } = LINKS_PAGE.words(body([["See my work: Opening", true]], section("Buttons", [["about me: Who I am", true]])), {});
    expect(slots["links.item.1.note"]).toBe("Opening");
    expect(slots["links.item.3.label"]).toBe("about me");
    expect(slots["links.item.3.note"]).toBe("Who I am");
  });

  it("takes paragraphs as notes to herself, never buttons", () => {
    expect(LINKS_PAGE.words(body([["My CV: a note", false]]), {}).slots).toEqual({});
  });

  it("takes a button no name matches for the one at its place, renamed", () => {
    const { slots } = LINKS_PAGE.words(body([["Portfolio: Everything", true]]), {});
    expect(slots).toEqual({ "links.item.1.label": "Portfolio", "links.item.1.note": "Everything" });
  });

  it("matches a button by its Site Copy label, leaving out one whose place that takes", () => {
    const { slots } = LINKS_PAGE.words(body([["Other: x", true], ["Résumé: PDF too", true]]), { "links.item.2.label": "Résumé" });
    expect(slots["links.item.2.note"]).toBe("PDF too");
    expect(slots["links.item.1.label"]).toBe("Other");
    const moved = LINKS_PAGE.words(body([["Résumé: PDF too", true], ["Other: x", true]]), { "links.item.2.label": "Résumé" }).slots;
    expect(moved["links.item.2.label"]).toBe("Résumé");
    expect(Object.values(moved)).not.toContain("Other");
  });

  it("leaves a note slot empty when the line has no note, and gives no lists", () => {
    const words = LINKS_PAGE.words(body([["My CV", true]]), {});
    expect(words.slots).toEqual({ "links.item.2.label": "My CV" });
    expect(words.lists).toEqual({});
  });

  it("ignores buttons under a heading it does not know", () => {
    expect(LINKS_PAGE.words(body([], section("Other things", [["My CV: x", true]])), {}).slots).toEqual({});
  });
});

describe("LINKS_PAGE.blocks", () => {
  it("writes one bullet per button, `label: note`, in the site's order", () => {
    const blocks = LINKS_PAGE.blocks(makeT(resolveCopy({}, LINKS_PAGE.slots)));
    expect(blocks).toHaveLength(BIO_LINKS.length);
    expect(blocks.every((b) => b.type === "bulleted_list_item")).toBe(true);
    expect(textOf(blocks[1])).toBe("My CV: Experience, skills and education");
  });

  it("writes Site Copy's words, and they read back to the same slots", () => {
    const copy = { "links.item.2.note": "Reworded" };
    const blocks = LINKS_PAGE.blocks(makeT(resolveCopy(copy, LINKS_PAGE.slots)));
    expect(textOf(blocks[1])).toBe("My CV: Reworded");
    const lines = blocks.map((b): [string, boolean] => [textOf(b), true]);
    expect(LINKS_PAGE.words(body(lines), copy).slots["links.item.2.note"]).toBe("Reworded");
  });

  it("is read from the links slots", () => {
    expect(LINKS_PAGE.slots).toEqual(["links."]);
  });
});
