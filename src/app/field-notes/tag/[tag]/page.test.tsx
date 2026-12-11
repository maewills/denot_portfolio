/**
 * A tag's page: the live notes filed under it, the count said in words, the
 * tag row with this tag marked, metadata named after the tag, and a 404 for
 * a tag no live note carries.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { FieldNote } from "@/lib/notion/rows";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/components/field-notes/FieldNotesFrame", () => ({ FieldNotesFrame: ({ children }: { children: ReactNode }) => <div>{children}</div> }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import FieldNotesTagPage, { generateMetadata, generateStaticParams } from "./page";

const css = { name: "CSS", color: "default" as const };
const ink = { name: "Fountain Ink", color: "red" as const };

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

const NOTES = [
  note("a", { date: "2026-03-01", tags: [css, ink] }),
  note("b", { date: "2026-02-01", tags: [css], featured: true }),
  note("c", { date: "2026-01-01", tags: [ink] }),
  note("future", { date: "2999-01-01", tags: [css, { name: "Unreleased", color: "default" }] }),
];

const props = (tag: string) => ({ params: Promise.resolve({ tag }) });

async function draw(tag: string) {
  document.body.innerHTML = renderToStaticMarkup(await FieldNotesTagPage(props(tag)));
}

describe("generateStaticParams", () => {
  it("builds a page for each tag a live note carries, and none for a tag only a future note has", async () => {
    given(NOTES);
    expect((await generateStaticParams()).map((p) => p.tag).sort()).toEqual(["css", "fountain-ink"]);
  });
});

describe("a tag's page", () => {
  it("shelves only the live notes under the tag, in date order, with none set apart as featured", async () => {
    given(NOTES);
    await draw("css");
    expect(document.querySelector("h1")?.textContent).toBe("CSS");
    expect([...document.querySelectorAll(".fn-card-title")].map((h) => h.textContent)).toEqual(["Title of a", "Title of b"]);
    expect(document.querySelector(".fn-card-feature")).toBeNull();
    expect(document.querySelector(".page-intro")?.textContent).toBe("2 notes filed under CSS.");
    expect(document.querySelector("section")?.getAttribute("aria-label")).toBe("Notes tagged CSS");
  });

  it("says one note in the singular", async () => {
    given([note("only", { tags: [ink] })]);
    await draw("fountain-ink");
    expect(document.querySelector(".page-intro")?.textContent).toBe("1 note filed under Fountain Ink.");
  });

  it("marks this tag as the current one in the tag row", async () => {
    given(NOTES);
    await draw("fountain-ink");
    const current = [...document.querySelectorAll('.fn-tag-row a[aria-current="page"]')];
    expect(current.map((a) => a.getAttribute("href"))).toEqual(["/field-notes/tag/fountain-ink"]);
    expect(document.querySelectorAll(".fn-tag-row a")).toHaveLength(2);
  });

  it("finds a tag whose slug arrives percent-encoded, and survives a malformed one", async () => {
    given([note("x", { tags: [{ name: "Café", color: "default" }] })]);
    const [{ tag }] = await generateStaticParams();
    await draw(encodeURIComponent(tag));
    expect(document.querySelector("h1")?.textContent).toBe("Café");
    await expect(FieldNotesTagPage(props("%E0%A4%A"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("is a 404 for a tag no live note carries", async () => {
    given(NOTES);
    await expect(FieldNotesTagPage(props("unreleased"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(FieldNotesTagPage(props("nothing"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("fails rather than 404s when Notion could not be read", async () => {
    given([], { unread: true });
    await expect(FieldNotesTagPage(props("css"))).rejects.toThrow(/could not be read/);
  });
});

describe("generateMetadata", () => {
  it("names the page after the tag, at the tag's canonical address, its share card the tag's own", async () => {
    given(NOTES);
    const meta = await generateMetadata(props("css"));
    expect(meta.title).toBe("CSS · Field Notes · Denot");
    expect(meta.description).toBe("Field notes tagged CSS, from the workbench of Megan Aileen Williams: process, experiments and the odd strange thing found along the way.");
    expect(meta.alternates?.canonical).toBe("/field-notes/tag/css");
    expect(meta.openGraph).toMatchObject({ title: "CSS · Field Notes · Denot", url: "/field-notes/tag/css", type: "website", locale: "en_GB" });
    // never bare, and never the home page's words: the card drawn from her name, under the tag's title
    const drawn = { url: "https://denot.app/opengraph-image", alt: "Megan Aileen Williams: Founder, Builder, Designer, Artist" };
    expect((meta.openGraph as { images: unknown[] }).images).toEqual([drawn]);
    expect(meta.twitter).toEqual({ card: "summary_large_image", title: meta.title, description: meta.description, images: [drawn] });
  });

  it("uses Notion's words for the title when it has them", async () => {
    given(NOTES, { copy: { "meta.field-notes.tag.title": "Notes on {tag}" } });
    expect((await generateMetadata(props("css"))).title).toBe("Notes on CSS");
  });

  it("gives a tag that is not there the Field Notes title, out of search", async () => {
    given(NOTES);
    expect(await generateMetadata(props("unreleased"))).toEqual({ title: DEFAULT_COPY["meta.field-notes.title"], robots: { index: false } });
  });
});
