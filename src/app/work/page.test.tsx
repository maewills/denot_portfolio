/**
 * The Work page: a book of the work, each theme a chapter with its case
 * studies and then its other work, every plate numbered through the whole
 * page and listed on the contents page, each leading to its case study.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { EMPTY, type SiteContent } from "@/lib/content/store";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", async (actual) => ({ ...(await actual<object>()), getSiteContent: async () => content.current }));
// the page's own frame (nav, footer, motion) is not what is tested here
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { ABOUT_PATH, WORK_PATH } from "@/lib/site/person";
import WorkPage, { generateMetadata } from "./page";

function given(more: Partial<SiteContent> = {}) {
  content.current = { ...EMPTY, ...more };
}

async function draw() {
  document.body.innerHTML = renderToStaticMarkup(await WorkPage());
}

const $ = (selector: string) => document.querySelector(selector);
const $$ = (selector: string) => [...document.querySelectorAll(selector)];
const text = (node: Element | null) => node?.textContent?.trim() ?? "";

describe("the Work page", () => {
  it("numbers its chapters and plates in Roman numerals, through the whole page", async () => {
    given();
    await draw();
    const chapters = $$(".pg-chapter-no").map(text);
    expect(chapters.length).toBeGreaterThan(1);
    expect(chapters[0]).toContain("I");
    expect(chapters[1]).toContain("II");
    const plates = $$(".pg-folio figcaption").map((caption) => caption.firstChild?.textContent ?? "");
    expect(plates.length).toBeGreaterThan(chapters.length);
    // one count across every chapter, never starting again
    expect(new Set(plates).size).toBe(plates.length);
    expect(plates.slice(0, 4).map((plate) => plate.split(" ").at(-1))).toEqual(["I", "II", "III", "IV"]);
  });

  it("lists every plate on the contents page, each a link to its plate", async () => {
    given();
    await draw();
    const listed = $$(".pg-toc-list a").map((link) => link.getAttribute("href")!.slice(1));
    const plates = $$("article.pg-folio").map((plate) => plate.id);
    expect(listed).toEqual(plates);
    for (const chapter of $$(".pg-toc-ch")) expect($(chapter.getAttribute("href")!)).not.toBeNull();
  });

  it("leads every plate to its case study under the Work path", async () => {
    given();
    await draw();
    for (const plate of $$("article.pg-folio")) {
      const way = plate.querySelector(".pg-folio-text a.btn") as HTMLAnchorElement;
      expect(way.getAttribute("href"), plate.id).toMatch(new RegExp(`^${WORK_PATH}/`));
    }
  });

  it("puts a case study numbered in Notion first in its chapter", async () => {
    given();
    await draw();
    const before = $$("article.pg-folio:not(.pg-entry)").map((plate) => plate.id);
    const last = before.at(-1)!;
    given({ workOrder: { [last]: 1 } });
    await draw();
    const after = $$("article.pg-folio:not(.pg-entry)").map((plate) => plate.id);
    expect(after).toHaveLength(before.length);
    const chapterOf = (id: string) => document.getElementById(id)!.closest(".pg-chapter")!;
    const studiesInChapter = [...chapterOf(last).querySelectorAll("article.pg-folio:not(.pg-entry)")].map((plate) => plate.id);
    expect(studiesInChapter[0]).toBe(last);
  });

  it("says Notion's words over the code's", async () => {
    given({ copy: { "portfolio.ui.title": "Things I have made" } });
    await draw();
    expect(text($("h1"))).toBe("Things I have made");
  });

  it("ends on a postscript, as the About page does, leading to About: her mark, a line, her own tagline, and the way there", async () => {
    given({ copy: { "profile.tagline": "Her tagline, from her About page." } });
    await draw();
    const ps = $("section.pg-ps")!;
    // the last part of the page, after every chapter, named for screen readers by its line
    expect($$("main > section").at(-1)).toBe(ps);
    expect(ps.compareDocumentPosition($$(".pg-chapter").at(-1)!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(ps.getAttribute("aria-labelledby")).toBe("postscript");
    expect(text(ps.querySelector("h2#postscript"))).toBe(DEFAULT_COPY["portfolio.ui.ps.line"]);
    // the mark, pencilled in, slowly: hidden from screen readers, which read the line
    const mark = ps.querySelector(".pg-ps-mark")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(text(mark.querySelector(".handwritten.pg-ps-hand"))).toBe(DEFAULT_COPY["portfolio.ui.ps.mark"]);
    expect(mark.querySelector<HTMLElement>(".pg-ps-hand")!.style.getPropertyValue("--hw-wait")).toBe("400ms");
    // the note is her tagline as her About page has it, so the two never disagree
    expect(text(ps.querySelector(".pg-ps-note"))).toBe("Her tagline, from her About page.");
    const links = [...ps.querySelectorAll("a")];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe(ABOUT_PATH);
    expect(text(links[0])).toBe(DEFAULT_COPY["portfolio.ui.ps.link"]);
    expect(links[0].querySelector(".pencil-arrow")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("says the postscript as Notion does", async () => {
    given({ copy: { "portfolio.ui.ps.mark": "PS", "portfolio.ui.ps.line": "She has a page of her own.", "portfolio.ui.ps.link": "Meet her" } });
    await draw();
    const ps = $("section.pg-ps")!;
    expect(text(ps.querySelector(".pg-ps-hand"))).toBe("PS");
    expect(text(ps.querySelector("h2"))).toBe("She has a page of her own.");
    expect(text(ps.querySelector("a"))).toBe("Meet her");
  });

  it("carries the index's structured data", async () => {
    given();
    await draw();
    const data = JSON.parse($('script[type="application/ld+json"]')!.textContent!);
    expect(data).toBeTypeOf("object");
  });

  it("gives the page's metadata, at the Work path", async () => {
    given();
    const meta = await generateMetadata();
    expect(meta.alternates?.canonical).toContain(WORK_PATH);
    expect(meta.title).toBeTruthy();
  });
});
