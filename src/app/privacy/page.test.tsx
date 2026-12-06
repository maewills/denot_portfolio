/**
 * The privacy page drawn from Site Copy: with no Notion it says what it said
 * before, Notion's words replace the code's, and a ticked row left blank
 * removes a list item without leaving a gap. A Page row's body
 * (src/lib/pages/outlined-pages.ts) gives a list whole, however long, a
 * section a new title and an item a new bold label.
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

const h1 = () => document.querySelector("h1")?.textContent;
const headings = () => [...document.querySelectorAll("h2, h3")].map((h) => h.textContent);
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
const bli = (label: string, rest: string) => block("bulleted_list_item", [{ plain_text: label, annotations: { bold: true } }, { plain_text: rest }]);
const hr = () => block("divider", []);

describe("the privacy page", () => {
  it("says what it said before, with no Notion", async () => {
    await draw();
    expect(h1()).toBe(DEFAULT_COPY["privacy.title"]);
    expect(itemsAfter(DEFAULT_COPY["privacy.use.intro"])).toEqual([1, 2, 3, 4].map((n) => DEFAULT_COPY[`privacy.use.${n}` as keyof typeof DEFAULT_COPY]));
    // the cookies' names stay code inside Notion's sentences, and the settings button stays a button
    expect([...document.querySelectorAll("code")].map((c) => c.textContent)).toEqual(["ph_<id>_posthog", "_ga", "_ga_<id>"]);
    expect([...document.querySelectorAll("button")].map((b) => b.textContent)).toEqual([DEFAULT_COPY["cookie.settings"]]);
  });

  it("shows Notion's words, and drops a list item whose ticked row is blank", async () => {
    await draw({ "privacy.title": "Privacy, from Notion", "privacy.use.4": "", "privacy.use.title": "" });
    expect(h1()).toBe("Privacy, from Notion");
    expect(itemsAfter(DEFAULT_COPY["privacy.use.intro"])).toEqual([1, 2, 3].map((n) => DEFAULT_COPY[`privacy.use.${n}` as keyof typeof DEFAULT_COPY]));
    // a heading left blank keeps its words: only list items may go
    expect(headings()).toContain(DEFAULT_COPY["privacy.use.title"]);
  });
});

describe("the privacy page with a Page row of its own", () => {
  it("draws the body's list whole, however long, its section titles, bold labels and closing words, and the rest as it was", async () => {
    const body = readPageBody([
      h2("What We Keep"),
      bli("Server logs:", " Our host keeps a short log of each visit."),
      h2("How We Use Information"),
      ...Array.from({ length: 6 }, (_, i) => li(`Use ${i + 1}`)),
      hr(),
      p("This policy changes only when the site does."),
    ]);
    await draw(withPageBodies({ "privacy.use.4": "" }, { privacy: body }));
    expect(headings()).toContain("What We Keep");
    expect(headings()).not.toContain(DEFAULT_COPY["privacy.collect.title"]);
    expect(itemsAfter(DEFAULT_COPY["privacy.use.intro"])).toEqual(Array.from({ length: 6 }, (_, i) => `Use ${i + 1}`));
    const collected = [...(document.querySelector("ul")?.querySelectorAll("li") ?? [])];
    expect(collected.map((item) => item.querySelector("strong")?.textContent)).toEqual([
      "Server logs:",
      DEFAULT_COPY["privacy.collect.cookies.label"],
      DEFAULT_COPY["privacy.collect.analytics.label"],
    ]);
    expect(collected[0].textContent).toBe("Server logs: Our host keeps a short log of each visit.");
    expect(document.body.textContent).toContain("This policy changes only when the site does.");
    expect(document.body.textContent).not.toContain(DEFAULT_COPY["privacy.footnote"]);
    // what the body leaves out keeps its words
    expect(h1()).toBe(DEFAULT_COPY["privacy.title"]);
    expect(itemsAfter(DEFAULT_COPY["privacy.rights.intro"])).toEqual([1, 2, 3, 4, 5].map((n) => DEFAULT_COPY[`privacy.rights.${n}` as keyof typeof DEFAULT_COPY]));
    expect(document.body.textContent).toContain(DEFAULT_COPY["privacy.contact.email"]);
  });
});
