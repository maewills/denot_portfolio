// @vitest-environment node
/**
 * The Art page's chapters of her art elsewhere (./art.ts): Midori Note, her
 * YouTube channel, a film of it in the frame, and her Etsy shop; where each
 * button goes and which film plays, as Notion moves them; and what search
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

import { chaptersOn, chapterVideo, DRAWINGS_CHAPTER, ELSEWHERE, elsewhereUrl, isChapterOn, placesOf, placeUrl, SECTIONS } from "./art";
import { artJsonLd } from "@/lib/seo/jsonld";
import { llmsText } from "@/lib/seo/llms";

const CHANNEL = "https://www.youtube.com/@hiraesu.cafe.dreamwave";
const SHOP = "https://www.etsy.com/shop/ilfuoco";
const MUSIC = "https://jungrdryas.bandcamp.com";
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
    expect(elsewhereUrl("bandcamp", undefined)).toBe(MUSIC);
    expect(elsewhereUrl("etsy", {})).toBe(SHOP);
    for (const { id } of ELSEWHERE) {
      expect(hasIcon(id), id).toBe(true);
      expect(DEFAULT_COPY[`art.link.${id}`], id).toBeTruthy();
    }
    expect(DEFAULT_COPY["art.link.youtube"]).toBe("Watch on YouTube");
    expect(DEFAULT_COPY["art.link.bandcamp"]).toBe("Listen on Bandcamp");
    expect(DEFAULT_COPY["art.link.etsy"]).toBe("Shop on Etsy");
    expect(placesOf(SECTIONS, undefined)).toEqual([CHANNEL, MUSIC, SHOP]);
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

describe("where the buttons go, as Notion moves them", () => {
  const moved = (id: "youtube" | "bandcamp" | "etsy", link: string) => elsewhereUrl(id, { [`art.link.${id}`]: link });

  it("goes where the slot's row in Notion moves it, on that place's own site", () => {
    expect(moved("youtube", "https://www.youtube.com/@hiraesu.cafe.dreamwave/videos")).toBe("https://www.youtube.com/@hiraesu.cafe.dreamwave/videos");
    expect(moved("youtube", " https://youtube.com/@other ")).toBe("https://youtube.com/@other");
    expect(moved("youtube", "https://m.youtube.com/@other")).toBe("https://m.youtube.com/@other");
    expect(moved("youtube", "https://youtu.be/abc")).toBe("https://youtu.be/abc");
    expect(moved("etsy", "https://www.etsy.com/uk/shop/ilfuoco")).toBe("https://www.etsy.com/uk/shop/ilfuoco");
    expect(moved("etsy", "https://ilfuoco.etsy.com")).toBe("https://ilfuoco.etsy.com/");
    // a track of hers, on her own Bandcamp address
    expect(moved("bandcamp", "https://jungrdryas.bandcamp.com/track/tonights-a-drum")).toBe("https://jungrdryas.bandcamp.com/track/tonights-a-drum");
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
    // one place's row never moves the other
    for (const slip of ["https://bandcamp.com.evil.example/track/x", "http://jungrdryas.bandcamp.com", "https://notbandcamp.com/x", SHOP]) {
      expect(moved("bandcamp", slip), slip).toBe(MUSIC);
    }
    expect(elsewhereUrl("etsy", { "art.link.youtube": CHANNEL })).toBe(SHOP);
  });
});

describe("what search engines and assistants are told", () => {
  it("gives the Art page's places as its related links, and nothing when it is given none", () => {
    const [collection] = artJsonLd({}, { elsewhere: placesOf(SECTIONS, undefined) }) as Record<string, unknown>[];
    expect(collection.relatedLink).toEqual([CHANNEL, MUSIC, SHOP]);
    const [bare] = artJsonLd({}) as Record<string, unknown>[];
    expect(bare).not.toHaveProperty("relatedLink");
  });

  it("lists every chapter of the Art page in llms.txt, a chapter whose art is elsewhere linking there", () => {
    const text = llmsText({ copy: {} });
    const art = text.slice(text.indexOf("## Art\n"), text.indexOf("\n\n", text.indexOf("## Art\n") + 8));
    expect(art).toContain("- [Image-making](https://denot.app/art#drawings): The creatures and autumn scenes");
    expect(art).toContain("- [Dance](https://denot.app/art#dance): Megan trained as a dancer");
    expect(art).toContain(`- [Midori Note](${CHANNEL}): There is a meadow at the edge of sleep`);
    expect(art).toContain(`- [Birdie Jung](${MUSIC}): Sound baths for no one and vaporwave meditations.`);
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
