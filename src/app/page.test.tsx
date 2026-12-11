// @vitest-environment node
/**
 * The home page's server half (page.tsx): what it hands the client page (its
 * words, the book's case studies in Notion's order, their pictures) and its
 * metadata, whose share picture is the home page's own when Notion has one.
 */
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { Words } from "@/lib/copy/words";
import type { WorkShots } from "@/lib/site/shots";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("@/components/home/HomePage", () => ({ HomePage: () => null }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { projects } from "@/lib/site/projects";
import Home, { generateMetadata, revalidate } from "./page";

type Handed = { words: Words; book: string[]; shots: WorkShots };

function given(over: Partial<SiteContent> = {}) {
  content.current = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, filed: {}, workPictures: {}, artPictures: {}, artOff: [], ...over };
}

const handed = async () => (await Home()).props as Handed;

describe("the home page", () => {
  it("hands over every case study in the data file's order while Notion numbers none, and is read again within the minute", async () => {
    given();
    expect((await handed()).book).toEqual(projects.map((p) => p.id));
    expect(revalidate).toBe(60);
  });

  it("hands over only the case studies Notion numbers, in its order", async () => {
    const [a, b, c] = projects.map((p) => p.id);
    given({ workOrder: { [c]: 1, [a]: 2, "not-a-study": 0 } });
    expect((await handed()).book).toEqual([c, a]);
    expect((await handed()).book).not.toContain(b);
  });

  it("hands over the home page's words, Notion's over the code's", async () => {
    given({ copy: { "hero.subtitle": "Her line from Notion", "legal.back": "Not a home page slot" } });
    const { words } = await handed();
    expect(words["hero.subtitle"]).toBe("Her line from Notion");
    expect(words["hero.prehead"]).toBe(DEFAULT_COPY["hero.prehead"]);
    // only the home page's own slots are handed to the client
    expect(words["legal.back"]).toBeUndefined();
  });

  it("hands over the pictures a Work row sets for a study's screens", async () => {
    const id = projects[0].id;
    given({ workPictures: { [id]: { desktop: { owner: "page", id: "row", field: "prop", prop: "Desktop Image", v: "1" } } } as SiteContent["workPictures"] });
    const { shots } = await handed();
    expect(Object.keys(shots)).toEqual([id]);
    expect(shots[id].desktop).toMatch(/^\/media\//);
    expect(shots[id].phone).toBeUndefined();
  });
});

describe("generateMetadata", () => {
  it("keeps the site's share card and X card while Notion has no home picture, adding the page's own address", async () => {
    given();
    const meta = await generateMetadata();
    expect(meta.alternates).toEqual({ canonical: "/" });
    // og:url names this page, so a share never points at another address for it
    expect(meta.openGraph).toMatchObject({ url: "/", type: "website", images: [{ url: "https://denot.app/opengraph-image" }] });
    // the layout's X card, drawn from the same picture, stays
    expect(meta.twitter).toBeUndefined();
  });

  it("shares the home page's own picture on Open Graph and X when Notion has one", async () => {
    given({ pictures: { "meta.home.image": { owner: "page", id: "home", field: "cover", v: "1" } } as SiteContent["pictures"] });
    const meta = await generateMetadata();
    const og = (meta.openGraph as { images: { url: string }[] }).images;
    expect(og).toHaveLength(1);
    expect(og[0].url).toMatch(/^https:\/\/denot\.app\/media\//);
    expect((meta.twitter as { images: unknown[] }).images).toEqual(og);
  });
});
