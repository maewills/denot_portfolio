/**
 * An Art row's words laid over its chapter's slots (./art-words.ts): which
 * slot each field fills, how the Description and the page make one list,
 * and what a row leaves alone; and the tracks its page hangs in Birdie
 * Jung's chapter.
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { SECTIONS } from "@/lib/site/art";
import { artCopy, artHeld, artLinks, artTrackSlots, chapterParagraphs, hasArtBody, hasArtTracks, trackCaption, withArtLinks, withArtRows, type ArtPage } from "./art-words";

const defaults = DEFAULT_COPY as Record<string, string>;
/** A row's page of paragraphs, none of them a link. */
const page = (...paragraphs: string[]): ArtPage => ({ lines: paragraphs.map((text) => ({ text })) });
/** How many paragraphs the code has for a chapter. */
const codeHas = (id: string) => SECTIONS.find((section) => section.id === id)!.body.length;

describe("hasArtBody", () => {
  it("is every chapter with paragraphs of its own: not Image-making, nor a chapter the page lacks", () => {
    expect(SECTIONS.map((section) => section.id).every(hasArtBody)).toBe(true);
    expect(hasArtBody("drawings")).toBe(false);
    expect(hasArtBody("music")).toBe(true);
    expect(hasArtBody("pottery")).toBe(false);
    expect(hasArtBody("no-such-chapter")).toBe(false);
  });
});

describe("hasArtTracks", () => {
  it("is Birdie Jung's chapter alone", () => {
    expect(["drawings", ...SECTIONS.map((section) => section.id), "pottery", "no-such-chapter"].filter(hasArtTracks)).toEqual(["music"]);
  });
});

describe("chapterParagraphs", () => {
  it("opens with the Description and carries on with the page", () => {
    expect(chapterParagraphs({ description: "There is a meadow." }, ["It plays lo-fi.", "Come and sit."])).toEqual(["There is a meadow.", "It plays lo-fi.", "Come and sit."]);
  });

  it("says the Description once when the page opens with it, however it is cased or spaced", () => {
    expect(chapterParagraphs({ description: "Megan trained as a dancer." }, ["megan  trained as a dancer.", "She taught."])).toEqual(["Megan trained as a dancer.", "She taught."]);
    // only the first paragraph is checked: the same words later are hers to repeat
    expect(chapterParagraphs({ description: "Again." }, ["First.", "Again."])).toEqual(["Again.", "First.", "Again."]);
  });

  it("is the page alone with no Description, and the Description alone with no page", () => {
    expect(chapterParagraphs({ title: "Dance" }, ["One.", "Two."])).toEqual(["One.", "Two."]);
    expect(chapterParagraphs(undefined, ["One."])).toEqual(["One."]);
    expect(chapterParagraphs({ description: "Only this." })).toEqual(["Only this."]);
    expect(chapterParagraphs({})).toEqual([]);
  });
});

describe("artCopy", () => {
  it("fills a chapter's title and paragraphs, as her Hiraesu Café row does Midori Note's", () => {
    const copy = artCopy({ youtube: { title: "Hiraesu Café // Dreamwave LoFi", description: "There is a meadow at the edge of the map." } }, { youtube: page("It plays lo-fi.", "Come and sit.") });
    expect(copy).toMatchObject({
      "art.section.youtube.title": "Hiraesu Café // Dreamwave LoFi",
      "art.section.youtube.body.1": "There is a meadow at the edge of the map.",
      "art.section.youtube.body.2": "It plays lo-fi.",
      "art.section.youtube.body.3": "Come and sit.",
    });
  });

  it("is the whole list: more paragraphs than the code has are added, and every one past the last is blanked", () => {
    const more = Array.from({ length: codeHas("etsy") + 2 }, (_, i) => `Paragraph ${i + 1}.`);
    const long = artCopy({}, { etsy: page(...more) });
    expect(Object.keys(long)).toEqual(more.map((_, i) => `art.section.etsy.body.${i + 1}`));
    // one paragraph where the code has three, and a Site Copy row holds a fourth
    expect(codeHas("dance")).toBe(3);
    const short = artCopy({ dance: { description: "Only this." } }, {}, { "art.section.dance.body.4": "A row's fourth." });
    expect(short).toEqual({
      "art.section.dance.body.1": "Only this.",
      "art.section.dance.body.2": "",
      "art.section.dance.body.3": "",
      "art.section.dance.body.4": "",
    });
  });

  it("leaves alone what a row leaves empty", () => {
    // a Title alone: the paragraphs stay as Site Copy and the code have them
    expect(artCopy({ fiction: { title: "Stories" } })).toEqual({ "art.section.fiction.title": "Stories" });
    // paragraphs alone: the title stays
    expect(artCopy({}, { fiction: page("One.") })).not.toHaveProperty("art.section.fiction.title");
    expect(artCopy({})).toEqual({});
  });

  it("gives Image-making its heading and its line, and never reads its page", () => {
    const copy = artCopy({ drawings: { title: "Image-making", description: "Drawn by hand, then by machine." } }, { drawings: page("Images by Megan.", "The black cat") });
    expect(copy).toEqual({ "art.ui.drawings.heading": "Image-making", "art.ui.drawings.intro": "Drawn by hand, then by machine." });
    expect(artCopy({ drawings: { title: "Image-making" } })).toEqual({ "art.ui.drawings.heading": "Image-making" });
  });

  it("passes over a row for a chapter the page does not have", () => {
    expect(artCopy({ pottery: { title: "Pots", description: "Thrown." } }, { pottery: page("On a wheel.") })).toEqual({});
  });

  it("gives Birdie Jung's row its chapter, as her Art row words it", () => {
    expect(artCopy({ music: { title: "Birdie Jung", description: "Sound baths for no one and vaporwave meditations." } }, { music: page() })).toEqual({
      "art.section.music.title": "Birdie Jung",
      "art.section.music.body.1": "Sound baths for no one and vaporwave meditations.",
    });
  });

  it("fills Birdie Jung's chapter from her row: its title, its line and each paragraph", () => {
    const copy = artCopy({ music: { title: "Birdie Jung", description: "Sound baths for no one." } }, { music: page("1015 Con Science, by Birdie Jung", "Tonight's a drum, by Birdie Jung") });
    expect(copy).toEqual({
      "art.section.music.title": "Birdie Jung",
      "art.section.music.body.1": "Sound baths for no one.",
      "art.section.music.body.2": "1015 Con Science, by Birdie Jung",
      "art.section.music.body.3": "Tonight's a drum, by Birdie Jung",
    });
  });

  it("only ever fills slots the site has", () => {
    const words = Object.fromEntries([...SECTIONS.map((section) => section.id), "drawings"].map((id) => [id, { title: "T", description: "D" }]));
    for (const key of Object.keys(artCopy(words))) expect(defaults[key], key).toBeDefined();
  });
});

describe("withArtRows", () => {
  it("lays the rows over Site Copy, keeping every other slot", () => {
    const copy = withArtRows(
      { "art.section.etsy.title": "A Site Copy title", "art.section.etsy.body.1": "A Site Copy paragraph.", "art.title": "Art" },
      { etsy: { title: "Il Fuoco Designs", description: "Hand-drawn patterns." } },
      { etsy: page("Made to order.") },
    );
    expect(copy["art.section.etsy.title"]).toBe("Il Fuoco Designs");
    expect(copy["art.section.etsy.body.1"]).toBe("Hand-drawn patterns.");
    expect(copy["art.section.etsy.body.2"]).toBe("Made to order.");
    expect(copy["art.title"]).toBe("Art");
  });

  it("changes nothing with no rows", () => {
    const copy = { "art.section.etsy.title": "A Site Copy title" };
    expect(withArtRows(copy, {})).toEqual(copy);
  });
});

describe("the button and the film, from the Art row", () => {
  const CHANNEL = "https://www.youtube.com/@hiraesu.cafe.dreamwave";
  const FILM = "https://youtu.be/Ezxu8pwoMFk";

  it("takes the button's address from the row's Link and its words from the Text's Link: line", () => {
    const words = { youtube: { link: CHANNEL, linkLabel: "Watch the films" }, etsy: { link: "https://ilfuoco.etsy.com", linkLabel: "Visit the shop" } };
    expect(artLinks(words)).toEqual({ "art.link.youtube": CHANNEL, "art.link.etsy": "https://ilfuoco.etsy.com/" });
    expect(artCopy(words)).toEqual({ "art.link.youtube": "Watch the films", "art.link.etsy": "Visit the shop" });
  });

  it("leaves YouTube's share tag off, as a Site Copy row's Link has it", () => {
    expect(artLinks({ youtube: { link: `${CHANNEL}?si=AbCdEf123456` } })).toEqual({ "art.link.youtube": CHANNEL });
  });

  it("passes over a Link off the place's own site, so the Site Copy row's or the code's stands", () => {
    for (const slip of ["https://youtube.com.evil.example/@x", "http://www.youtube.com/@x", "https://www.etsy.com/shop/ilfuoco", "youtube.com/@x"]) {
      expect(artLinks({ youtube: { link: slip } }), slip).toEqual({});
    }
    const links = withArtLinks({ "art.link.youtube": CHANNEL }, { youtube: { link: "https://vimeo.com/x" } });
    expect(links["art.link.youtube"]).toBe(CHANNEL);
  });

  it("gives a button only to a chapter that has one: Birdie Jung's Bandcamp, not Dance nor Image-making", () => {
    const TRACK = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
    const words = { dance: { link: "https://www.youtube.com/@dance", linkLabel: "Watch" }, music: { link: TRACK, linkLabel: "Listen on Bandcamp" }, drawings: { link: CHANNEL, linkLabel: "See" } };
    // a track of hers lands the button on her home page there (src/lib/site/art.ts, placeUrl)
    expect(artLinks(words)).toEqual({ "art.link.bandcamp": "https://jungrdryas.bandcamp.com" });
    expect(artCopy(words)).toEqual({ "art.link.bandcamp": "Listen on Bandcamp" });
    // Bandcamp's button takes Bandcamp only
    expect(artLinks({ music: { link: CHANNEL } })).toEqual({});
  });

  it("plays the film on the row's page in the chapter's frame, its caption under it", () => {
    const bodies = { youtube: { lines: [], film: { url: FILM, caption: "Serendipity Stream, 396 Hz" } } };
    expect(artLinks({}, bodies)).toEqual({ "art.section.youtube.video": FILM });
    expect(artCopy({}, bodies)).toEqual({ "art.section.youtube.video": "Serendipity Stream, 396 Hz" });
    // no caption: the caption stays as Site Copy and the code have it
    expect(artCopy({}, { youtube: { lines: [], film: { url: FILM } } })).toEqual({});
    // a chapter whose frame holds no film passes it over
    expect(artLinks({}, { etsy: { lines: [], film: { url: FILM, caption: "A film" } } })).toEqual({});
    expect(artCopy({}, { etsy: { lines: [], film: { url: FILM, caption: "A film" } } })).toEqual({});
  });

  it("lays the row's addresses over the Site Copy rows' Links, keeping every other", () => {
    const links = withArtLinks(
      { "art.link.youtube": "https://www.youtube.com/@old", "art.section.youtube.video": "https://youtu.be/old", "support.way.kofi": "https://ko-fi.com/x" },
      { youtube: { link: CHANNEL } },
      { youtube: { lines: [], film: { url: FILM } } },
    );
    expect(links).toEqual({ "art.link.youtube": CHANNEL, "art.section.youtube.video": FILM, "support.way.kofi": "https://ko-fi.com/x" });
    expect(withArtLinks({ "art.link.etsy": "https://www.etsy.com/shop/x" }, {})).toEqual({ "art.link.etsy": "https://www.etsy.com/shop/x" });
  });

  it("only ever fills slots the site has", () => {
    const words = Object.fromEntries(SECTIONS.map((section) => [section.id, { link: CHANNEL, linkLabel: "L" }]));
    const bodies = Object.fromEntries(SECTIONS.map((section) => [section.id, { lines: [], film: { url: FILM, caption: "C" } }]));
    for (const key of [...Object.keys(artCopy(words, bodies)), ...Object.keys(artLinks(words, bodies))]) expect(defaults[key], key).toBeDefined();
  });
});

describe("artHeld", () => {
  it("holds every slot the row fills with words, and a button or a film once the row gives its address too", () => {
    const whole = artHeld(
      { youtube: { title: "Hiraesu Café", description: "A meadow.", link: "https://www.youtube.com/@hiraesu.cafe.dreamwave", linkLabel: "Watch" } },
      { youtube: { ...page("Films."), film: { url: "https://youtu.be/Ezxu8pwoMFk", caption: "Serendipity Stream" } } },
    );
    expect(whole).toEqual(expect.arrayContaining(["art.section.youtube.title", "art.section.youtube.body.1", "art.section.youtube.body.2", "art.link.youtube", "art.section.youtube.video"]));
  });

  it("leaves a button its Site Copy row while that row still holds the address", () => {
    // the words in the row, the address only in Site Copy: that row is still needed
    expect(artHeld({ youtube: { linkLabel: "Watch" } })).not.toContain("art.link.youtube");
    // an address the button cannot take is no address
    expect(artHeld({ youtube: { linkLabel: "Watch", link: "https://vimeo.com/x" } })).not.toContain("art.link.youtube");
    // the address alone in the row: the Site Copy row still holds the words
    expect(artHeld({ youtube: { link: "https://www.youtube.com/@x" } })).toEqual([]);
  });
});

describe("trackCaption", () => {
  it("leaves off the artist Bandcamp's title gives a track when the chapter is hers", () => {
    expect(trackCaption("Tonight\u2019s a drum, by Birdie Jung", "Birdie Jung")).toBe("Tonight\u2019s a drum");
    expect(trackCaption("1015 Con Science, by  birdie jung ", "Birdie Jung")).toBe("1015 Con Science");
    // only the last ", by": a name may have one of its own
    expect(trackCaption("Made by hand, by the sea, by Birdie Jung", "Birdie Jung")).toBe("Made by hand, by the sea");
  });

  it("keeps the words whole when they name someone else, or nothing but the artist, or the chapter has no title", () => {
    expect(trackCaption("A remix, by Someone Else", "Birdie Jung")).toBe("A remix, by Someone Else");
    expect(trackCaption(", by Birdie Jung", "Birdie Jung")).toBe(", by Birdie Jung");
    expect(trackCaption("Night bus", "Birdie Jung")).toBe("Night bus");
    expect(trackCaption("Drum, by Birdie Jung", undefined)).toBe("Drum, by Birdie Jung");
    expect(trackCaption("", "Birdie Jung")).toBe("");
  });
});

describe("artTrackSlots", () => {
  const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
  const BUS = "https://jungrdryas.bandcamp.com/track/night-bus";
  const STATIC = "https://jungrdryas.bandcamp.com/track/static";

  it("makes the row's tracks the chapter's whole list: each caption, each address, the code's past them blanked", () => {
    const slots = artTrackSlots({ music: [{ url: DRUM, words: "Tonight\u2019s a drum, by Birdie Jung" }] });
    expect(slots).toEqual({
      copy: { "art.section.music.track.1": "Tonight\u2019s a drum", "art.section.music.track.2": "" },
      links: { "art.section.music.track.1": DRUM, "art.section.music.track.2": "" },
    });
  });

  it("hangs more tracks than the code has, a caption with no words left for Bandcamp to name", () => {
    const slots = artTrackSlots({ music: [{ url: DRUM, words: "Drum" }, { url: BUS, words: "Night bus" }, { url: STATIC, words: "" }] });
    expect(slots.copy).toEqual({ "art.section.music.track.1": "Drum", "art.section.music.track.2": "Night bus", "art.section.music.track.3": "" });
    expect(slots.links).toEqual({ "art.section.music.track.1": DRUM, "art.section.music.track.2": BUS, "art.section.music.track.3": STATIC });
  });

  it("blanks a Site Copy row's track past the row's last too, words and Link", () => {
    const slots = artTrackSlots(
      { music: [{ url: DRUM, words: "Drum" }] },
      { copy: { "art.section.music.track.4": "An old one" }, links: { "art.section.music.track.4": BUS, "art.section.music.title": "x" } },
    );
    expect(slots.copy["art.section.music.track.4"]).toBe("");
    expect(slots.links["art.section.music.track.4"]).toBe("");
    // a slot that is not a track's is never touched
    expect(slots.links).not.toHaveProperty("art.section.music.title");
  });

  it("drops the artist by the chapter's title as Notion words it", () => {
    const slots = artTrackSlots({ music: [{ url: DRUM, words: "Drum, by BJ" }] }, { copy: { "art.section.music.title": "BJ" } });
    expect(slots.copy["art.section.music.track.1"]).toBe("Drum");
  });

  it("leaves the list as Site Copy and the code have it when the page links to no track, and any other chapter alone", () => {
    expect(artTrackSlots({ music: [] })).toEqual({ copy: {}, links: {} });
    expect(artTrackSlots({ etsy: [{ url: DRUM, words: "Drum" }], drawings: [{ url: DRUM, words: "Drum" }] })).toEqual({ copy: {}, links: {} });
    expect(artTrackSlots({})).toEqual({ copy: {}, links: {} });
  });

  it("only ever fills a track's slots", () => {
    const slots = artTrackSlots({ music: [{ url: DRUM, words: "Drum" }] }, { copy: defaults, links: {} });
    for (const key of [...Object.keys(slots.copy), ...Object.keys(slots.links)]) expect(key).toMatch(/^art\.section\.music\.track\.\d+$/);
  });
});

describe("artLinks", () => {
  const TRACK = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
  const OTHER = "https://jungrdryas.bandcamp.com/track/1015-con-science";

  it("puts a row's Link under its chapter's button, for a chapter whose art is elsewhere", () => {
    expect(artLinks({ music: { link: "https://birdiejung.bandcamp.com" } })).toEqual({ "art.link.bandcamp": "https://birdiejung.bandcamp.com" });
    // one of an artist's tracks: the button goes to their home page there
    expect(artLinks({ music: { link: TRACK } })).toEqual({ "art.link.bandcamp": "https://jungrdryas.bandcamp.com" });
    // Dance has no button, and a chapter the page lacks has nothing at all
    expect(artLinks({ dance: { link: TRACK }, pottery: { link: TRACK } })).toEqual({});
    expect(artLinks({})).toEqual({});
  });

  it("puts a linked paragraph's address under its slot, counted after the Description", () => {
    const lines = { music: { lines: [{ text: "1015 Con Science", href: OTHER }, { text: "A plain line." }, { text: "Tonight's a drum", href: TRACK }] } };
    expect(artLinks({ music: { description: "Sound baths." } }, lines)).toEqual({ "art.section.music.body.2": OTHER, "art.section.music.body.4": TRACK });
    // no Description: the page's first paragraph is the chapter's first
    expect(artLinks({}, lines)).toEqual({ "art.section.music.body.1": OTHER, "art.section.music.body.3": TRACK });
  });

  it("counts a page that opens with the Description once, as the words are", () => {
    const lines = { music: { lines: [{ text: "sound  baths." }, { text: "Tonight's a drum", href: TRACK }] } };
    expect(artLinks({ music: { description: "Sound baths." } }, lines)).toEqual({ "art.section.music.body.2": TRACK });
  });

  it("only ever names slots the site has, or a paragraph past the code's last", () => {
    const links = artLinks(Object.fromEntries(SECTIONS.map(({ id }) => [id, { link: TRACK }])));
    for (const key of Object.keys(links)) expect(defaults[key], key).toBeDefined();
  });
});
