/**
 * An Art row's page body read as its chapter's paragraphs and film
 * (./art-body.ts): what counts as a paragraph, what is a film, and what is
 * left out; and in a chapter with tracks (Birdie Jung's), which lines are
 * its tracks.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { artSaysAnything, filmOf, paragraphsOf, readArtBody, readArtLines, readArtPage, trackOf } from "./art-body";

let n = 0;
const block = (type: string, text: string, children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
/** A block that is not words of its own: a video, a bookmark, an embed. */
const media = (type: string, payload: Record<string, unknown>): ReadBlock => ({ id: `b${++n}`, type, [type]: payload }) as unknown as ReadBlock;
const caption = (text: string) => [{ plain_text: text }];
/** Its paragraphs' words alone. */
const paragraphs = (blocks: ReadBlock[]) => readArtPage(blocks).lines.map((line) => line.text);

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
    expect(artSaysAnything(readArtPage([]))).toBe(false);
    expect(artSaysAnything(readArtPage([block("heading_2", "Notes")]))).toBe(false);
    expect(artSaysAnything(readArtPage([p("Words.")]))).toBe(true);
    // a film alone is something to show
    expect(artSaysAnything(readArtPage([media("video", { source: "external", external: "https://youtu.be/Ezxu8pwoMFk" })]))).toBe(true);
  });
});

describe("the film on an Art row's page", () => {
  const FILM = "https://www.youtube.com/watch?v=Ezxu8pwoMFk";

  it("is a YouTube or Vimeo film pasted as a video, with its caption", () => {
    const body = readArtPage([p("Films for rest."), media("video", { source: "external", external: ` ${FILM} `, caption: caption("Serendipity Stream \u2014 396 Hz") }), p("After it.")]);
    expect(body).toEqual({ tracks: [], lines: [{ text: "Films for rest." }, { text: "After it." }], film: { url: FILM, caption: "Serendipity Stream, 396 Hz" } });
    expect(readArtPage([media("video", { source: "external", external: "https://vimeo.com/76979871" })]).film).toEqual({ url: "https://vimeo.com/76979871" });
  });

  it("is a film pasted as a bookmark, an embed or a preview", () => {
    for (const type of ["bookmark", "embed", "link_preview"]) {
      expect(filmOf(media(type, { url: FILM, caption: caption("A film") })), type).toEqual({ url: FILM, caption: "A film" });
    }
  });

  it("is never a line of words, a film's address typed or linked included: that is a paragraph, as any link is", () => {
    expect(filmOf(p("https://youtu.be/Ezxu8pwoMFk"))).toBeUndefined();
    expect(readArtPage([p("https://youtu.be/Ezxu8pwoMFk")])).toEqual({ tracks: [], lines: [{ text: "https://youtu.be/Ezxu8pwoMFk" }] });
    expect(readArtPage([p(`Watch ${FILM} tonight.`)])).toEqual({ tracks: [], lines: [{ text: `Watch ${FILM} tonight.` }] });
    // a film's name linked to it is a link on the page, as a track's is
    const linked = { id: "l1", type: "paragraph", paragraph: { rich_text: [{ plain_text: "Serendipity Stream", href: FILM }] } } as unknown as ReadBlock;
    expect(readArtPage([linked])).toEqual({ tracks: [], lines: [{ text: "Serendipity Stream", href: FILM }] });
  });

  it("is never a video uploaded to Notion, nor an address that is not a film", () => {
    expect(filmOf(media("video", { source: "file", external: null, caption: caption("Uploaded") }))).toBeUndefined();
    for (const url of ["https://www.youtube.com/@hiraesu.cafe.dreamwave", "https://www.etsy.com/shop/ilfuoco", "javascript:alert(1)", ""]) {
      expect(filmOf(media("bookmark", { url })), url).toBeUndefined();
    }
    // the channel's address on a line of its own is a paragraph, not a film
    expect(readArtPage([p("https://www.youtube.com/@hiraesu.cafe.dreamwave")])).toEqual({ tracks: [], lines: [{ text: "https://www.youtube.com/@hiraesu.cafe.dreamwave" }] });
  });

  it("is the first film on the page, a toggle heading's included; the rest are left out", () => {
    const body = readArtPage([block("heading_3", "Films", [media("bookmark", { url: FILM })]), media("video", { source: "external", external: "https://vimeo.com/76979871" })]);
    expect(body).toEqual({ tracks: [], lines: [], film: { url: FILM } });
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

  it("are readArtPage's lines, a film beside them or not, and readArtBody their words", () => {
    const blocks = [block("heading_2", "Tracks"), runs({ plain_text: "A drum", href: TRACK }), p("And a line."), media("bookmark", { url: "https://youtu.be/Ezxu8pwoMFk" })];
    expect(readArtPage(blocks)).toEqual({ lines: readArtLines(blocks), tracks: [], film: { url: "https://youtu.be/Ezxu8pwoMFk" } });
    expect(readArtLines(blocks)).toEqual([{ text: "A drum", href: TRACK }, { text: "And a line." }]);
    expect(readArtBody(blocks)).toEqual(["A drum", "And a line."]);
  });
});

describe("an Art row's page in a chapter with tracks", () => {
  const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
  const CON_SCIENCE = "https://jungrdryas.bandcamp.com/track/1015-con-science";
  /** A run of words, linked or not. */
  const run = (text: string, url?: string) => ({ type: "text", plain_text: text, href: url ?? null, text: { content: text, link: url ? { url } : null } });
  /** A link pasted as a mention: Notion shows the page's title, its plain text the address. */
  const mention = (url: string, title?: string) => ({ type: "mention", plain_text: url, href: url, mention: { type: "link_mention", link_mention: { href: url, ...(title ? { title } : {}) } } });
  const line = (...parts: object[]): ReadBlock => ({ id: `t${++n}`, type: "paragraph", paragraph: { rich_text: parts } }) as unknown as ReadBlock;
  const linkBlock = (type: "bookmark" | "embed" | "link_preview", url: string, caption = ""): ReadBlock =>
    ({ id: `t${++n}`, type, [type]: { url, caption: caption ? [{ plain_text: caption }] : [] } }) as unknown as ReadBlock;
  const withTracks = (blocks: ReadBlock[]) => readArtPage(blocks, { tracks: true });

  it("hangs each line that is only a link to a track, as Birdie Jung's page has them, its words the caption, in the page's order", () => {
    const body = withTracks([
      line(run("1015 Con Science, by Birdie Jung", CON_SCIENCE)),
      p("Recorded at home, at night."),
      line(run("Tonight\u2019s a drum, by Birdie Jung", DRUM)),
      p(""),
    ]);
    expect(body).toEqual({
      lines: [{ text: "Recorded at home, at night." }],
      tracks: [
        { url: CON_SCIENCE, words: "1015 Con Science, by Birdie Jung" },
        { url: DRUM, words: "Tonight\u2019s a drum, by Birdie Jung" },
      ],
    });
    expect(artSaysAnything(withTracks([line(run("Drum", DRUM))]))).toBe(true);
  });

  it("reads a link pasted as a mention by the title Notion shows, and one with no title as having no words", () => {
    expect(withTracks([line(mention(`${DRUM}?from=embed`, "Tonight\u2019s a drum, by Birdie Jung"))]).tracks).toEqual([{ url: DRUM, words: "Tonight\u2019s a drum, by Birdie Jung" }]);
    expect(withTracks([line(mention(DRUM))]).tracks).toEqual([{ url: DRUM, words: "" }]);
    // a bare address pasted as a link says nothing of its own either
    expect(withTracks([line(run(DRUM, DRUM))]).tracks).toEqual([{ url: DRUM, words: "" }]);
  });

  it("hangs a bookmark, embed or link preview of a track, its caption the words", () => {
    expect(withTracks([linkBlock("bookmark", DRUM, "Drum"), linkBlock("embed", CON_SCIENCE), linkBlock("link_preview", "http://jungrdryas.bandcamp.com/track/static")]).tracks).toEqual([
      { url: DRUM, words: "Drum" },
      { url: CON_SCIENCE, words: "" },
      { url: "https://jungrdryas.bandcamp.com/track/static", words: "" },
    ]);
  });

  it("joins one link's words parted into runs, styled or around spaces", () => {
    expect(trackOf(line(run("Tonight\u2019s ", DRUM), run("a drum", DRUM), run("  "))!)).toEqual({ url: DRUM, words: "Tonight\u2019s a drum" });
  });

  it("keeps as a paragraph a line with words of its own, or with links to two tracks, or to anything else, a whole link still a link", () => {
    const body = withTracks([
      line(run("Listen to "), run("Tonight\u2019s a drum", DRUM)),
      line(run("One", DRUM), run(" and "), run("two", CON_SCIENCE)),
      line(run("The album", "https://jungrdryas.bandcamp.com/album/meditations")),
      linkBlock("bookmark", "https://jungrdryas.bandcamp.com"),
    ]);
    expect(body.tracks).toEqual([]);
    expect(body.lines).toEqual([
      { text: "Listen to Tonight\u2019s a drum" },
      { text: "One and two" },
      { text: "The album", href: "https://jungrdryas.bandcamp.com/album/meditations" },
    ]);
  });

  it("finds a track inside a toggle heading, and none outside a chapter with tracks, where a link to one is a link on the page", () => {
    expect(withTracks([block("heading_3", "Tracks", [line(run("Drum", DRUM))])]).tracks).toEqual([{ url: DRUM, words: "Drum" }]);
    expect(readArtPage([line(run("Drum", DRUM)), linkBlock("bookmark", DRUM, "Drum")])).toEqual({ lines: [{ text: "Drum", href: DRUM }], tracks: [] });
  });

  it("takes the em dashes out of a caption, as out of every Notion word", () => {
    expect(withTracks([line(run("Drum \u2014 live", DRUM))]).tracks[0].words).not.toContain("\u2014");
  });

  it("is never a film: a track's bookmark hangs as a track, and a film beside the tracks is read as a film", () => {
    const body = withTracks([linkBlock("bookmark", DRUM, "Drum"), linkBlock("bookmark", "https://youtu.be/Ezxu8pwoMFk", "A film")]);
    expect(body).toEqual({ lines: [], tracks: [{ url: DRUM, words: "Drum" }], film: { url: "https://youtu.be/Ezxu8pwoMFk", caption: "A film" } });
  });
});
