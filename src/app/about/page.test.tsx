/**
 * The About page as a Page row's body has it (src/lib/pages/page-words.ts):
 * the body's words, each facet and profile on its own link.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { SiteCopy } from "@/lib/copy/slots";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { withPageBodies } from "@/lib/pages/page-words";
import { ART_PATH, PERSON, PROFILES } from "@/lib/site/person";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) and the Follow block are drawn and tested on their own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/FollowBlock", () => ({ FollowBlock: () => null }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const h2 = (text: string) => block("heading_2", text);
const h3 = (text: string) => block("heading_3", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** The page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(bodies: Record<string, PageBody>, copy: SiteCopy = {}) {
  content.current = { notes: [], people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the About page", () => {
  it("draws the body's words, each facet on its own link whatever order the body tells them in", async () => {
    await draw({
      about: body(
        p("Job title: Maker of things"),
        p("Roles: Maker, Writer"),
        p("A tagline."),
        h2("In short"),
        p("One sentence about her."),
        h2("Founder, builder, designer, artist"),
        h3("Artist"),
        p("Heading: Pictures and dance"),
        p("She draws."),
        p("Link: See the art"),
        h3("Founder"),
        p("Heading: Studios"),
        h2("Questions"),
        h3("Who?"),
        p("Her."),
        h2("Elsewhere"),
        li("GitHub (octo): Code"),
      ),
    });
    expect(document.querySelector(".pg-title-sub")?.textContent).toBe("Maker of things");
    expect(texts(".pg-title-head .pg-roles span")).toEqual(["Maker", "Writer"]);
    expect(document.querySelector(".pg-title-foot .page-intro")?.textContent).toBe("A tagline.");
    expect(document.querySelector(".pg-bio .pg-lede")?.textContent).toBe("One sentence about her.");
    const facets = [...document.querySelectorAll(".pg-facet")];
    // the page keeps its own order; the body's words go to their own facet
    expect(facets.map((facet) => facet.querySelector(".pg-facet-role")?.textContent)).toEqual(["Founder", "Builder", "Designer", "Artist"]);
    expect(facets[3].querySelector(".pg-facet-heading")?.textContent).toBe("Pictures and dance");
    expect(texts(".pg-body", facets[3])).toEqual(["She draws."]);
    expect(facets[3].querySelector("a")?.getAttribute("href")).toBe(ART_PATH);
    expect(facets[3].querySelector("a")?.textContent).toBe("See the art");
    // its words carry their own pencil line, so a line they wrap onto keeps one
    expect(facets[3].querySelector("a > .pencil-underline")?.textContent).toBe("See the art");
    expect(facets[0].querySelector(".pg-facet-heading")?.textContent).toBe("Studios");
    expect(texts(".pg-body", facets[0])).toEqual(PERSON.facets[0].body);
    expect(texts(".pg-questions dt")).toEqual(["Who?"]);
    expect(texts(".pg-questions dd")).toEqual(["Her."]);
    const github = document.querySelector('#elsewhere ~ ul a[data-social="github"]');
    expect(github?.getAttribute("href")).toBe(PROFILES[0].href);
    expect(texts(".pg-list-note", github!)).toEqual(["octo · Code"]);
  });
});
