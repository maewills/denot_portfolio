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

import { WORK_PATH } from "@/lib/site/person";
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
