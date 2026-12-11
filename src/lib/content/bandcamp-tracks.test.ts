// @vitest-environment node
/**
 * A chapter's tracks on Bandcamp, made ready for their frames
 * (./bandcamp-tracks.ts): each track's page asked for once, on the server, and
 * what it says kept; its cover passed on through this site; and a frame that
 * still leads to the track when Bandcamp cannot be asked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Next's cache, as a pass-through: each call asks Bandcamp, as a cache miss would. */
vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn }));

import { outbound } from "@/lib/http/outbound";
import { verifyMedia } from "@/lib/media/media";
import { bandcampStandIn, cachedBandcampPage, coverUrl, fetchBandcampPage, framedTrack, framedTracks } from "./bandcamp-tracks";

const DRUM = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
const SCIENCE = "https://jungrdryas.bandcamp.com/track/1015-con-science";
const COVER = "https://f4.bcbits.com/img/a2024000002_10.jpg";
const PLAYER = "https://bandcamp.com/EmbeddedPlayer/track=2024000002/size=large/bgcol=fbf3dc/linkcol=c4520a/tracklist=false/transparent=true/";
const address = (url: string) => ({ url, host: new URL(url).hostname, slug: url.split("/").pop()! });

const drumPage = `<html><head>
<meta property="og:title" content="Tonight&#39;s a drum, by Birdie Jung">
<meta property="og:image" content="${COVER}">
<meta name="bc-page-properties" content="{&quot;item_type&quot;:&quot;t&quot;,&quot;item_id&quot;:2024000002}">
</head><body></body></html>`;

/** Bandcamp's answers, by address: a page, a status, or a failure. */
let answers: Record<string, string | number | Error> = {};
const asked: { url: string; init: RequestInit }[] = [];

beforeEach(() => {
  vi.stubEnv("MEDIA_SIGNING_KEY", "a key for the tests");
  vi.stubEnv("BANDCAMP_STAND_IN", "");
  answers = { [DRUM]: drumPage };
  asked.length = 0;
  outbound.send = async (url, init) => {
    asked.push({ url, init });
    const answer = answers[url];
    if (answer instanceof Error) throw answer;
    if (typeof answer === "number") return new Response("gone", { status: answer });
    return answer === undefined ? new Response("no such page", { status: 404 }) : new Response(answer, { headers: { "content-type": "text/html" } });
  };
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  outbound.send = null;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("fetchBandcampPage", () => {
  it("asks for the track's page as a browser's link preview would, and reads what it says", async () => {
    expect(await fetchBandcampPage(address(DRUM))).toEqual({ id: "2024000002", title: "Tonight's a drum", artist: "Birdie Jung", cover: COVER });
    expect(asked).toHaveLength(1);
    expect(asked[0].url).toBe(DRUM);
    expect(new Headers(asked[0].init.headers).get("accept")).toBe("text/html");
    expect(asked[0].init.redirect).toBe("manual");
    expect(asked[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it("follows Bandcamp's redirect, checked, to the page", async () => {
    answers[SCIENCE] = 0;
    outbound.send = async (url) => {
      asked.push({ url, init: {} });
      return url === SCIENCE ? new Response(null, { status: 301, headers: { location: DRUM } }) : new Response(drumPage);
    };
    expect((await fetchBandcampPage(address(SCIENCE)))?.id).toBe("2024000002");
    expect(asked.map(({ url }) => url)).toEqual([SCIENCE, DRUM]);
  });

  it("is nothing for a track Bandcamp says is gone, or a page that does not say its number", async () => {
    answers[DRUM] = 404;
    expect(await fetchBandcampPage(address(DRUM))).toBeNull();
    answers[DRUM] = 410;
    expect(await fetchBandcampPage(address(DRUM))).toBeNull();
    answers[DRUM] = "<html><head><title>Just a moment...</title></head></html>";
    expect(await fetchBandcampPage(address(DRUM))).toBeNull();
  });

  it("throws for anything that says nothing of the track, so it is never kept", async () => {
    answers[DRUM] = 503;
    await expect(fetchBandcampPage(address(DRUM))).rejects.toThrow("Bandcamp answered 503");
    answers[DRUM] = 403;
    await expect(fetchBandcampPage(address(DRUM))).rejects.toThrow("Bandcamp answered 403");
    answers[DRUM] = new Error("socket hang up");
    await expect(fetchBandcampPage(address(DRUM))).rejects.toThrow("socket hang up");
  });

  it("never follows a redirect off the public internet", async () => {
    outbound.send = async () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest/meta-data/" } });
    await expect(fetchBandcampPage(address(DRUM))).rejects.toThrow("may not be fetched");
  });

  it("reads no more of a page than its start", async () => {
    // a page far past the most read, its number at the top
    answers[DRUM] = drumPage + "x".repeat(4 * 1024 * 1024) + '<meta property="og:title" content="Not this">';
    expect(await fetchBandcampPage(address(DRUM))).toMatchObject({ id: "2024000002", title: "Tonight's a drum" });
  });

  it("asks the stand-in Bandcamp under test, by the track's host and name", async () => {
    vi.stubEnv("BANDCAMP_STAND_IN", " http://127.0.0.1:3199/bandcamp/ ");
    expect(bandcampStandIn()).toBe("http://127.0.0.1:3199/bandcamp");
    const fetched: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      fetched.push(url);
      return new Response(drumPage);
    });
    expect((await fetchBandcampPage(address(DRUM)))?.id).toBe("2024000002");
    expect(fetched).toEqual(["http://127.0.0.1:3199/bandcamp/jungrdryas.bandcamp.com/track/tonights-a-drum"]);
    expect(asked).toEqual([]);
    vi.unstubAllGlobals();
  });
});

describe("cachedBandcampPage", () => {
  it("is nothing, and says so, while Bandcamp cannot be asked", async () => {
    answers[DRUM] = 503;
    expect(await cachedBandcampPage(address(DRUM))).toBeNull();
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(`[bandcamp] Bandcamp's page for ${DRUM} could not be read: Bandcamp answered 503`);
    // and once Bandcamp answers again, what it says is read
    answers[DRUM] = drumPage;
    expect((await cachedBandcampPage(address(DRUM)))?.id).toBe("2024000002");
  });
});

describe("framedTrack", () => {
  it("is the track's player and its cover, through this site, under its slot's words", () => {
    const framed = framedTrack({ url: DRUM, caption: "Tonight’s a drum" }, { id: "2024000002", title: "From Bandcamp", cover: COVER });
    expect(framed).toMatchObject({ url: DRUM, caption: "Tonight’s a drum", player: PLAYER });
    expect(framed.cover).toMatch(/^\/media\/[^/]+\/tonights-a-drum\.jpg$/);
    const ref = verifyMedia(framed.cover!.split("/")[2])!;
    expect(ref).toMatchObject({ owner: "block", field: "block", external: COVER });
    // the same cover is the same address: browsers and the CDN keep it
    expect(coverUrl(COVER, address(DRUM))).toBe(framed.cover);
    expect(coverUrl("https://f4.bcbits.com/img/other_10.jpg", address(DRUM))).not.toBe(framed.cover);
  });

  it("takes its caption from Bandcamp where its slot has no words, else from its address", () => {
    expect(framedTrack({ url: DRUM, caption: "" }, { id: "2", title: "Tonight's a drum" }).caption).toBe("Tonight's a drum");
    expect(framedTrack({ url: DRUM, caption: "" }, { id: "2" }).caption).toBe("Tonights a drum");
    expect(framedTrack({ url: DRUM, caption: "" }, null).caption).toBe("Tonights a drum");
  });

  it("has no player and no cover while Bandcamp has not said them: the frame leads to the track instead", () => {
    expect(framedTrack({ url: `${DRUM}?from=embed`, caption: "Drum" }, null)).toEqual({ url: DRUM, caption: "Drum" });
    expect(framedTrack({ url: DRUM, caption: "Drum" }, { id: "2" })).toEqual({ url: DRUM, caption: "Drum", player: PLAYER.replace("2024000002", "2") });
    // a song's words come with it, for under its frame
    expect(framedTrack({ url: DRUM, caption: "Drum" }, { id: "2", lyrics: "Tonight's a drum" }).lyrics).toBe("Tonight's a drum");
  });
});

describe("framedTracks", () => {
  it("frames each of a chapter's tracks in order, one Bandcamp cannot be asked for still leading to it", async () => {
    answers[SCIENCE] = new Error("unreachable");
    const framed = await framedTracks([
      { url: SCIENCE, caption: "1015 Con Science" },
      { url: DRUM, caption: "Tonight’s a drum" },
    ]);
    expect(framed.map(({ url, caption, player }) => [url, caption, player])).toEqual([
      [SCIENCE, "1015 Con Science", undefined],
      [DRUM, "Tonight’s a drum", PLAYER],
    ]);
    expect(await framedTracks([])).toEqual([]);
  });

  it("refuses anything that is not a track on Bandcamp", async () => {
    await expect(framedTracks([{ url: "https://jungrdryas.bandcamp.com/album/x", caption: "x" }])).rejects.toThrow("not a Bandcamp track");
  });
});
