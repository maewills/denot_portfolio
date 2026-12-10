/**
 * An Art row's page body read as its chapter's paragraphs and film
 * (./art-body.ts): what counts as a paragraph, what is a film, and what is
 * left out.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, filmOf, paragraphsOf, readArtBody } from "./art-body";

let n = 0;
const block = (type: string, text: string, children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
/** A block that is not words of its own: a video, a bookmark, an embed. */
const media = (type: string, payload: Record<string, unknown>): ReadBlock => ({ id: `b${++n}`, type, [type]: payload }) as unknown as ReadBlock;
const caption = (text: string) => [{ plain_text: text }];
/** Its paragraphs alone. */
const paragraphs = (blocks: ReadBlock[]) => readArtBody(blocks).paragraphs;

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
    expect(paragraphs([p("First."), block("bulleted_list_item", "Second."), block("numbered_list_item", "Third."), block("quote", "Fourth."), block("callout", "Fifth.")])).toEqual([
      "First.",
      "Second.",
      "Third.",
      "Fourth.",
      "Fifth.",
    ]);
  });

  it("leaves out her headings and anything that is not words", () => {
    const body = paragraphs([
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
    expect(paragraphs([block("heading_3", "More", [p("Inside the toggle."), block("heading_3", "Deeper", [p("And deeper.")])])])).toEqual(["Inside the toggle.", "And deeper."]);
  });

  it("parts one block typed as two paragraphs", () => {
    expect(paragraphs([p("Some of her art can be taken home.\n\nEach print is signed.")])).toEqual(["Some of her art can be taken home.", "Each print is signed."]);
  });

  it("says nothing for an empty page, or one of headings alone", () => {
    expect(artSaysAnything(readArtBody([]))).toBe(false);
    expect(artSaysAnything(readArtBody([block("heading_2", "Notes")]))).toBe(false);
    expect(artSaysAnything(readArtBody([p("Words.")]))).toBe(true);
    // a film alone is something to show
    expect(artSaysAnything(readArtBody([media("video", { source: "external", external: "https://youtu.be/Ezxu8pwoMFk" })]))).toBe(true);
  });
});

describe("the film on an Art row's page", () => {
  const FILM = "https://www.youtube.com/watch?v=Ezxu8pwoMFk";

  it("is a YouTube or Vimeo film pasted as a video, with its caption", () => {
    const body = readArtBody([p("Films for rest."), media("video", { source: "external", external: ` ${FILM} `, caption: caption("Serendipity Stream \u2014 396 Hz") }), p("After it.")]);
    expect(body).toEqual({ paragraphs: ["Films for rest.", "After it."], film: { url: FILM, caption: "Serendipity Stream, 396 Hz" } });
    expect(readArtBody([media("video", { source: "external", external: "https://vimeo.com/76979871" })]).film).toEqual({ url: "https://vimeo.com/76979871" });
  });

  it("is a film pasted as a bookmark, an embed or a preview, or left as a line of its own", () => {
    for (const type of ["bookmark", "embed", "link_preview"]) {
      expect(filmOf(media(type, { url: FILM, caption: caption("A film") })), type).toEqual({ url: FILM, caption: "A film" });
    }
    expect(filmOf(p("https://youtu.be/Ezxu8pwoMFk"))).toEqual({ url: "https://youtu.be/Ezxu8pwoMFk" });
    // a line with words around the address is a paragraph
    const words = readArtBody([p(`Watch ${FILM} tonight.`)]);
    expect(words).toEqual({ paragraphs: [`Watch ${FILM} tonight.`] });
  });

  it("is never a video uploaded to Notion, nor an address that is not a film", () => {
    expect(filmOf(media("video", { source: "file", external: null, caption: caption("Uploaded") }))).toBeUndefined();
    for (const url of ["https://www.youtube.com/@hiraesu.cafe.dreamwave", "https://www.etsy.com/shop/ilfuoco", "javascript:alert(1)", ""]) {
      expect(filmOf(media("bookmark", { url })), url).toBeUndefined();
    }
    // the channel's address on a line of its own is a paragraph, not a film
    expect(readArtBody([p("https://www.youtube.com/@hiraesu.cafe.dreamwave")])).toEqual({ paragraphs: ["https://www.youtube.com/@hiraesu.cafe.dreamwave"] });
  });

  it("is the first film on the page, a toggle heading's included; the rest are left out", () => {
    const body = readArtBody([block("heading_3", "Films", [media("bookmark", { url: FILM })]), media("video", { source: "external", external: "https://vimeo.com/76979871" })]);
    expect(body).toEqual({ paragraphs: [], film: { url: FILM } });
  });
});
