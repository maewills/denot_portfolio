/**
 * An Art row's page body read as its chapter's paragraphs (./art-body.ts):
 * what counts as a paragraph, and what is left out.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, paragraphsOf, readArtBody, readArtLines } from "./art-body";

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

describe("readArtLines", () => {
  const TRACK = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
  const runs = (...parts: { plain_text: string; href?: string | null; text?: { content?: string; link?: { url?: string } | null } }[]): ReadBlock =>
    ({ id: `r${++n}`, type: "paragraph", paragraph: { rich_text: parts } }) as unknown as ReadBlock;

  it("keeps the address of a paragraph that is one link from end to end, as a track's name is", () => {
    expect(readArtLines([runs({ plain_text: "Tonight's a drum, by Birdie Jung", href: TRACK })])).toEqual([{ text: "Tonight's a drum, by Birdie Jung", href: TRACK }]);
    // the link in runs of different weight, with a space after it, is still one link
    expect(readArtLines([runs({ plain_text: "Tonight's ", href: TRACK }, { plain_text: "a drum", href: TRACK }, { plain_text: " " })])).toEqual([{ text: "Tonight's a drum", href: TRACK }]);
    // as the API gives a link when it has no href beside it
    expect(readArtLines([runs({ plain_text: "A drum", text: { content: "A drum", link: { url: TRACK } } })])).toEqual([{ text: "A drum", href: TRACK }]);
  });

  it("says a link pasted as a mention by the linked page's title, as Notion shows it, and keeps its address", () => {
    const mention = { type: "mention", plain_text: TRACK, href: TRACK, mention: { type: "link_mention", link_mention: { href: TRACK, title: "Tonight's a drum, by Birdie Jung" } } };
    expect(readArtLines([{ id: "m1", type: "paragraph", paragraph: { rich_text: [mention] } } as unknown as ReadBlock])).toEqual([{ text: "Tonight's a drum, by Birdie Jung", href: TRACK }]);
    // a mention with no title keeps the address as its words
    const bare = { ...mention, mention: { type: "link_mention", link_mention: { href: TRACK } } };
    expect(readArtLines([{ id: "m2", type: "paragraph", paragraph: { rich_text: [bare] } } as unknown as ReadBlock])).toEqual([{ text: TRACK, href: TRACK }]);
  });

  it("gives a line with words outside the link, or with two links, its words alone", () => {
    expect(readArtLines([runs({ plain_text: "Listen to " }, { plain_text: "Tonight's a drum", href: TRACK })])).toEqual([{ text: "Listen to Tonight's a drum" }]);
    expect(readArtLines([runs({ plain_text: "One", href: TRACK }, { plain_text: " two", href: "https://example.com/two" })])).toEqual([{ text: "One two" }]);
    expect(readArtLines([p("No link at all.")])).toEqual([{ text: "No link at all." }]);
  });

  it("takes a link to the web over https only", () => {
    for (const slip of ["http://jungrdryas.bandcamp.com/track/x", "javascript:alert(1)", "mailto:someone@example.com", "/about", "#top", ""]) {
      expect(readArtLines([runs({ plain_text: "A track", href: slip })]), slip).toEqual([{ text: "A track" }]);
    }
  });

  it("gives a block parted into two paragraphs their words alone", () => {
    expect(readArtLines([runs({ plain_text: "One.\n\nTwo.", href: TRACK })])).toEqual([{ text: "One." }, { text: "Two." }]);
  });

  it("says what readArtBody says, word for word", () => {
    const blocks = [block("heading_2", "Tracks"), runs({ plain_text: "A drum", href: TRACK }), p("And a line.")];
    expect(readArtLines(blocks).map((line) => line.text)).toEqual(readArtBody(blocks));
  });
});
