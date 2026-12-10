/**
 * The Art page's chapters as Notion leaves them (./page.tsx): every one with
 * no Notion, numbered I to VI; an unticked Art row takes its chapter off, the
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

async function draw(artOff: string[] = []) {
  content.current = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff };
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
      ["etsy", "VI"],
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
      ["etsy", "IV"],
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
    expect(whole.relatedLink).toEqual(["https://www.youtube.com/@hiraesu.cafe.dreamwave", "https://www.etsy.com/shop/ilfuoco"]);
    expect((whole.hasPart as unknown[]).length).toBe(9);
    await draw(["drawings", "youtube"]);
    const [collection] = structured();
    expect(collection.relatedLink).toEqual(["https://www.etsy.com/shop/ilfuoco"]);
    expect(collection).not.toHaveProperty("hasPart");
  });
});
