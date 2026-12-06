/**
 * A note on the Field Notes shelf (src/components/field-notes/FieldNoteCard.tsx):
 * the whole card a link to the note, its cover through /media/ (fetched
 * first only on the card a page opens on), the date, the title at the
 * heading level asked for, its line and its tags.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { makeT, type T } from "@/lib/copy/words";
import type { FieldNote } from "@/lib/notion/rows";
import { FieldNoteCard } from "./FieldNoteCard";

const t = makeT({ "field-notes.card.more": "Read the note" });

const NOTE: FieldNote = {
  id: "11111111-1111-1111-1111-111111111111",
  title: "Haunting the grid",
  slug: "haunting-the-grid",
  description: "A layout that breathes.",
  date: "2026-11-04",
  created: "2026-10-01T09:00:00.000Z",
  lastEdited: "2026-11-05T09:00:00.000Z",
  category: { name: "Process", color: "default" },
  tags: [
    { name: "CSS", color: "orange" },
    { name: "Grids", color: "teal" as never },
  ],
  featured: false,
  cover: { owner: "page", id: "11111111111111111111111111111111", field: "cover", v: "v1", name: "grid.jpg" },
  font: "default",
  fullWidth: false,
} as FieldNote;

function draw(note: Partial<FieldNote> = {}, props: { feature?: boolean; lead?: boolean; headingLevel?: 2 | 3; t?: T } = {}) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<FieldNoteCard note={{ ...NOTE, ...note }} t={props.t ?? t} {...props} />);
  return host;
}

describe("FieldNoteCard", () => {
  it("is one link to the note, revealed on scroll", () => {
    const host = draw();
    const article = host.querySelector("article")!;
    expect(article.className).toBe("fn-card");
    expect(article.hasAttribute("data-fn-reveal")).toBe(true);
    const links = host.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/field-notes/haunting-the-grid");
  });

  it("draws the title, its line, its category and the published day", () => {
    const host = draw();
    expect(host.querySelector("h2.fn-card-title")!.textContent).toBe("Haunting the grid");
    expect(host.querySelector(".fn-card-desc")!.textContent).toBe("A layout that breathes.");
    expect(host.querySelector(".fn-card-category")!.textContent).toBe("Process");
    const time = host.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe("2026-11-04");
    expect(time.textContent).toBe("4 November 2026");
  });

  it("dates a note with no published date by when it was made", () => {
    const time = draw({ date: undefined }).querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe("2026-10-01T09:00:00.000Z");
    expect(time.textContent).toBe("1 October 2026");
  });

  it("titles the card at the heading level asked for", () => {
    const host = draw({}, { headingLevel: 3 });
    expect(host.querySelector("h2")).toBeNull();
    expect(host.querySelector("h3.fn-card-title")!.textContent).toBe("Haunting the grid");
  });

  it("leaves out the category, line, tags and cover a note does not have", () => {
    const host = draw({ category: undefined, description: "", tags: [], cover: undefined });
    expect(host.querySelector(".fn-card-category")).toBeNull();
    expect(host.querySelector(".fn-card-desc")).toBeNull();
    expect(host.querySelector(".fn-card-tags")).toBeNull();
    expect(host.querySelector(".fn-card-cover")).toBeNull();
    expect(host.querySelector("img")).toBeNull();
  });

  it("colours each tag, an unknown colour as the default", () => {
    const tags = [...draw().querySelectorAll(".fn-card-tags .fn-tag")];
    expect(tags.map((el) => [el.textContent, el.className])).toEqual([
      ["CSS", "fn-tag n-tag-orange"],
      ["Grids", "fn-tag n-tag-default"],
    ]);
  });

  it("serves the cover from the site, lazily, at the grid's sizes", () => {
    const img = draw().querySelector(".fn-card-cover img")!;
    expect(img.getAttribute("src")).toMatch(/^\/media\/[^/]+\/grid\.jpg\?w=1280$/);
    expect(img.getAttribute("sizes")).toBe("(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.hasAttribute("fetchpriority")).toBe(false);
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("style")).toBeNull();
  });

  it("draws a featured card large, and fetches the lead card's cover first", () => {
    const host = draw({}, { feature: true, lead: true });
    expect(host.querySelector("article")!.className).toBe("fn-card fn-card-feature");
    const img = host.querySelector("img")!;
    expect(img.getAttribute("sizes")).toBe("(min-width: 1024px) 560px, 100vw");
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.getAttribute("fetchpriority")).toBe("high");
  });

  it("cuts the cover where Notion says, the top included", () => {
    expect(draw({ coverAt: 30 }).querySelector("img")!.getAttribute("style")).toBe("object-position:50% 30%");
    expect(draw({ coverAt: 0 }).querySelector("img")!.getAttribute("style")).toBe("object-position:50% 0%");
  });

  it("drops an arrow typed at the end of the 'more' words, since the pencil draws one", () => {
    const more = (words: string) => draw({}, { t: makeT({ "field-notes.card.more": words }) }).querySelector(".fn-card-more")!;
    expect(more("Read on →").textContent).toBe("Read on");
    expect(more("Read on »").textContent).toBe("Read on");
    expect(more("Read → on").textContent).toBe("Read → on");
    expect(more("Read the note").getAttribute("aria-hidden")).toBe("true");
  });
});
