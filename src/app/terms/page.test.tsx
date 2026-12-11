/**
 * The terms page drawn from Site Copy: the date it was last updated, Notion's
 * where it has one, and a Page row's body (src/lib/pages/outlined-pages.ts)
 * giving its lists whole.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import { withPageBodies } from "@/lib/pages/page-words";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

const content = vi.hoisted(() => ({ current: { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] } as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

async function draw(copy: SiteContent["copy"] = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

/** The items of the list after the paragraph that says `intro`. */
const itemsAfter = (intro: string) => {
  const p = [...document.querySelectorAll("p")].find((el) => el.textContent === intro);
  return [...(p?.nextElementSibling?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
};

afterEach(() => vi.resetModules());

type Run = { plain_text: string; annotations?: { bold?: boolean } };
const block = (type: string, runs: Run[]) => ({ id: type, type, [type]: { rich_text: runs } }) as unknown as ReadBlock;
const h2 = (text: string) => block("heading_2", [{ plain_text: text }]);
const p = (text: string) => block("paragraph", [{ plain_text: text }]);
const li = (text: string) => block("bulleted_list_item", [{ plain_text: text }]);

describe("the terms page", () => {
  it("keeps the date it was last updated, not the day it was built", async () => {
    await draw();
    expect(document.body.textContent).toContain(DEFAULT_COPY["terms.updated"]);
    expect(DEFAULT_COPY["terms.updated"]).toBe("11/30/2026");
  });

  it("takes a new date from Notion", async () => {
    await draw({ "terms.updated": "1 December 2026" });
    expect(document.body.textContent).toContain("1 December 2026");
  });

  it("draws the responsibilities a Page row's body gives, fewer than the code's, and its date", async () => {
    const body = readPageBody([p("Last updated: 2 December 2026"), h2("User Responsibilities"), li("Be kind"), li("Be lawful")]);
    await draw(withPageBodies({}, { terms: body }));
    expect(itemsAfter(DEFAULT_COPY["terms.responsibilities.intro"])).toEqual(["Be kind", "Be lawful"]);
    expect(document.body.textContent).toContain("2 December 2026");
    expect(document.body.textContent).not.toContain(DEFAULT_COPY["terms.updated"]);
  });
});
