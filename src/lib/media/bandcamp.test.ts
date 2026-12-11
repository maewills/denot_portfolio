// @vitest-environment node
/**
 * Recognising a track on Bandcamp, reading its page, and the player that
 * plays it in a frame on the Art page (./bandcamp.ts).
 */
import { describe, expect, it } from "vitest";

import { bandcampArtistHome, bandcampPlayerUrl, bandcampTrackFor, isBandcampTrack, PLAYER_LINK, PLAYER_PAPER, readBandcampPage, slugWords } from "./bandcamp";

const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";

/** A track's page, as Bandcamp writes its head: the metas the player is found by. */
const page = (metas: Record<string, string>, { by = "property" }: { by?: "property" | "name" } = {}) =>
  `<!DOCTYPE html><html><head><title>Tonight's a drum | Birdie Jung</title>${Object.entries(metas)
    .map(([key, content]) => `<meta ${key === "bc-page-properties" || key === "title" || key.startsWith("twitter:") ? "name" : by}="${key}" content="${content}">`)
    .join("\n")}</head><body>...</body></html>`;

const PROPERTIES = "{&quot;item_type&quot;:&quot;t&quot;,&quot;item_id&quot;:2024000002,&quot;tralbum_page_version&quot;:0}";

describe("bandcampTrackFor", () => {
  it("knows a track on an artist's own address, tidied to https with no tags", () => {
    expect(bandcampTrackFor(DRUM)).toEqual({ url: DRUM, host: "jungrdryas.bandcamp.com", slug: "tonights-a-drum" });
    for (const copied of [`${DRUM}?from=embed`, `${DRUM}/`, `${DRUM}#t=30`, ` ${DRUM} `, "http://jungrdryas.bandcamp.com/track/tonights-a-drum", "https://JungRDryas.Bandcamp.com/track/Tonights-A-Drum"]) {
      expect(bandcampTrackFor(copied)?.url, copied).toBe(DRUM);
    }
    expect(isBandcampTrack(DRUM)).toBe(true);
  });

  it("knows nothing else: an album, an artist's page, Bandcamp's own pages, another site, a slip", () => {
    for (const other of [
      "https://jungrdryas.bandcamp.com/album/meditations",
      "https://jungrdryas.bandcamp.com",
      "https://jungrdryas.bandcamp.com/track",
      "https://jungrdryas.bandcamp.com/track/a/b",
      "https://www.bandcamp.com/track/x",
      "https://bandcamp.com/track/x",
      "https://bandcamp.com/EmbeddedPlayer/track=1/",
      "https://jungrdryas.bandcamp.com.evil.example/track/x",
      "https://a.b.bandcamp.com/track/x",
      "https://jungrdryas.bandcamp.com:8443/track/x",
      "https://user:pass@jungrdryas.bandcamp.com/track/x",
      "https://jungrdryas.bandcamp.com/track/%2e%2e",
      "ftp://jungrdryas.bandcamp.com/track/x",
      "javascript:alert(1)",
      "jungrdryas.bandcamp.com/track/x",
      "",
      undefined,
    ]) {
      expect(bandcampTrackFor(other), String(other)).toBeUndefined();
    }
    expect(isBandcampTrack("https://www.youtube.com/watch?v=x")).toBe(false);
  });
});

describe("bandcampArtistHome", () => {
  it("is the artist's home page for any address of theirs on Bandcamp", () => {
    for (const theirs of [DRUM, `${DRUM}?from=embed#t=1`, "https://jungrdryas.bandcamp.com/album/meditations", "https://jungrdryas.bandcamp.com/music", "https://jungrdryas.bandcamp.com", " https://JungrDryas.bandcamp.com/ "]) {
      expect(bandcampArtistHome(theirs), theirs).toBe("https://jungrdryas.bandcamp.com");
    }
  });

  it("is nothing for Bandcamp itself, another site, plain http or a slip", () => {
    for (const other of ["https://bandcamp.com/jungrdryas", "https://www.bandcamp.com/x", "https://bandcamp.com.evil.example/x", "https://notbandcamp.com", "http://jungrdryas.bandcamp.com", "https://a:b@jungrdryas.bandcamp.com", "https://jungrdryas.bandcamp.com:8443", "javascript:alert(1)", "", undefined]) {
      expect(bandcampArtistHome(other), String(other)).toBeUndefined();
    }
  });
});

describe("slugWords", () => {
  it("makes a track's name from its address, for a track Bandcamp has not named", () => {
    expect(slugWords("tonights-a-drum")).toBe("Tonights a drum");
    expect(slugWords("1015-con-science")).toBe("1015 con science");
    expect(slugWords("night--bus-")).toBe("Night bus");
    expect(slugWords("")).toBe("");
  });
});

describe("readBandcampPage", () => {
  it("reads the track's number from its page's properties, its name and artist from its share title, and its cover", () => {
    const html = page({
      "bc-page-properties": PROPERTIES,
      "og:title": "Tonight&#39;s a drum, by Birdie Jung",
      "og:image": "https://f4.bcbits.com/img/a0123456789_5.jpg",
      "og:video": "https://bandcamp.com/EmbeddedPlayer/v=2/track=999/size=large/tracklist=false/artwork=small/",
    });
    expect(readBandcampPage(html, DRUM)).toEqual({ id: "2024000002", title: "Tonight's a drum", artist: "Birdie Jung", cover: "https://f4.bcbits.com/img/a0123456789_5.jpg" });
  });

  it("reads the number from the player the page offers when its properties do not say it", () => {
    for (const [key, player] of [
      ["og:video", "https://bandcamp.com/EmbeddedPlayer/v=2/track=1015000001/size=large/tracklist=false/artwork=small/"],
      ["og:video:secure_url", "https://bandcamp.com/EmbeddedPlayer/v=2/track=1015000001/size=large/"],
      ["og:video:url", "https://bandcamp.com/EmbeddedPlayer/track=1015000001"],
      ["twitter:player", "https://bandcamp.com/EmbeddedPlayer/v=2/track=1015000001/size=large/linkcol=0084B4/notracklist=true/twittercard=true/"],
    ]) {
      expect(readBandcampPage(page({ [key]: player }))?.id, key).toBe("1015000001");
    }
    // properties Bandcamp did not write as JSON leave the player to say it
    expect(readBandcampPage(page({ "bc-page-properties": "{not json", "og:video": "https://bandcamp.com/EmbeddedPlayer/track=7/" }))?.id).toBe("7");
  });

  it("reads a song's words from its structured data, line by line, and gives none for an instrumental", () => {
    const sung = page({ "bc-page-properties": PROPERTIES }).replace(
      "</head>",
      `<script type="application/ld+json">${JSON.stringify({ "@type": "MusicRecording", name: "Tonight's a drum", recordingOf: { "@type": "MusicComposition", lyrics: { "@type": "CreativeWork", text: "  Tonight's a drum\r\n\r\n\r\n\r\nand   the   street   its skin  \n" } } })}</script></head>`,
    );
    expect(readBandcampPage(sung)?.lyrics).toBe("Tonight's a drum\n\nand the street its skin");
    // an instrumental's page: structured data with no words, and no block of them
    const quiet = page({ "bc-page-properties": PROPERTIES }).replace("</head>", `<script type="application/ld+json">{"@type":"MusicRecording","name":"Sound bath"}</script></head>`);
    expect(readBandcampPage(quiet)).not.toHaveProperty("lyrics");
  });

  it("reads them from the page's own block of words when its data does not say them", () => {
    const html = page({ "bc-page-properties": PROPERTIES }).replace(
      "<body>...</body>",
      `<body><script type="application/ld+json">{not json</script><div class="tralbumData lyricsText">Night bus,<br>night &amp; day<br/><br />&#39;round again</div></body>`,
    );
    expect(readBandcampPage(html)?.lyrics).toBe("Night bus,\nnight & day\n\n'round again");
  });

  it("is nothing for a page that is not a track's, or does not say its number", () => {
    // an album's page offers an album's player
    expect(readBandcampPage(page({ "bc-page-properties": "{&quot;item_type&quot;:&quot;a&quot;,&quot;item_id&quot;:5}", "og:video": "https://bandcamp.com/EmbeddedPlayer/v=2/track=5/" }))).toBeUndefined();
    expect(readBandcampPage(page({ "og:video": "https://bandcamp.com/EmbeddedPlayer/v=2/album=5/size=large/" }))).toBeUndefined();
    expect(readBandcampPage(page({ "bc-page-properties": "{&quot;item_type&quot;:&quot;t&quot;,&quot;item_id&quot;:&quot;5; drop&quot;}" }))).toBeUndefined();
    expect(readBandcampPage(page({ "og:title": "Tonight's a drum, by Birdie Jung" }))).toBeUndefined();
    expect(readBandcampPage("<html>Just a moment...</html>")).toBeUndefined();
    expect(readBandcampPage("")).toBeUndefined();
  });

  it("takes the first of each meta, in either quotes, by name or property, in any case", () => {
    const html = `<META PROPERTY='og:title' CONTENT='First, by Birdie Jung'><meta property="og:title" content="Second"><meta content="https://bandcamp.com/EmbeddedPlayer/track=42/" property="og:video" />`;
    expect(readBandcampPage(html)).toEqual({ id: "42", title: "First", artist: "Birdie Jung" });
    expect(readBandcampPage(page({ title: "Static, by Birdie Jung", "og:video": "https://bandcamp.com/EmbeddedPlayer/track=3/" }))).toMatchObject({ title: "Static", artist: "Birdie Jung" });
  });

  it("keeps a share title with no artist whole, and splits at the last \", by\"", () => {
    expect(readBandcampPage(page({ "og:title": "Untitled", "og:video": "https://bandcamp.com/EmbeddedPlayer/track=1/" }))).toEqual({ id: "1", title: "Untitled" });
    expect(readBandcampPage(page({ "og:title": "Made by hand, by the sea, by Birdie Jung", "og:video": "https://bandcamp.com/EmbeddedPlayer/track=1/" }))).toMatchObject({ title: "Made by hand, by the sea", artist: "Birdie Jung" });
    expect(readBandcampPage(page({ "og:title": "&amp; &lt;b&gt; &#x2019; &#0; &bogus;", "og:video": "https://bandcamp.com/EmbeddedPlayer/track=1/" }))?.title).toBe("& <b> ’ &#0; &bogus;");
  });

  it("passes on only Bandcamp's own pictures as a cover, or the page's own host's", () => {
    const cover = (image: string, from?: string) => readBandcampPage(page({ "og:image": image, "og:video": "https://bandcamp.com/EmbeddedPlayer/track=1/" }), from)?.cover;
    expect(cover("https://f4.bcbits.com/img/a1_5.jpg")).toBe("https://f4.bcbits.com/img/a1_5.jpg");
    expect(cover("https://bcbits.com/img/a1_5.jpg")).toBe("https://bcbits.com/img/a1_5.jpg");
    expect(cover("http://f4.bcbits.com/img/a1_5.jpg")).toBeUndefined();
    expect(cover("https://bcbits.com.evil.example/a.jpg")).toBeUndefined();
    expect(cover("https://evil.example/a.jpg")).toBeUndefined();
    expect(cover("not an address")).toBeUndefined();
    // the stand-in Bandcamp under test serves its own covers
    expect(cover("http://127.0.0.1:3199/files/cover.jpg", "http://127.0.0.1:3199/bandcamp/x/track/y")).toBe("http://127.0.0.1:3199/files/cover.jpg");
    expect(cover("http://127.0.0.1:3199/files/cover.jpg", DRUM)).toBeUndefined();
  });
});

describe("bandcampPlayerUrl", () => {
  it("is Bandcamp's large player for the track, on the frame's paper, its links in the site's pumpkin, with no list of tracks", () => {
    expect(bandcampPlayerUrl("2024000002")).toBe(
      "https://bandcamp.com/EmbeddedPlayer/track=2024000002/size=large/bgcol=fbf3dc/linkcol=c4520a/tracklist=false/transparent=true/",
    );
    expect([PLAYER_PAPER, PLAYER_LINK].every((colour) => /^[0-9a-f]{6}$/.test(colour))).toBe(true);
  });

  it("refuses anything but a track's number", () => {
    for (const slip of ["", "12/album=3", "../x", "1e5", "-1", "123456789012345678901"]) expect(() => bandcampPlayerUrl(slip), slip).toThrow();
  });
});
