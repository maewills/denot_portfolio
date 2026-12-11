/**
 * The Field Notes index: the live notes on the shelf, featured first, the
 * tags they carry, the feed link, the Blog's structured data, and metadata
 * whose share picture is Notion's when it has one.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { FieldNote } from "@/lib/notion/rows";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("@/components/field-notes/FieldNotesFrame", () => ({ FieldNotesFrame: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import FieldNotesPage, { generateMetadata } from "./page";

const note = (slug: string, over: Partial<FieldNote> = {}): FieldNote => ({
  id: `${slug}-id`,
  title: `Title of ${slug}`,
  slug,
  description: "",
  date: "2026-01-01",
  created: "2026-01-01T00:00:00.000Z",
  lastEdited: "2026-01-02T00:00:00.000Z",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});

function given(notes: FieldNote[], over: Partial<SiteContent> = {}) {
  content.current = { notes, people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [], ...over };
}

async function draw() {
  document.body.innerHTML = renderToStaticMarkup(await FieldNotesPage());
}

const titles = () => [...document.querySelectorAll(".fn-card-title")].map((h) => h.textContent);

describe("the Field Notes index", () => {
  it("shelves the live notes, a featured one first and the rest newest first, leaving out future notes", async () => {
    given([
      note("plain-new", { date: "2026-03-01" }),
      note("future", { date: "2999-01-01" }),
      note("featured-old", { date: "2025-01-01", featured: true }),
      note("plain-old", { date: "2026-02-01" }),
    ]);
    await draw();
    expect(titles()).toEqual(["Title of featured-old", "Title of plain-new", "Title of plain-old"]);
    expect(document.querySelector(".fn-card-feature .fn-card-title")?.textContent).toBe("Title of featured-old");
  });

  it("lists each tag the live notes carry, with its count, and links the feed", async () => {
    given([
      note("a", { tags: [{ name: "CSS", color: "default" }] }),
      note("b", { tags: [{ name: "CSS", color: "default" }, { name: "Ink", color: "red" }] }),
      note("future", { date: "2999-01-01", tags: [{ name: "Secret", color: "default" }] }),
    ]);
    await draw();
    const tags = [...document.querySelectorAll<HTMLAnchorElement>(".fn-tag-row a")].map((a) => [a.getAttribute("href"), a.querySelector(".fn-tag-count")?.textContent]);
    expect(tags).toEqual(
      expect.arrayContaining([
        ["/field-notes/tag/css", "2"],
        ["/field-notes/tag/ink", "1"],
      ]),
    );
    expect(tags).toHaveLength(2);
    expect(document.querySelector(".fn-rss")?.getAttribute("href")).toBe("/field-notes/rss.xml");
  });

  it("says the notes are still being written when none is live, with no tag row", async () => {
    given([note("future", { date: "2999-01-01" })]);
    await draw();
    expect(document.querySelector(".fn-empty")?.textContent).toContain(DEFAULT_COPY["field-notes.empty"]);
    expect(document.querySelector(".fn-tag-row")).toBeNull();
  });

  it("uses Notion's words for its slots over the code's", async () => {
    given([], { copy: { "field-notes.intro": "Her own intro." } });
    await draw();
    expect(document.querySelector(".page-intro")?.textContent).toBe("Her own intro.");
  });

  it("tells search engines of the Blog and its live posts", async () => {
    given([note("a"), note("future", { date: "2999-01-01" })]);
    await draw();
    const data = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!) as { "@type": string; blogPost: { url: string }[] };
    expect(data["@type"]).toBe("Blog");
    expect(data.blogPost.map((post) => post.url)).toEqual(["https://denot.app/field-notes/a"]);
  });
});

describe("generateMetadata", () => {
  it("names the index, its feed and canonical address, and shares the card drawn from her name when Notion has no picture", async () => {
    given([]);
    const meta = await generateMetadata();
    expect(meta.title).toBe(DEFAULT_COPY["meta.field-notes.title"]);
    expect(meta.description).toBe(DEFAULT_COPY["field-notes.intro"]);
    expect(meta.alternates).toEqual({
      canonical: "/field-notes",
      types: { "application/rss+xml": [{ url: "/field-notes/rss.xml", title: DEFAULT_COPY["meta.field-notes.title"] }] },
    });
    // never bare: the card drawn from her name, on Open Graph and on X, under the index's own words
    const drawn = { url: "https://denot.app/opengraph-image", alt: "Megan Aileen Williams: Founder, Builder, Designer, Artist" };
    expect((meta.openGraph as { images?: unknown }).images).toEqual([drawn]);
    expect(meta.openGraph).toMatchObject({ locale: "en_GB" });
    expect(meta.twitter).toEqual({ card: "summary_large_image", title: DEFAULT_COPY["meta.field-notes.title"], description: DEFAULT_COPY["field-notes.intro"], images: [drawn] });
  });

  it("shares the Field Notes picture set in Notion, on Open Graph and the X card", async () => {
    given([], { pictures: { "meta.field-notes.image": { owner: "page", id: "pic", field: "cover", v: "1" } } as SiteContent["pictures"] });
    const meta = await generateMetadata();
    const images = (meta.openGraph as { images?: { url: string }[] }).images!;
    expect(images).toHaveLength(1);
    expect(images[0].url).toMatch(/^https:\/\/denot\.app\/media\//);
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [images[0]] });
  });

  it("falls back to the site's picture, on Open Graph and on an X card with the index's own words", async () => {
    given([], { pictures: { "meta.site.image": { owner: "page", id: "site", field: "cover", v: "1" } } as SiteContent["pictures"] });
    const meta = await generateMetadata();
    const images = (meta.openGraph as { images: { url: string }[] }).images;
    expect(images).toHaveLength(1);
    expect(images[0].url).toMatch(/^https:\/\/denot\.app\/media\//);
    // the X card is the index's, not the home page's the layout would hand down
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: DEFAULT_COPY["meta.field-notes.title"], images });
  });
});
