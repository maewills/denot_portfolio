/**
 * An Art row's page body read as its chapter's paragraphs (./art-body.ts):
 * what counts as a paragraph, and what is left out.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, paragraphsOf, readArtBody } from "./art-body";

let n = 0;
const block = (type: string, text: string, children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);

describe("paragraphsOf", () => {
  it("parts words at a blank line, as Etsy's one block of two paragraphs is typed", () => {
    expect(paragraphsOf("Hand-drawn patterns.\n\nMade to order.")).toEqual(["Hand-drawn patterns.", "Made to order."]);
    // a blank line of spaces, and Windows line ends, part it too
    expect(paragraphsOf("One.\r\n \t\r\nTwo.")).toEqual(["One.", "Two."]);
  });

  it("keeps a single line break inside a paragraph, as a space", () => {
    expect(paragraphsOf("One line\nand the next.")).toEqual(["One line and the next."]);
  });

  it("drops empty paragraphs and em dashes", () => {
    expect(paragraphsOf("\n\n  \n\nA meadow \u2014 at the edge.\n\n\n\n")).toEqual(["A meadow, at the edge."]);
    expect(paragraphsOf("")).toEqual([]);
  });
});

describe("readArtBody", () => {
  it("reads each paragraph, list item, quote and callout as a paragraph, in the page's order", () => {
    expect(readArtBody([p("First."), block("bulleted_list_item", "Second."), block("numbered_list_item", "Third."), block("quote", "Fourth."), block("callout", "Fifth.")])).toEqual([
      "First.",
      "Second.",
      "Third.",
      "Fourth.",
      "Fifth.",
    ]);
  });

  it("leaves out her headings and anything that is not words", () => {
    const body = readArtBody([
      block("heading_2", "The drawings"),
      p("Under the heading."),
      { id: "d1", type: "divider", divider: {} } as unknown as ReadBlock,
      { id: "i1", type: "image", image: { caption: [{ plain_text: "A caption" }] } } as unknown as ReadBlock,
      p(""),
      p("After the picture."),
    ]);
    expect(body).toEqual(["Under the heading.", "After the picture."]);
  });

  it("reads what a toggle heading holds, not the heading", () => {
    expect(readArtBody([block("heading_3", "More", [p("Inside the toggle."), block("heading_3", "Deeper", [p("And deeper.")])])])).toEqual(["Inside the toggle.", "And deeper."]);
  });

  it("parts one block typed as two paragraphs", () => {
    expect(readArtBody([p("Some of her art can be taken home.\n\nEach print is signed.")])).toEqual(["Some of her art can be taken home.", "Each print is signed."]);
  });

  it("says nothing for an empty page, or one of headings alone", () => {
    expect(artSaysAnything(readArtBody([]))).toBe(false);
    expect(artSaysAnything(readArtBody([block("heading_2", "Notes")]))).toBe(false);
    expect(artSaysAnything(readArtBody([p("Words.")]))).toBe(true);
  });
});
