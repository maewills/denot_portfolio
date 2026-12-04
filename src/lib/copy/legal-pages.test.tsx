/**
 * The privacy and terms pages drawn from Site Copy: with no Notion they say
 * what they said before, Notion's words replace the code's, and a ticked row
 * left blank removes a list item without leaving a gap.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import { DEFAULT_COPY } from "./site-copy";

const content = vi.hoisted(() => ({ current: { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {} } as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

async function draw(page: "privacy" | "terms", copy: SiteContent["copy"] = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workPictures: {}, workWords: {}, artPictures: {} };
  const mod = page === "privacy" ? await import("@/app/privacy/page") : await import("@/app/terms/page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const h1 = () => document.querySelector("h1")?.textContent;
const headings = () => [...document.querySelectorAll("h2, h3")].map((h) => h.textContent);
/** The items of the list after the paragraph that says `intro`. */
const itemsAfter = (intro: string) => {
  const p = [...document.querySelectorAll("p")].find((el) => el.textContent === intro);
  return [...(p?.nextElementSibling?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
};

afterEach(() => vi.resetModules());

describe("the privacy page", () => {
  it("says what it said before, with no Notion", async () => {
    await draw("privacy");
    expect(h1()).toBe(DEFAULT_COPY["privacy.title"]);
    expect(itemsAfter(DEFAULT_COPY["privacy.use.intro"])).toEqual([1, 2, 3, 4].map((n) => DEFAULT_COPY[`privacy.use.${n}` as keyof typeof DEFAULT_COPY]));
    // the cookies' names stay code inside Notion's sentences, and the settings button stays a button
    expect([...document.querySelectorAll("code")].map((c) => c.textContent)).toEqual(["ph_<id>_posthog", "_ga", "_ga_<id>"]);
    expect([...document.querySelectorAll("button")].map((b) => b.textContent)).toEqual([DEFAULT_COPY["cookie.settings"]]);
  });

  it("shows Notion's words, and drops a list item whose ticked row is blank", async () => {
    await draw("privacy", { "privacy.title": "Privacy, from Notion", "privacy.use.4": "", "privacy.use.title": "" });
    expect(h1()).toBe("Privacy, from Notion");
    expect(itemsAfter(DEFAULT_COPY["privacy.use.intro"])).toEqual([1, 2, 3].map((n) => DEFAULT_COPY[`privacy.use.${n}` as keyof typeof DEFAULT_COPY]));
    // a heading left blank keeps its words: only list items may go
    expect(headings()).toContain(DEFAULT_COPY["privacy.use.title"]);
  });
});

describe("the terms page", () => {
  it("keeps the date it was last updated, not the day it was built", async () => {
    await draw("terms");
    expect(document.body.textContent).toContain(DEFAULT_COPY["terms.updated"]);
    expect(DEFAULT_COPY["terms.updated"]).toBe("11/30/2026");
  });

  it("takes a new date from Notion", async () => {
    await draw("terms", { "terms.updated": "1 December 2026" });
    expect(document.body.textContent).toContain("1 December 2026");
  });
});
