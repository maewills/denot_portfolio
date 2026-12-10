/**
 * An Art row's page body read as its chapter's paragraphs and film
 * (./art-body.ts): what counts as a paragraph, what is a film, and what is
 * left out.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, filmOf, paragraphsOf, readArtBody, readArtLines } from "./art-body";

let n = 0;
const block = (type: string, text: string, children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
/** A block that is not words of its own: a video, a bookmark, an embed. */
const media = (type: string, payload: Record<string, unknown>): ReadBlock => ({ id: `b${++n}`, type, [type]: payload }) as unknown as ReadBlock;
const caption = (text: string) => [{ plain_text: text }];
/** Its paragraphs' words alone. */
const paragraphs = (blocks: ReadBlock[]) => readArtBody(blocks).lines.map((line) => line.text);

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
    expect(body).toEqual({ lines: [{ text: "Films for rest." }, { text: "After it." }], film: { url: FILM, caption: "Serendipity Stream, 396 Hz" } });
    expect(readArtBody([media("video", { source: "external", external: "https://vimeo.com/76979871" })]).film).toEqual({ url: "https://vimeo.com/76979871" });
  });

  it("is a film pasted as a bookmark, an embed or a preview", () => {
    for (const type of ["bookmark", "embed", "link_preview"]) {
      expect(filmOf(media(type, { url: FILM, caption: caption("A film") })), type).toEqual({ url: FILM, caption: "A film" });
    }
  });

  it("is never a line of words, a film's address typed or linked included: that is a paragraph, as any link is", () => {
    expect(filmOf(p("https://youtu.be/Ezxu8pwoMFk"))).toBeUndefined();
    expect(readArtBody([p("https://youtu.be/Ezxu8pwoMFk")])).toEqual({ lines: [{ text: "https://youtu.be/Ezxu8pwoMFk" }] });
    expect(readArtBody([p(`Watch ${FILM} tonight.`)])).toEqual({ lines: [{ text: `Watch ${FILM} tonight.` }] });
    // a film's name linked to it is a link on the page, as a track's is
    const linked = { id: "l1", type: "paragraph", paragraph: { rich_text: [{ plain_text: "Serendipity Stream", href: FILM }] } } as unknown as ReadBlock;
    expect(readArtBody([linked])).toEqual({ lines: [{ text: "Serendipity Stream", href: FILM }] });
  });

  it("is never a video uploaded to Notion, nor an address that is not a film", () => {
    expect(filmOf(media("video", { source: "file", external: null, caption: caption("Uploaded") }))).toBeUndefined();
    for (const url of ["https://www.youtube.com/@hiraesu.cafe.dreamwave", "https://www.etsy.com/shop/ilfuoco", "javascript:alert(1)", ""]) {
      expect(filmOf(media("bookmark", { url })), url).toBeUndefined();
    }
    // the channel's address on a line of its own is a paragraph, not a film
    expect(readArtBody([p("https://www.youtube.com/@hiraesu.cafe.dreamwave")])).toEqual({ lines: [{ text: "https://www.youtube.com/@hiraesu.cafe.dreamwave" }] });
  });

  it("is the first film on the page, a toggle heading's included; the rest are left out", () => {
    const body = readArtBody([block("heading_3", "Films", [media("bookmark", { url: FILM })]), media("video", { source: "external", external: "https://vimeo.com/76979871" })]);
    expect(body).toEqual({ lines: [], film: { url: FILM } });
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

  it("are readArtBody's lines, a film beside them or not", () => {
    const blocks = [block("heading_2", "Tracks"), runs({ plain_text: "A drum", href: TRACK }), p("And a line."), media("bookmark", { url: "https://youtu.be/Ezxu8pwoMFk" })];
    expect(readArtBody(blocks)).toEqual({ lines: readArtLines(blocks), film: { url: "https://youtu.be/Ezxu8pwoMFk" } });
    expect(readArtLines(blocks)).toEqual([{ text: "A drum", href: TRACK }, { text: "And a line." }]);
  });
});
