/**
 * An Art row's page body read as its chapter's paragraphs (./art-body.ts):
 * what counts as a paragraph, and what is left out; and in a chapter with
 * tracks (Birdie Jung's), which lines are its tracks.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, paragraphsOf, readArtBody, trackOf } from "./art-body";

let n = 0;
const block = (type: string, text: string, children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const paragraphs = (blocks: ReadBlock[]) => readArtBody(blocks).paragraphs;

const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
const CON_SCIENCE = "https://jungrdryas.bandcamp.com/track/1015-con-science";
/** A run of words, linked or not. */
const run = (text: string, url?: string) => ({ type: "text", plain_text: text, href: url ?? null, text: { content: text, link: url ? { url } : null } });
/** A link pasted as a mention: Notion shows the page's title, its plain text the address. */
const mention = (url: string, title?: string) => ({ type: "mention", plain_text: url, href: url, mention: { type: "link_mention", link_mention: { href: url, ...(title ? { title } : {}) } } });
const line = (...runs: object[]): ReadBlock => ({ id: `b${++n}`, type: "paragraph", paragraph: { rich_text: runs } }) as unknown as ReadBlock;
const linkBlock = (type: "bookmark" | "embed" | "link_preview", url: string, caption = ""): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { url, caption: caption ? [{ plain_text: caption }] : [] } }) as unknown as ReadBlock;
const withTracks = (blocks: ReadBlock[]) => readArtBody(blocks, { tracks: true });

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
    expect(artSaysAnything(withTracks([line(run("Tonight\u2019s a drum", DRUM))]))).toBe(true);
  });
});

describe("an Art row's page in a chapter with tracks", () => {
  it("hangs each line that is only a link to a track, as Birdie Jung's page has them, its words the caption, in the page's order", () => {
    const body = withTracks([
      line(run("1015 Con Science, by Birdie Jung", CON_SCIENCE)),
      p("Recorded at home, at night."),
      line(run("Tonight\u2019s a drum, by Birdie Jung", DRUM)),
      p(""),
    ]);
    expect(body).toEqual({
      paragraphs: ["Recorded at home, at night."],
      tracks: [
        { url: CON_SCIENCE, words: "1015 Con Science, by Birdie Jung" },
        { url: DRUM, words: "Tonight\u2019s a drum, by Birdie Jung" },
      ],
    });
  });

  it("reads a link pasted as a mention by the title Notion shows, and one with no title as having no words", () => {
    expect(withTracks([line(mention(`${DRUM}?from=embed`, "Tonight\u2019s a drum, by Birdie Jung"))]).tracks).toEqual([{ url: DRUM, words: "Tonight\u2019s a drum, by Birdie Jung" }]);
    expect(withTracks([line(mention(DRUM))]).tracks).toEqual([{ url: DRUM, words: "" }]);
    // a bare address pasted as a link says nothing of its own either
    expect(withTracks([line(run(DRUM, DRUM))]).tracks).toEqual([{ url: DRUM, words: "" }]);
  });

  it("hangs a bookmark, embed or link preview of a track, its caption the words", () => {
    expect(withTracks([linkBlock("bookmark", DRUM, "Drum"), linkBlock("embed", CON_SCIENCE), linkBlock("link_preview", `http://jungrdryas.bandcamp.com/track/static`)]).tracks).toEqual([
      { url: DRUM, words: "Drum" },
      { url: CON_SCIENCE, words: "" },
      { url: "https://jungrdryas.bandcamp.com/track/static", words: "" },
    ]);
  });

  it("joins one link's words parted into runs, styled or around spaces", () => {
    expect(trackOf(line(run("Tonight\u2019s ", DRUM), run("a drum", DRUM), run("  "))!)).toEqual({ url: DRUM, words: "Tonight\u2019s a drum" });
  });

  it("keeps as a paragraph a line with words of its own, or with links to two tracks, or to anything else on Bandcamp", () => {
    const body = withTracks([
      line(run("Listen to "), run("Tonight\u2019s a drum", DRUM)),
      line(run("One", DRUM), run(" and "), run("two", CON_SCIENCE)),
      line(run("One", DRUM), run("Two", CON_SCIENCE)),
      line(run("The album", "https://jungrdryas.bandcamp.com/album/meditations")),
      line(run("Elsewhere", "https://www.youtube.com/watch?v=x")),
      linkBlock("bookmark", "https://jungrdryas.bandcamp.com"),
    ]);
    expect(body.tracks).toEqual([]);
    expect(body.paragraphs).toEqual(["Listen to Tonight\u2019s a drum", "One and two", "OneTwo", "The album", "Elsewhere"]);
  });

  it("finds a track inside a toggle heading, and none outside a chapter with tracks, where a link is only its words", () => {
    expect(withTracks([block("heading_3", "Tracks", [line(run("Drum", DRUM))])]).tracks).toEqual([{ url: DRUM, words: "Drum" }]);
    expect(readArtBody([line(run("Drum", DRUM)), linkBlock("bookmark", DRUM, "Drum")])).toEqual({ paragraphs: ["Drum"], tracks: [] });
  });

  it("takes the em dashes out of a caption, as out of every Notion word", () => {
    expect(withTracks([line(run("Drum \u2014 live", DRUM))]).tracks[0].words).not.toContain("\u2014");
  });
});
