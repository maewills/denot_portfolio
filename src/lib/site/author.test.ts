import { describe, expect, it } from "vitest";

import type { Person } from "@/lib/notion/posts";

import { authorLink, isSiteAuthorName, noteAuthor, portraitOf, portraitUrl, siteAuthor } from "./author";

const ref = { owner: "page", id: "11111111-2222-3333-4444-555555555555", field: "prop", prop: "Image", index: 0, v: "abc" } as const;
const megan: Person = { name: "Megan Aileen Williams", role: "Product, UX and Web Designer", bio: "Her line.", image: ref, imageAt: 25 };
const guest: Person = { name: "Ada Guest", role: "Writer", bio: "", link: "https://ada.example" };

describe("Megan as an author", () => {
  it("knows her by either of her names, in any case", () => {
    expect(isSiteAuthorName("Megan Aileen Williams")).toBe(true);
    expect(isSiteAuthorName("megan  williams")).toBe(true);
    expect(isSiteAuthorName("Ada Guest")).toBe(false);
    expect(isSiteAuthorName("")).toBe(false);
    expect(isSiteAuthorName(undefined)).toBe(false);
    // the byline slot, whatever Notion says it is, counts as her too
    expect(isSiteAuthorName("M. A. Williams", "M. A. Williams")).toBe(true);
  });

  it("finds her row, and signs her notes with it whichever name they use", () => {
    const people = [guest, megan];
    expect(siteAuthor(people)).toBe(megan);
    expect(noteAuthor(undefined, people)).toBe(megan);
    expect(noteAuthor("Megan Williams", people)).toBe(megan);
    expect(noteAuthor("Megan Aileen Williams", people)).toBe(megan);
    expect(noteAuthor("Ada Guest", people)).toBe(guest);
    expect(noteAuthor("Someone with no row", people)).toBeUndefined();
    expect(noteAuthor(undefined, [guest])).toBeUndefined();
  });

  it("links her name to her About page, and a guest's to their own Link", () => {
    expect(authorLink(megan)).toBe("/about");
    expect(authorLink({ ...megan, link: "https://denot.app/about" })).toBe("/about");
    expect(authorLink(guest)).toBe("https://ada.example");
    expect(authorLink({ ...guest, link: undefined })).toBeUndefined();
  });

  it("takes her portrait from her row, served by the media route, never Notion", () => {
    const portrait = portraitOf([megan]);
    expect(portrait).toMatchObject({ remote: true, at: 25 });
    expect(portrait?.src).toMatch(/^\/media\/[^/]+\/megan-aileen-williams/);
    expect(portraitUrl(portrait)).toMatch(/^https:\/\/denot\.app\/media\/.+\?w=1280$/);
  });

  it("goes without a portrait until there is one", () => {
    expect(portraitOf([])).toBeUndefined();
    expect(portraitOf([{ ...megan, image: undefined }])).toBeUndefined();
    expect(portraitUrl(undefined)).toBeUndefined();
  });
});
