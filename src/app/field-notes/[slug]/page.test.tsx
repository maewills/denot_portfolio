/**
 * A field note at its own address: found by its slug, drawn with its words,
 * byline, tags and neighbours, its metadata from the same row, and a 404 for
 * a note that is not live (or a failure while Notion could not be read).
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { ReadBlock } from "@/lib/notion/blocks";
import type { FieldNote, Person } from "@/lib/notion/rows";

const content = vi.hoisted(() => ({ current: {} as SiteContent, body: vi.fn() }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current, getNoteBody: content.body }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
// the frame's nav, motion and the follow block are not what is tested here
vi.mock("@/components/field-notes/FieldNotesFrame", () => ({
  FieldNotesFrame: ({ children, date }: { children: ReactNode; date?: string }) => <div data-frame-date={date}>{children}</div>,
}));
vi.mock("@/components/FollowBlock", () => ({ FollowBlock: () => null }));
vi.mock("@/components/field-notes/FieldNoteTracker", () => ({
  FieldNoteTracker: ({ slug, tags }: { slug: string; tags: string[] }) => <i data-tracker={slug} data-tags={tags.join("|")} />,
}));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import FieldNotePage, { generateMetadata, generateStaticParams } from "./page";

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

const para = (text: string): ReadBlock => ({
  id: `b-${text.length}`,
  type: "paragraph",
  paragraph: { rich_text: [{ type: "text", plain_text: text, text: { content: text }, annotations: {} }] },
});

function given(notes: FieldNote[], over: Partial<SiteContent> = {}) {
  content.current = { notes, people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [], ...over };
}

const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function draw(slug: string) {
  document.body.innerHTML = renderToStaticMarkup(await FieldNotePage(props(slug)));
}

const $ = (selector: string) => document.querySelector(selector);

beforeEach(() => {
  content.body.mockReset();
  content.body.mockResolvedValue([para("one two three four five")]);
});

describe("generateStaticParams", () => {
  it("builds a page for each live note only, not one dated in the future", async () => {
    given([note("old"), note("future", { date: "2999-01-01" }), note("newer", { date: "2026-02-01" })]);
    const params = await generateStaticParams();
    expect(params.map((p) => p.slug).sort()).toEqual(["newer", "old"]);
  });
});

describe("the note's page", () => {
  it("draws the note's title, its standfirst, its date, reading time and the site author's byline", async () => {
    given([note("hello", { description: "A short standfirst.", date: "2026-03-04" })]);
    await draw("hello");
    expect($("h1")?.textContent).toBe("Title of hello");
    expect($(".fn-standfirst")?.textContent).toBe("A short standfirst.");
    expect($("time")?.getAttribute("datetime")).toMatch(/^2026-03-04/);
    expect($("time")?.textContent).toBe("4 March 2026");
    expect($(".fn-article-meta")?.textContent).toContain("1 min read");
    expect($(".fn-article-meta")?.textContent).toContain(DEFAULT_COPY["field-notes.note.author"]);
    // the body is the one read for that note, and the frame is dated dd·mm·yy
    expect(content.body).toHaveBeenCalledWith(expect.objectContaining({ id: "hello-id" }));
    expect(document.body.textContent).toContain("one two three four five");
    expect($("[data-frame-date]")?.getAttribute("data-frame-date")).toBe("04·03·26");
    expect($("[data-tracker]")?.getAttribute("data-tracker")).toBe("hello");
  });

  it("leaves the standfirst out when the note has no description, and uses the category Notion gives", async () => {
    given([note("bare", { category: { name: "Essay", color: "default" } })]);
    await draw("bare");
    expect($(".fn-standfirst")).toBeNull();
    expect($(".section-label")?.textContent).toBe("Essay");
  });

  it("falls back to the code's category when the note has none", async () => {
    given([note("bare")]);
    await draw("bare");
    expect($(".section-label")?.textContent).toBe(DEFAULT_COPY["field-notes.note.category"]);
  });

  it("finds a note whose slug arrives percent-encoded", async () => {
    given([note("café")]);
    await draw(encodeURIComponent("café"));
    expect($("h1")?.textContent).toBe("Title of café");
  });

  it("links each tag to its tag page, and hands the tags to the tracker", async () => {
    given([note("tagged", { tags: [{ name: "Web Design", color: "blue" }, { name: "CSS", color: "default" }] })]);
    await draw("tagged");
    const links = [...document.querySelectorAll<HTMLAnchorElement>(".fn-article-tags a")];
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Web Design", "/field-notes/tag/web-design"],
      ["CSS", "/field-notes/tag/css"],
    ]);
    expect($("[data-tracker]")?.getAttribute("data-tags")).toBe("Web Design|CSS");
  });

  it("draws no tag list for a note without tags", async () => {
    given([note("plain")]);
    await draw("plain");
    expect($(".fn-article-tags")).toBeNull();
  });

  it("links to the newer and the older live note either side of it", async () => {
    given([note("a", { date: "2026-03-01" }), note("b", { date: "2026-02-01" }), note("c", { date: "2026-01-01" })]);
    await draw("b");
    expect($(".fn-pager-newer")?.getAttribute("href")).toBe("/field-notes/a");
    expect($(".fn-pager-newer .fn-pager-title")?.textContent).toBe("Title of a");
    expect($(".fn-pager-older")?.getAttribute("href")).toBe("/field-notes/c");
  });

  it("has only an older link at the newest note, and no pager for a note alone", async () => {
    given([note("a", { date: "2026-03-01" }), note("b", { date: "2026-02-01" })]);
    await draw("a");
    expect($(".fn-pager-newer")).toBeNull();
    expect($(".fn-pager-older")?.getAttribute("href")).toBe("/field-notes/b");

    given([note("alone")]);
    await draw("alone");
    expect($(".fn-pager")).toBeNull();
  });

  it("names another author's Person row, links off-site in a new tab, and shows their role and bio", async () => {
    const guest: Person = { name: "Ada Guest", role: "Illustrator", bio: "Draws things.", link: "https://ada.example" };
    given([note("guest", { author: "Ada Guest" })], { people: [guest] });
    await draw("guest");
    const byline = $(".fn-byline") as HTMLAnchorElement;
    expect(byline.textContent).toBe("Ada Guest");
    expect(byline.getAttribute("href")).toBe("https://ada.example");
    expect(byline.getAttribute("target")).toBe("_blank");
    expect(byline.getAttribute("rel")).toBe("author noopener");
    expect($(".fn-author-role")?.textContent).toBe("Illustrator");
    expect($(".fn-author-bio")?.textContent).toBe("Draws things.");
  });

  it("links an author with a path on this site in the same tab", async () => {
    given([note("local", { author: "Local Person" })], { people: [{ name: "Local Person", role: "", bio: "", link: "/about" }] });
    await draw("local");
    const byline = $(".fn-byline") as HTMLAnchorElement;
    expect(byline.getAttribute("href")).toBe("/about");
    expect(byline.getAttribute("target")).toBeNull();
    expect(byline.getAttribute("rel")).toBe("author");
    // no role or bio, no lines for them
    expect($(".fn-author-role")).toBeNull();
    expect($(".fn-author-bio")).toBeNull();
  });

  it("writes an author with no Person row as plain text, with no author box", async () => {
    given([note("stranger", { author: "Someone Else" })]);
    await draw("stranger");
    expect($(".fn-byline")).toBeNull();
    expect($(".fn-article-meta")?.textContent).toContain("Someone Else");
    expect($(".fn-author")).toBeNull();
  });

  it("uses the words Notion has for its slots over the code's", async () => {
    given([note("worded")], { copy: { "field-notes.note.minutes": "{minutes} minute stroll" } });
    await draw("worded");
    expect($(".fn-article-meta")?.textContent).toContain("1 minute stroll");
  });

  it("is a 404 for a slug no live note has, a future note included", async () => {
    given([note("future", { date: "2999-01-01" })]);
    await expect(FieldNotePage(props("future"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(FieldNotePage(props("nothing"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(content.body).not.toHaveBeenCalled();
  });

  it("fails rather than 404s when Notion could not be read", async () => {
    given([], { unread: true });
    await expect(FieldNotePage(props("maybe"))).rejects.toThrow(/could not be read/);
  });
});

describe("generateMetadata", () => {
  it("titles the page after the note, with its canonical address and article details", async () => {
    given([note("meta", { description: "Said in Notion.", tags: [{ name: "CSS", color: "default" }], author: "Ada" })]);
    const meta = await generateMetadata(props("meta"));
    expect(meta.title).toBe("Title of meta · Field Notes · Denot");
    expect(meta.description).toBe("Said in Notion.");
    expect(meta.alternates?.canonical).toBe("/field-notes/meta");
    expect(meta.openGraph).toMatchObject({ title: "Title of meta", type: "article", locale: "en_GB", url: "/field-notes/meta", authors: ["Ada"], tags: ["CSS"], modifiedTime: "2026-01-02T00:00:00.000Z" });
    // no picture anywhere: the note's own drawn card, its title as its alt text, on Open Graph and on X
    const card = { url: "https://denot.app/field-notes/meta/share-card", width: 1200, height: 630, alt: "Title of meta" };
    expect((meta.openGraph as { images?: unknown }).images).toEqual([card]);
    expect(meta.twitter).toEqual({ card: "summary_large_image", title: "Title of meta", description: "Said in Notion.", images: [{ url: card.url, alt: card.alt }] });
    expect(content.body).not.toHaveBeenCalled();
  });

  it("shows the picture it shares in its structured data: its drawn card when it has no cover", async () => {
    given([note("plain")]);
    content.body.mockResolvedValue([para("Words.")]);
    await draw("plain");
    const posts = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) => [JSON.parse(script.textContent ?? "null")].flat());
    expect(posts.find((data) => data?.["@type"] === "BlogPosting")).toMatchObject({ image: "https://denot.app/field-notes/plain/share-card" });
  });

  it("shares the note's own cover, on Open Graph and a large X card, and draws it at the top of the page", async () => {
    given([note("covered", { cover: { owner: "page", id: "covered-id", field: "cover", v: "1" }, coverAt: 30 })]);
    const meta = await generateMetadata(props("covered"));
    const [image] = (meta.openGraph as { images: { url: string }[] }).images;
    expect(image.url).toMatch(/^https:\/\/denot\.app\/media\/.*\?w=1280$/);
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [{ url: image.url }] });
    await draw("covered");
    expect(($(".fn-cover img") as HTMLImageElement).style.objectPosition).toBe("50% 30%");
  });

  it("describes a note without a description by its body's opening words", async () => {
    given([note("nodesc")]);
    content.body.mockResolvedValue([para("The opening of the body.")]);
    const meta = await generateMetadata(props("nodesc"));
    expect(meta.description).toBe("The opening of the body.");
    expect((meta.openGraph as { authors?: string[] }).authors).toEqual([DEFAULT_COPY["field-notes.note.author"]]);
  });

  it("leaves the description out when the body cannot be read, rather than failing", async () => {
    given([note("broken")]);
    content.body.mockRejectedValue(new Error("Notion is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const meta = await generateMetadata(props("broken"));
    expect(meta.description).toBeUndefined();
    expect(meta.title).toBe("Title of broken · Field Notes · Denot");
  });

  it("gives a missing note the Field Notes title and keeps it out of search", async () => {
    given([]);
    const meta = await generateMetadata(props("gone"));
    expect(meta).toEqual({ title: DEFAULT_COPY["meta.field-notes.title"], robots: { index: false } });
  });
});
