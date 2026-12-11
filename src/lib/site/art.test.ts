// @vitest-environment node
/**
 * The Art page's chapters of her art elsewhere (./art.ts): Midori Note, her
 * YouTube channel, a film of it in the frame; Birdie Jung, her music on
 * Bandcamp, a track in each frame; and her Etsy shop; where each button goes
 * and which film and tracks play, as Notion moves them; and what search
 * engines and AI assistants are told of them (src/lib/seo/jsonld.ts, src/lib/seo/llms.ts).
 */
import { existsSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { hasIcon } from "./icons";
import { artSectionsWithWords } from "@/lib/copy/art";
import { copyText, type SiteCopy, type SlotKey } from "@/lib/copy/slots";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { chaptersOn, chapterTracks, chapterVideo, DRAWINGS_CHAPTER, ELSEWHERE, elsewhereUrl, isChapterOn, placesOf, placeUrl, SECTIONS, type Elsewhere } from "./art";
import { artJsonLd } from "@/lib/seo/jsonld";
import { llmsText } from "@/lib/seo/llms";

const CHANNEL = "https://www.youtube.com/@hiraesu.cafe.dreamwave";
const SHOP = "https://www.etsy.com/shop/ilfuoco";
const BANDCAMP = "https://jungrdryas.bandcamp.com";
const CON_SCIENCE = `${BANDCAMP}/track/1015-con-science`;
const DRUM = `${BANDCAMP}/track/tonights-a-drum`;
const FILM = "UqOwXgdIz-o";
const NOCOOKIE = `https://www.youtube-nocookie.com/embed/${FILM}?autoplay=1&rel=0`;

const chapter = (id: string) => SECTIONS.find((section) => section.id === id)!;
const words = (copy: SiteCopy = {}) => (key: SlotKey) => copyText(copy, key);

describe("her art elsewhere, as chapters of the Art page", () => {
  it("adds Midori Note, Birdie Jung and the Etsy shop after the chapters before them, each with its place", () => {
    expect(SECTIONS.map((section) => section.id)).toEqual(["dance", "world-zombie-day", "fiction", "youtube", "music", "etsy"]);
    expect(chapter("youtube")).toMatchObject({ title: "Midori Note", plate: "screen", place: "youtube" });
    expect(chapter("music")).toMatchObject({ title: "Birdie Jung", plate: "record", place: "bandcamp", body: ["Sound baths for no one and vaporwave meditations."] });
    expect(chapter("etsy")).toMatchObject({ title: "The Etsy shop", plate: "shop", place: "etsy" });
    // every place is one chapter's, and the chapters before them have none
    expect(SECTIONS.flatMap((section) => (section.place ? [section.place] : []))).toEqual(ELSEWHERE.map(({ id }) => id));
  });

  it("goes to her channel, her music and her shop, each with its mark and its words", () => {
    expect(elsewhereUrl("youtube", undefined)).toBe(CHANNEL);
    expect(elsewhereUrl("bandcamp", undefined)).toBe(BANDCAMP);
    expect(elsewhereUrl("etsy", {})).toBe(SHOP);
    for (const { id } of ELSEWHERE) {
      expect(hasIcon(id), id).toBe(true);
      expect(DEFAULT_COPY[`art.link.${id}`], id).toBeTruthy();
    }
    expect(DEFAULT_COPY["art.link.youtube"]).toBe("Watch on YouTube");
    expect(DEFAULT_COPY["art.link.bandcamp"]).toBe("Listen on Bandcamp");
    expect(DEFAULT_COPY["art.link.etsy"]).toBe("Shop on Etsy");
    expect(placesOf(SECTIONS, undefined)).toEqual([CHANNEL, BANDCAMP, SHOP]);
  });

  it("says what Midori Note is in the channel's own words, its chapter's slots read like any other's", () => {
    const youtube = artSectionsWithWords(words()).find((section) => section.id === "youtube")!;
    expect(youtube.body.join(" ")).toContain("trippy 80s fantasy animation");
    expect(youtube.body.join(" ")).toContain("The Secret of NIMH and The Last Unicorn");
    const reworded = artSectionsWithWords(words({ "art.section.youtube.title": "Midori Note // Dreamwave LoFi", "art.section.youtube.video": "Serendipity Stream, 396 Hz" }));
    expect(reworded.find((section) => section.id === "youtube")).toMatchObject({ title: "Midori Note // Dreamwave LoFi", video: { caption: "Serendipity Stream, 396 Hz" } });
  });
});

describe("the film in Midori Note's frame", () => {
  it("is Serendipity Stream, from YouTube's privacy-enhanced player, with its still kept on this site", async () => {
    const film = chapterVideo(chapter("youtube"), undefined)!;
    expect(film).toEqual({
      provider: "YouTube",
      embedUrl: NOCOOKIE,
      watchUrl: `https://www.youtube.com/watch?v=${FILM}`,
      caption: "Serendipity Stream",
      poster: { src: "/art/serendipity-stream.jpg", width: 1280, height: 720 },
    });
    expect(DEFAULT_COPY["art.section.youtube.video"]).toBe("Serendipity Stream");
    expect(DEFAULT_COPY["art.video.play"]).toContain("{title}");
    expect(DEFAULT_COPY["art.video.play"]).toContain("{provider}");
  });

  it("has a still for every film in the code, its file there at the size it says", async () => {
    for (const section of SECTIONS) {
      if (!section.video) continue;
      const { src, width, height } = section.video.poster;
      const file = path.join(__dirname, "../../../public", src);
      expect(existsSync(file), src).toBe(true);
      expect(await sharp(file).metadata(), src).toMatchObject({ width, height });
      expect(width / height, src).toBeCloseTo(16 / 9, 2);
    }
  });

  it("plays the film in its row's Link when Notion sets one, from a plain card, since its still would be YouTube's", () => {
    const other = chapterVideo(chapter("youtube"), { "art.section.youtube.video": " https://youtu.be/Ezxu8pwoMFk?si=AbCdEf " })!;
    expect(other).toMatchObject({ provider: "YouTube", embedUrl: "https://www.youtube-nocookie.com/embed/Ezxu8pwoMFk?autoplay=1&rel=0" });
    expect(other).not.toHaveProperty("poster");
    const vimeo = chapterVideo(chapter("youtube"), { "art.section.youtube.video": "https://vimeo.com/76979871" })!;
    expect(vimeo).toMatchObject({ provider: "Vimeo", embedUrl: "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1" });
    // the same film, however its address is written, keeps its still
    expect(chapterVideo(chapter("youtube"), { "art.section.youtube.video": `https://www.youtube.com/watch?v=${FILM}&t=30` })!.poster).toBeDefined();
  });

  it("keeps the code's film when the Link is not a film's address, and gives a chapter with none no film", () => {
    for (const slip of ["", "https://www.etsy.com/shop/ilfuoco", "javascript:alert(1)", "not an address"]) {
      expect(chapterVideo(chapter("youtube"), { "art.section.youtube.video": slip })?.embedUrl, slip).toBe(NOCOOKIE);
    }
    for (const id of ["dance", "world-zombie-day", "fiction", "music", "etsy"]) expect(chapterVideo(chapter(id), {}), id).toBeUndefined();
  });
});

describe("the tracks in Birdie Jung's frames", () => {
  const music = (tracks: { url: string; caption: string }[]) => ({ id: "music", tracks });

  it("are her two tracks on Bandcamp, each with its name, with no Notion", () => {
    expect(chapterTracks(chapter("music"), undefined)).toEqual([
      { url: CON_SCIENCE, caption: "1015 Con Science" },
      { url: DRUM, caption: "Tonight\u2019s a drum" },
    ]);
    expect(DEFAULT_COPY["art.section.music.track.1"]).toBe("1015 Con Science");
    expect(DEFAULT_COPY["art.section.music.track.2"]).toBe("Tonight\u2019s a drum");
    for (const key of ["art.track.play", "art.track.open"] as const) expect(DEFAULT_COPY[key]).toContain("{title}");
    // a chapter with none hangs none
    for (const id of ["dance", "world-zombie-day", "fiction", "youtube", "etsy"]) expect(chapterTracks(chapter(id), { [`art.section.${id}.track.1`]: DRUM }), id).toEqual([]);
  });

  it("hang the track in each slot's Link, keeping its words, however its address is written", () => {
    const links = { "art.section.music.track.2": " http://jungrdryas.bandcamp.com/track/night-bus?from=embed#t=1 " };
    expect(chapterTracks(chapter("music"), links)).toEqual([
      { url: CON_SCIENCE, caption: "1015 Con Science" },
      { url: `${BANDCAMP}/track/night-bus`, caption: "Tonight\u2019s a drum" },
    ]);
  });

  it("keep the code's track when the Link is not a track on Bandcamp, as the film keeps its own", () => {
    for (const slip of [`${BANDCAMP}/album/meditations`, BANDCAMP, "https://bandcamp.com/EmbeddedPlayer/track=1", "https://www.youtube.com/watch?v=x", "javascript:alert(1)", "https://jungrdryas.bandcamp.com.evil.example/track/x", "not an address"]) {
      expect(chapterTracks(chapter("music"), { "art.section.music.track.1": slip })[0], slip).toEqual({ url: CON_SCIENCE, caption: "1015 Con Science" });
    }
  });

  it("drop a place whose Link is blanked, and one whose words are blank with no track of its own", () => {
    expect(chapterTracks(chapter("music"), { "art.section.music.track.1": "" })).toEqual([{ url: DRUM, caption: "Tonight\u2019s a drum" }]);
    const blank = music([{ url: CON_SCIENCE, caption: "" }, { url: DRUM, caption: "Drum" }]);
    expect(chapterTracks(blank, undefined)).toEqual([{ url: DRUM, caption: "Drum" }]);
    // blank words with a track of its own: Bandcamp names it (src/lib/content/bandcamp-tracks.ts)
    expect(chapterTracks(blank, { "art.section.music.track.1": `${BANDCAMP}/track/static` })[0]).toEqual({ url: `${BANDCAMP}/track/static`, caption: "" });
  });

  it("go on past the code's last only where a Link names the track", () => {
    const longer = music([...chapter("music").tracks!, { url: "", caption: "Night bus" }, { url: "", caption: "Static" }]);
    expect(chapterTracks(longer, { "art.section.music.track.3": `${BANDCAMP}/track/night-bus` }).map(({ url }) => url)).toEqual([CON_SCIENCE, DRUM, `${BANDCAMP}/track/night-bus`]);
    // with no words past the code's, the Links go on, each track left for Bandcamp to name, to the first that names none
    const links = { "art.section.music.track.3": `${BANDCAMP}/track/night-bus`, "art.section.music.track.4": `${BANDCAMP}/track/static`, "art.section.music.track.6": `${BANDCAMP}/track/later` };
    expect(chapterTracks(chapter("music"), links).slice(2)).toEqual([
      { url: `${BANDCAMP}/track/night-bus`, caption: "" },
      { url: `${BANDCAMP}/track/static`, caption: "" },
    ]);
    expect(chapterTracks(chapter("music"), { "art.section.music.track.3": `${BANDCAMP}/album/x` })).toHaveLength(2);
  });

  it("keep a track's words blank when a ticked row leaves them so, for Bandcamp to name it or to leave it out", () => {
    const worded = artSectionsWithWords(words({ "art.section.music.track.1": "" })).find((section) => section.id === "music")!;
    expect(worded.tracks![0]).toEqual({ url: CON_SCIENCE, caption: "" });
    expect(chapterTracks(worded, undefined).map(({ url }) => url)).toEqual([DRUM]);
    expect(chapterTracks(worded, { "art.section.music.track.1": `${BANDCAMP}/track/static` })[0]).toEqual({ url: `${BANDCAMP}/track/static`, caption: "" });
  });

  it("read each track's words from Notion, and on past the code's while Notion gives the next", () => {
    const worded = (copy: SiteCopy) => artSectionsWithWords(words(copy)).find((section) => section.id === "music")!.tracks;
    expect(worded({})).toEqual(chapter("music").tracks);
    expect(worded({ "art.section.music.track.1": "1015 (Con Science)", "art.section.music.track.3": "Night bus" })).toEqual([
      { url: CON_SCIENCE, caption: "1015 (Con Science)" },
      { url: DRUM, caption: "Tonight\u2019s a drum" },
      { url: "", caption: "Night bus" },
    ]);
    // only Birdie Jung's chapter has a list of tracks
    for (const section of artSectionsWithWords(words())) if (section.id !== "music") expect(section, section.id).not.toHaveProperty("tracks");
  });
});

describe("where the buttons go, as Notion moves them", () => {
  const moved = (id: Elsewhere, link: string) => elsewhereUrl(id, { [`art.link.${id}`]: link });

  it("goes where the slot's row in Notion moves it, on that place's own site", () => {
    expect(moved("youtube", "https://www.youtube.com/@hiraesu.cafe.dreamwave/videos")).toBe("https://www.youtube.com/@hiraesu.cafe.dreamwave/videos");
    expect(moved("youtube", " https://youtube.com/@other ")).toBe("https://youtube.com/@other");
    expect(moved("youtube", "https://m.youtube.com/@other")).toBe("https://m.youtube.com/@other");
    expect(moved("youtube", "https://youtu.be/abc")).toBe("https://youtu.be/abc");
    expect(moved("etsy", "https://www.etsy.com/uk/shop/ilfuoco")).toBe("https://www.etsy.com/uk/shop/ilfuoco");
    expect(moved("etsy", "https://ilfuoco.etsy.com")).toBe("https://ilfuoco.etsy.com/");
    expect(moved("bandcamp", "https://birdiejung.bandcamp.com")).toBe("https://birdiejung.bandcamp.com");
    expect(moved("bandcamp", "https://bandcamp.com/jungrdryas")).toBe("https://bandcamp.com/jungrdryas");
  });

  it("lands Bandcamp's button on the artist's home page, whatever of theirs the Link names", () => {
    // her tracks hang in frames of their own: the button is for the rest of her music
    for (const link of [`${DRUM}?from=embed`, `${BANDCAMP}/album/meditations`, `${BANDCAMP}/music`, `${BANDCAMP}/`, " https://JungrDryas.bandcamp.com/track/x "]) {
      expect(moved("bandcamp", link), link).toBe(BANDCAMP);
    }
    expect(moved("bandcamp", "https://birdiejung.bandcamp.com/track/static")).toBe("https://birdiejung.bandcamp.com");
    // the code's own address, and what search engines and llms.txt are told, are the same home page
    expect(elsewhereUrl("bandcamp", undefined)).toBe(BANDCAMP);
    expect(placesOf(SECTIONS, { "art.link.bandcamp": DRUM })).toEqual([CHANNEL, BANDCAMP, SHOP]);
  });

  it("leaves YouTube's share tag off a link pasted into Notion, and keeps the rest of it", () => {
    expect(moved("youtube", `https://youtu.be/${FILM}?si=AbCdEf123456`)).toBe(`https://youtu.be/${FILM}`);
    expect(moved("youtube", `https://www.youtube.com/watch?v=${FILM}&si=x&t=42`)).toBe(`https://www.youtube.com/watch?v=${FILM}&t=42`);
  });

  it("reads an address typed in Notion the same way, whichever row it is in (placeUrl)", () => {
    expect(placeUrl("youtube", ` ${CHANNEL}?si=AbCdEf `)).toBe(CHANNEL);
    expect(placeUrl("etsy", "https://ilfuoco.etsy.com")).toBe("https://ilfuoco.etsy.com/");
    for (const slip of [undefined, "", "http://www.youtube.com/@x", "https://youtube.com.evil.example/@x", SHOP]) expect(placeUrl("youtube", slip), String(slip)).toBeUndefined();
  });

  it("never sends anyone elsewhere on a slip: the address here stands instead", () => {
    const slips = ["http://www.youtube.com/@x", "https://youtube.com.evil.example/@x", "https://notyoutube.com/@x", "https://vimeo.com/x", "javascript:alert(1)", "youtube.com/@x", ""];
    for (const slip of slips) expect(moved("youtube", slip), slip).toBe(CHANNEL);
    for (const slip of ["https://etsy.com.evil.example/shop/x", "https://notetsy.com/shop/x", "http://ilfuoco.etsy.com", CHANNEL]) {
      expect(moved("etsy", slip), slip).toBe(SHOP);
    }
    for (const slip of ["http://jungrdryas.bandcamp.com", "https://bandcamp.com.evil.example/x", "https://bandcamp.com.evil.example/track/x", "https://notbandcamp.com/x", SHOP]) {
      expect(moved("bandcamp", slip), slip).toBe(BANDCAMP);
    }
    // one place's row never moves the other
    expect(elsewhereUrl("etsy", { "art.link.youtube": CHANNEL })).toBe(SHOP);
  });
});

describe("what search engines and assistants are told", () => {
  it("gives the Art page's places as its related links, and nothing when it is given none", () => {
    const [collection] = artJsonLd({}, { elsewhere: placesOf(SECTIONS, undefined) }) as Record<string, unknown>[];
    expect(collection.relatedLink).toEqual([CHANNEL, BANDCAMP, SHOP]);
    const [bare] = artJsonLd({}) as Record<string, unknown>[];
    expect(bare).not.toHaveProperty("relatedLink");
  });

  it("lists every chapter of the Art page in llms.txt, a chapter whose art is elsewhere linking there", () => {
    const text = llmsText({ copy: {} });
    const art = text.slice(text.indexOf("## Art\n"), text.indexOf("\n\n", text.indexOf("## Art\n") + 8));
    expect(art).toContain("- [Image-making](https://denot.app/art#drawings): The creatures and autumn scenes");
    expect(art).toContain("- [Dance](https://denot.app/art#dance): Megan trained as a dancer");
    expect(art).toContain(`- [Midori Note](${CHANNEL}): There is a meadow at the edge of sleep`);
    expect(art).toContain(`- [Birdie Jung](${BANDCAMP}): Sound baths for no one and vaporwave meditations.`);
    expect(art).toContain(`- [The Etsy shop](${SHOP}): Some of Megan’s art can be taken home`);
    const fromNotion = llmsText({ copy: { "art.section.etsy.title": "Il Fuoco" }, links: { "art.link.youtube": "https://www.youtube.com/@hiraesu.cafe.dreamwave/videos" } });
    expect(fromNotion).toContain("- [Midori Note](https://www.youtube.com/@hiraesu.cafe.dreamwave/videos): ");
    expect(fromNotion).toContain(`- [Il Fuoco](${SHOP}): `);
  });
});

describe("a chapter Notion takes off the page", () => {
  it("is every chapter but those an unticked Art row takes off, each keeping its place among them all", () => {
    expect(chaptersOn(SECTIONS, undefined).map(({ id, at }) => [id, at])).toEqual(SECTIONS.map(({ id }, at) => [id, at]));
    const on = chaptersOn(SECTIONS, ["world-zombie-day", "etsy", "no-such-chapter"]);
    expect(on.map(({ id, at }) => [id, at])).toEqual([
      ["dance", 0],
      ["fiction", 2],
      ["youtube", 3],
      ["music", 4],
    ]);
    expect(isChapterOn(DRAWINGS_CHAPTER, [])).toBe(true);
    expect(isChapterOn(DRAWINGS_CHAPTER, ["drawings"])).toBe(false);
    expect(isChapterOn("dance", undefined)).toBe(true);
  });

  it("leaves its place off the page's related links, and Image-making's artworks off its structured data", () => {
    const [collection] = artJsonLd({}, { elsewhere: placesOf(chaptersOn(SECTIONS, ["youtube", "music"]), undefined), withDrawings: false }) as Record<string, unknown>[];
    expect(collection.relatedLink).toEqual([SHOP]);
    expect(collection).not.toHaveProperty("hasPart");
    const [whole] = artJsonLd({}) as Record<string, unknown>[];
    expect((whole.hasPart as unknown[]).length).toBeGreaterThan(0);
  });

  it("leaves it out of llms.txt, Image-making too", () => {
    const art = (text: string) => text.slice(text.indexOf("## Art\n"), text.indexOf("\n\n", text.indexOf("## Art\n") + 8));
    const off = art(llmsText({ copy: {}, artOff: ["drawings", "world-zombie-day", "etsy"] }));
    expect(off).not.toContain("Image-making");
    expect(off).not.toContain("World Zombie Day");
    expect(off).not.toContain("Etsy");
    expect(off).toContain("- [Dance](https://denot.app/art#dance)");
    expect(off).toContain(`- [Midori Note](${CHANNEL})`);
    expect(art(llmsText({ copy: {} }))).toContain("- [World Zombie Day: London](https://denot.app/art#world-zombie-day)");
  });
});
