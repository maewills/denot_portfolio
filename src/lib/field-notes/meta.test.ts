// @vitest-environment node
/** What the Field Notes pages tell search engines and share cards (meta.ts). */
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/media/media", () => ({ mediaUrl: (ref: { id: string }, name: string) => `/media/signed-${ref.id}/${name}` }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import type { FieldNote } from "@/lib/notion/rows";
import type { MediaRef } from "@/lib/notion/types";
import { PERSON } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";
import { AUTHOR_ID, PUBLISHER_ID, blogJsonLd, coverImage, fieldNotesT, noteCardUrl, noteJsonLd } from "./meta";

const note = (over: Partial<FieldNote> = {}): FieldNote => ({
  id: "00000001-0000-0000-0000-000000000000",
  title: "On leaves",
  slug: "on-leaves",
  description: "",
  created: "2026-01-02T00:00:00.000Z",
  lastEdited: "",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});
const cover = { owner: "page", id: "cover-1", field: "cover", v: "1" } as MediaRef;
const t = fieldNotesT({ copy: {} });

describe("fieldNotesT", () => {
  it("reads Field Notes' words, Notion's before the code's, and the site's name", () => {
    expect(t("field-notes.name")).toBe(DEFAULT_COPY["field-notes.name"]);
    expect(t("meta.site.name")).toBe(DEFAULT_COPY["meta.site.name"]);
    expect(fieldNotesT({ copy: { "field-notes.name": "Notes from Notion" } })("field-notes.name")).toBe("Notes from Notion");
  });
});

describe("coverImage", () => {
  it("is the cover's absolute address at a share card's width, and nothing for a note without one", () => {
    expect(coverImage(note({ cover }))).toBe(`${SITE_URL}/media/signed-cover-1/cover?w=1280`);
    expect(coverImage(note())).toBeUndefined();
  });
});

describe("blogJsonLd", () => {
  it("is the Blog, by her and her organisation, listing its notes by date", () => {
    const blog = blogJsonLd([note(), note({ slug: "dated", title: "Dated", date: "2026-03-04" })], "About leaves.", t);
    expect(blog).toMatchObject({
      "@type": "Blog",
      "@id": `${SITE_URL}/field-notes#blog`,
      name: DEFAULT_COPY["field-notes.name"],
      description: "About leaves.",
      url: `${SITE_URL}/field-notes`,
      author: { "@id": AUTHOR_ID },
      publisher: { "@id": PUBLISHER_ID },
    });
    expect(blog.blogPost).toEqual([
      { "@type": "BlogPosting", headline: "On leaves", url: `${SITE_URL}/field-notes/on-leaves`, datePublished: "2026-01-02T00:00:00.000Z" },
      { "@type": "BlogPosting", headline: "Dated", url: `${SITE_URL}/field-notes/dated`, datePublished: "2026-03-04" },
    ]);
  });

  it("lists at most 50 notes", () => {
    const many = Array.from({ length: 60 }, (_, i) => note({ slug: `n-${i}` }));
    expect(blogJsonLd(many, "", t).blogPost).toHaveLength(50);
  });
});

describe("noteJsonLd", () => {
  it("points her own note at the one Megan every page describes, with the trail back to Field Notes", () => {
    const [post, trail] = noteJsonLd(note(), { authorName: PERSON.name, wordCount: 321, t });
    const url = `${SITE_URL}/field-notes/on-leaves`;
    expect(post).toEqual({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#post`,
      headline: "On leaves",
      url,
      mainEntityOfPage: url,
      datePublished: "2026-01-02T00:00:00.000Z",
      // never edited since: the day it was published
      dateModified: "2026-01-02T00:00:00.000Z",
      author: { "@id": AUTHOR_ID },
      publisher: { "@id": PUBLISHER_ID },
      isPartOf: { "@id": `${SITE_URL}/field-notes#blog` },
      wordCount: 321,
      inLanguage: "en",
    });
    expect(trail.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: DEFAULT_COPY["meta.site.name"], item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: DEFAULT_COPY["field-notes.name"], item: `${SITE_URL}/field-notes` },
      { "@type": "ListItem", position: 3, name: "On leaves", item: url },
    ]);
  });

  it("names a guest author, and carries the description, cover, last edit and tags a note has", () => {
    const [post] = noteJsonLd(
      note({
        description: "Why they fall.",
        cover,
        lastEdited: "2026-02-01T09:00:00.000Z",
        tags: [
          { name: "Autumn", color: "orange" },
          { name: "Trees", color: "green" },
        ] as FieldNote["tags"],
      }),
      { authorName: "A Guest", wordCount: 10, t },
    );
    expect(post).toMatchObject({
      description: "Why they fall.",
      image: `${SITE_URL}/media/signed-cover-1/cover?w=1280`,
      dateModified: "2026-02-01T09:00:00.000Z",
      author: { "@type": "Person", name: "A Guest" },
      keywords: "Autumn, Trees",
    });
  });

  it("shows the picture the note shares, when its page names one", () => {
    const [post] = noteJsonLd(note(), { authorName: PERSON.name, wordCount: 1, t, image: noteCardUrl(note()) });
    expect(post).toMatchObject({ image: `${SITE_URL}/field-notes/on-leaves/share-card` });
  });

  it("takes her byline as it is written in Field Notes' words for her", () => {
    const [post] = noteJsonLd(note(), { authorName: t("field-notes.note.author"), wordCount: 1, t });
    expect(post).toMatchObject({ author: { "@id": AUTHOR_ID } });
  });
});
