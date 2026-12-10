/**
 * The Art page's chapters as Notion leaves them (./page.tsx): every one with
 * no Notion, numbered I to VII; an unticked Art row takes its chapter off, the
 * rest closing up and renumbering, each keeping its own frame; what the page
 * tells search engines follows; and Birdie Jung's tracks, each in a frame of
 * its own, as Bandcamp and Notion leave them.
 */
import type { ImgHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

// the page's own frame (nav, footer, motion) is not what is tested here
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

/** What Bandcamp says of each track, by its name in its address: its number and cover, or nothing (not reached). */
const bandcamp = vi.hoisted(() => ({ pages: {} as Record<string, { id: string; title?: string; cover?: string } | null> }));
vi.mock("@/lib/content/bandcamp-tracks", async (actual) => {
  const real = await actual<typeof import("@/lib/content/bandcamp-tracks")>();
  return {
    ...real,
    framedTracks: async (tracks: { url: string; caption: string }[]) =>
      tracks.map((track) => real.framedTrack(track, bandcamp.pages[track.url.split("/").pop()!] ?? null)),
  };
});

async function draw(artOff: string[] = [], { copy = {}, links = {} }: Pick<Partial<SiteContent>, "copy" | "links"> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff };
  const { default: ArtPage } = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await ArtPage());
}

afterEach(() => {
  vi.resetModules();
  bandcamp.pages = {};
});

/** Each chapter on the page: its id, its number, and the frame its picture hangs in. */
const chapters = () =>
  [...document.querySelectorAll<HTMLElement>("section[aria-labelledby]")].map((section) => ({
    id: section.getAttribute("aria-labelledby"),
    no: section.querySelector(".pg-facet-no")?.textContent,
    frame: section.querySelector(".pg-art-row > div:last-child .pg-mount, .pg-gallery .pg-mount")?.getAttribute("data-frame"),
  }));

const structured = () => JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!) as Record<string, unknown>[];

describe("the Art page's chapters", () => {
  it("are all there with no Notion, numbered as a book is", async () => {
    await draw();
    expect(chapters().map(({ id, no }) => [id, no])).toEqual([
      ["drawings", "I"],
      ["dance", "II"],
      ["world-zombie-day", "III"],
      ["fiction", "IV"],
      ["youtube", "V"],
      ["music", "VI"],
      ["etsy", "VII"],
    ]);
  });

  it("leave out each one an unticked Art row takes off, the rest renumbered, each in the frame it had", async () => {
    await draw();
    const frames = Object.fromEntries(chapters().map(({ id, frame }) => [id, frame]));
    await draw(["drawings", "world-zombie-day"]);
    const left = chapters();
    expect(left.map(({ id, no }) => [id, no])).toEqual([
      ["dance", "I"],
      ["fiction", "II"],
      ["youtube", "III"],
      ["music", "IV"],
      ["etsy", "V"],
    ]);
    for (const { id, frame } of left) {
      expect(frame, id!).toBeTruthy();
      expect(frame, id!).toBe(frames[id!]);
    }
    // nothing of Image-making is left: no drawings, no credit
    expect(document.querySelector(".pg-gallery")).toBeNull();
    expect(document.querySelector(".pg-credit")).toBeNull();
    expect(document.getElementById("world-zombie-day")).toBeNull();
  });

  it("tell search engines only what is on the page", async () => {
    await draw();
    const [whole] = structured();
    expect(whole.relatedLink).toEqual(["https://www.youtube.com/@MidoriNoteDreamwave", "https://jungrdryas.bandcamp.com", "https://www.etsy.com/shop/ilfuoco"]);
    expect((whole.hasPart as unknown[]).length).toBe(9);
    await draw(["drawings", "youtube", "music"]);
    const [collection] = structured();
    expect(collection.relatedLink).toEqual(["https://www.etsy.com/shop/ilfuoco"]);
    expect(collection).not.toHaveProperty("hasPart");
  });
});

describe("Birdie Jung's tracks", () => {
  const BANDCAMP = "https://jungrdryas.bandcamp.com";
  const music = () => document.querySelector<HTMLElement>('section[aria-labelledby="music"]')!;
  const figures = () =>
    [...music().querySelectorAll(".pg-tracks figure")].map((figure) => ({
      frame: figure.querySelector(".pg-mount")?.getAttribute("data-frame"),
      control: figure.querySelector(".pg-track-play")?.tagName.toLowerCase(),
      label: figure.querySelector(".pg-track-play")?.getAttribute("aria-label"),
      href: figure.querySelector("a.pg-track-play")?.getAttribute("href"),
      cover: figure.querySelector(".pg-track-cover img")?.getAttribute("src"),
      disc: Boolean(figure.querySelector(".pg-track-disc")),
      caption: figure.querySelector("figcaption")?.textContent,
    }));

  it("hang each in a frame of its own, the next wood on the wall, a pressable cover where Bandcamp has said its player", async () => {
    bandcamp.pages = { "1015-con-science": { id: "1015000001", cover: "https://f4.bcbits.com/img/a1015_10.jpg" }, "tonights-a-drum": { id: "2024000002" } };
    await draw();
    const [science, drum] = figures();
    expect(music().hasAttribute("data-tracks")).toBe(true);
    // no plate stands in for them
    expect(music().querySelector(".pg-plate")).toBeNull();
    expect(science).toMatchObject({ frame: "ebony", control: "button", label: "Listen to 1015 Con Science (plays from Bandcamp)", disc: false, caption: "1015 Con Science" });
    // its cover comes from this site, never from Bandcamp before play is pressed
    expect(science.cover).toMatch(/^\/media\/[^/]+\/1015-con-science\.jpg\?w=\d+$/);
    expect(drum).toMatchObject({ frame: "oak", control: "button", disc: true, caption: "Tonight\u2019s a drum" });
    expect(drum.cover).toBeUndefined();
    expect(music().innerHTML).not.toContain("bcbits.com");
    expect(music().querySelector("iframe")).toBeNull();
    // whose they are, and where they play from, on each frame's paper
    expect([...music().querySelectorAll(".pg-track-artist")].map((el) => el.textContent)).toEqual(["Birdie Jung", "Birdie Jung"]);
    expect(music().querySelector(".pg-track-from")?.textContent).toBe("Plays from Bandcamp");
    // and the button to her music on Bandcamp under the words
    expect(music().querySelector(`a[href="${BANDCAMP}"]`)?.textContent).toContain("Listen on Bandcamp");
  });

  it("lead to the track on Bandcamp, in a new tab, where Bandcamp could not be asked for its player", async () => {
    await draw();
    expect(figures()).toEqual([
      expect.objectContaining({ control: "a", href: `${BANDCAMP}/track/1015-con-science`, label: "Listen to 1015 Con Science on Bandcamp (opens in a new tab)", disc: true }),
      expect.objectContaining({ control: "a", href: `${BANDCAMP}/track/tonights-a-drum`, disc: true }),
    ]);
    expect(music().querySelector("a.pg-track-play")?.getAttribute("target")).toBe("_blank");
  });

  it("are the ones Notion hangs, named by Bandcamp where Notion gives no words", async () => {
    bandcamp.pages = { static: { id: "3036000003", title: "Static" } };
    await draw([], {
      copy: { "art.section.music.track.1": "Night bus", "art.section.music.track.2": "", "art.section.music.track.3": "" },
      links: { "art.section.music.track.1": `${BANDCAMP}/track/night-bus`, "art.section.music.track.2": `${BANDCAMP}/track/static`, "art.section.music.track.3": `${BANDCAMP}/track/unnamed-thing` },
    });
    expect(figures().map(({ caption, frame }) => [caption, frame])).toEqual([
      ["Night bus", "ebony"],
      ["Static", "oak"],
      ["Unnamed thing", "walnut"],
    ]);
  });

  it("are none, and the record plate hangs, when Notion takes every one away", async () => {
    await draw([], { links: { "art.section.music.track.1": "", "art.section.music.track.2": "" } });
    expect(music().querySelector(".pg-tracks")).toBeNull();
    expect(music().hasAttribute("data-tracks")).toBe(false);
    expect(music().querySelector(".pg-plate")).not.toBeNull();
  });
});
