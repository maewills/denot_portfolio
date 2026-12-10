/**
 * The Art page's chapters as Notion leaves them (./page.tsx): every one with
 * no Notion, numbered I to VII; an unticked Art row takes its chapter off, the
 * rest closing up and renumbering, each keeping its own frame; and what the
 * page tells search engines follows.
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

async function draw(artOff: string[] = [], more: Partial<SiteContent> = {}) {
  content.current = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff, ...more };
  const { default: ArtPage } = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await ArtPage());
}

afterEach(() => vi.resetModules());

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
    expect(whole.relatedLink).toEqual(["https://www.youtube.com/@hiraesu.cafe.dreamwave", "https://jungrdryas.bandcamp.com", "https://www.etsy.com/shop/ilfuoco"]);
    expect((whole.hasPart as unknown[]).length).toBe(9);
    await draw(["drawings", "youtube"]);
    const [collection] = structured();
    expect(collection.relatedLink).toEqual(["https://jungrdryas.bandcamp.com", "https://www.etsy.com/shop/ilfuoco"]);
    expect(collection).not.toHaveProperty("hasPart");
  });
});

describe("Birdie Jung's chapter", () => {
  const music = () => document.querySelector<HTMLElement>('section[aria-labelledby="music"]')!;
  const TRACK = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";

  it("has its title, its line, a drawn plate and a button to her Bandcamp, with no Notion", async () => {
    await draw();
    expect(music().querySelector("h2")!.textContent).toBe("Birdie Jung");
    expect([...music().querySelectorAll(".pg-body")].map((p) => p.textContent)).toEqual(["Sound baths for no one and vaporwave meditations."]);
    expect(music().querySelector(".pg-plate svg")).not.toBeNull();
    const button = music().querySelector<HTMLAnchorElement>("a.pg-art-place")!;
    expect(button.getAttribute("href")).toBe("https://jungrdryas.bandcamp.com");
    expect(button.getAttribute("data-social")).toBe("bandcamp");
    expect(button.getAttribute("aria-label")).toBe("Listen on Bandcamp (opens in a new tab)");
    expect(button.querySelector('svg[data-icon="bandcamp"]')).not.toBeNull();
    // no paragraph is a link until Notion makes one
    expect(music().querySelector(".pg-body a")).toBeNull();
  });

  it("shows a paragraph with an address as a link in a new tab, over https only, and moves its button on Bandcamp only", async () => {
    await draw([], {
      copy: { "art.section.music.body.2": "Tonight's a drum, by Birdie Jung", "art.section.music.body.3": "A slip" },
      links: { "art.section.music.body.2": TRACK, "art.section.music.body.3": "javascript:alert(1)", "art.link.bandcamp": TRACK },
    });
    const [line, track, slip] = [...music().querySelectorAll(".pg-body")];
    expect(line.querySelector("a")).toBeNull();
    const link = track.querySelector("a")!;
    expect(link.textContent).toBe("Tonight's a drum, by Birdie Jung");
    expect(link.getAttribute("href")).toBe(TRACK);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.getAttribute("aria-label")).toBe("Tonight's a drum, by Birdie Jung (opens in a new tab)");
    expect(slip.textContent).toBe("A slip");
    expect(slip.querySelector("a")).toBeNull();
    expect(music().querySelector("a.pg-art-place")!.getAttribute("href")).toBe(TRACK);
    await draw([], { links: { "art.link.bandcamp": "https://bandcamp.com.evil.example/x" } });
    expect(music().querySelector("a.pg-art-place")!.getAttribute("href")).toBe("https://jungrdryas.bandcamp.com");
  });
});

describe("a chapter that is in Notion alone", () => {
  const pots = () => document.querySelector<HTMLElement>('section[aria-labelledby="pottery"]')!;
  const chapter = (more: object = {}) => ({ fromNotion: true as const, id: "pottery", title: "Pots", plate: "easel" as const, body: ["Thrown on a wheel.", "A pot"], pictures: [], ...more });

  it("follows the code's chapters, numbered on, in a frame of its own, with an easel until it has a picture", async () => {
    await draw([], { newArt: [chapter()] });
    expect(chapters().at(-1)).toMatchObject({ id: "pottery", no: "VIII" });
    expect(chapters().at(-1)!.frame).toBeTruthy();
    expect(pots().querySelector("h2")!.textContent).toBe("Pots");
    expect([...pots().querySelectorAll(".pg-body")].map((p) => p.textContent)).toEqual(["Thrown on a wheel.", "A pot"]);
    expect(pots().querySelector(".pg-plate svg")).not.toBeNull();
    // no Link on its row: no button
    expect(pots().querySelector("a.pg-art-place")).toBeNull();
  });

  it("has a button to its row's Link: Visit, and the site, or the place's own mark and words", async () => {
    await draw([], { newArt: [chapter({ visit: { url: "https://pots.example.com/shop" } })], links: { "art.section.pottery.body.2": "https://pots.example.com/pot" } });
    const button = pots().querySelector<HTMLAnchorElement>("a.pg-art-place")!;
    expect(button.getAttribute("href")).toBe("https://pots.example.com/shop");
    expect(button.textContent).toBe("Visit pots.example.com");
    expect(button.getAttribute("aria-label")).toBe("Visit pots.example.com (opens in a new tab)");
    expect(button.getAttribute("rel")).toBe("noopener noreferrer");
    expect(button.getAttribute("data-social")).toBe("pots.example.com");
    expect(button.querySelector("svg")).toBeNull();
    // its linked paragraph is a link, and search engines are told of its place
    expect(pots().querySelector(".pg-body a")!.getAttribute("href")).toBe("https://pots.example.com/pot");
    expect(structured()[0].relatedLink).toContain("https://pots.example.com/shop");
    await draw([], { newArt: [chapter({ visit: { url: "https://someone.bandcamp.com/album/x", place: "bandcamp" } })] });
    const listen = pots().querySelector<HTMLAnchorElement>("a.pg-art-place")!;
    expect(listen.textContent).toBe("Listen on Bandcamp");
    expect(listen.querySelector('svg[data-icon="bandcamp"]')).not.toBeNull();
    // Birdie Jung's own button is still hers
    expect(document.querySelector('section[aria-labelledby="music"] a.pg-art-place')!.getAttribute("href")).toBe("https://jungrdryas.bandcamp.com");
  });

  it("words its button as its row's Link: line says, on a place or anywhere else", async () => {
    await draw([], { newArt: [chapter({ visit: { url: "https://pots.example.com/shop", label: "Buy a pot" } })] });
    const buy = pots().querySelector<HTMLAnchorElement>("a.pg-art-place")!;
    expect(buy.textContent).toBe("Buy a pot");
    expect(buy.getAttribute("aria-label")).toBe("Buy a pot (opens in a new tab)");
    await draw([], { newArt: [chapter({ visit: { url: "https://someone.bandcamp.com/album/x", place: "bandcamp", label: "Hear the album" } })] });
    const hear = pots().querySelector<HTMLAnchorElement>("a.pg-art-place")!;
    expect(hear.textContent).toBe("Hear the album");
    expect(hear.querySelector('svg[data-icon="bandcamp"]')).not.toBeNull();
    // the code's Bandcamp button keeps its own words
    expect(document.querySelector('section[aria-labelledby="music"] a.pg-art-place')!.textContent).toBe("Listen on Bandcamp");
  });
});
