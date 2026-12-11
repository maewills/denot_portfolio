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
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { ART_PATH, PERSON, PROFILES } from "@/lib/site/person";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) is drawn and tested on its own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));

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
    // Elsewhere's profile line, from a body written before it had a Contact part, names the profile in the box
    const github = document.querySelector('.pg-facts a[data-social="github"]');
    expect(github?.getAttribute("href")).toBe(PROFILES[0].href);
    expect(github?.textContent).toBe("octo");
    expect(github?.nextElementSibling?.textContent).toBe("Code");
  });

  it("sets her own words as a quote with nothing under them: no label saying whose they are", async () => {
    // a Site Copy row left over from the old "In her words" label is read no more
    await draw({}, { "profile.ui.quoteBy": "In her words" });
    const quote = document.querySelector("blockquote.pg-quote")!;
    expect(quote.querySelectorAll("p").length).toBeGreaterThan(0);
    expect([...quote.children].map((child) => child.tagName)).not.toContain("FOOTER");
    expect(document.body.textContent).not.toContain("In her words");
  });

  it("ends on one postscript that leads to Field Notes: her mark, a line, Field Notes' own intro, and the way there", async () => {
    await draw({}, { "field-notes.intro": "Her intro, from Field Notes' row." });
    const ps = document.querySelector("section.pg-ps")!;
    // the last part of the page, named for screen readers by its line
    expect(document.querySelector(".pg-about > section:last-of-type")).toBe(ps);
    expect(ps.getAttribute("aria-labelledby")).toBe("postscript");
    expect(ps.querySelector("h2#postscript")?.textContent).toBe(DEFAULT_COPY["profile.ui.ps.line"]);
    // the mark, pencilled in: hidden from screen readers, which read the line
    const mark = ps.querySelector(".pg-ps-mark")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.querySelector(".handwritten.pg-ps-hand")?.textContent).toBe(DEFAULT_COPY["profile.ui.ps.mark"]);
    // written slowly, once the flourish above has come in: four strokes would otherwise be done before they are seen
    const hand = mark.querySelector<HTMLElement>(".pg-ps-hand")!;
    expect(hand.style.getPropertyValue("--hw-wait")).toBe("400ms");
    expect(hand.style.getPropertyValue("--hw-stroke")).toBe("450ms");
    expect(ps.querySelector(".pg-ps-note")?.textContent).toBe("Her intro, from Field Notes' row.");
    const links = [...ps.querySelectorAll("a")];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/field-notes");
    expect(links[0].getAttribute("target")).toBeNull();
    expect(links[0].textContent).toBe(DEFAULT_COPY["profile.ui.ps.link"]);
    expect(links[0].querySelector(".pencil-arrow")?.getAttribute("aria-hidden")).toBe("true");
    expect(ps.querySelector(".pg-updated time")?.getAttribute("dateTime")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Elsewhere is gone: Selected work names the work once, and the box above her profiles
    expect(document.querySelector("#elsewhere")).toBeNull();
    expect(document.querySelectorAll('a[href^="https://www.starboardmanifest.com"], a[href^="https://deadgoodclub.com"]')).toHaveLength(0);
  });

  it("says the postscript as Notion does, from the body's P.S. part", async () => {
    await draw({ about: body(h2("P.S."), p("Everything I learn goes in the notes."), p("Link: Open the notebook")) }, { "profile.ui.ps.mark": "PS" });
    const ps = document.querySelector("section.pg-ps")!;
    expect(ps.querySelector(".pg-ps-hand")?.textContent).toBe("PS");
    expect(ps.querySelector("h2")?.textContent).toBe("Everything I learn goes in the notes.");
    expect(ps.querySelector("a")?.textContent).toBe("Open the notebook");
  });

  it("gives the ways to reach her between the corners: her address, then each profile she posts on, and nothing else", async () => {
    await draw({});
    const box = document.querySelector(".pg-bio dl.pg-facts")!;
    const primary = PROFILES.filter((profile) => profile.primary);
    expect(primary.length).toBeLessThan(PROFILES.length);
    expect(texts("dt", box)).toEqual([DEFAULT_COPY["profile.ui.facts.contact"], ...primary.map((profile) => profile.label)]);
    const [mail, ...links] = [...box.querySelectorAll("dd > a")];
    expect(mail.getAttribute("href")).toBe(`mailto:${PERSON.email}`);
    expect(mail.textContent).toBe(PERSON.email);
    expect(mail.querySelector('svg[data-icon="mail"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(links).toHaveLength(primary.length);
    links.forEach((link, i) => {
      const profile = primary[i];
      expect(link.getAttribute("href")).toBe(profile.href);
      // hers, said to search engines; opened apart; counted as social_clicked
      expect(link.getAttribute("rel")).toBe("me noopener");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("data-social")).toBe(profile.id);
      expect(link.textContent).toBe(profile.handle);
      expect(link.querySelector(`svg[data-icon="${profile.id}"]`)?.getAttribute("aria-hidden")).toBe("true");
      expect(link.nextElementSibling?.className).toBe("pg-facts-note");
      expect(link.nextElementSibling?.textContent).toBe(profile.note);
    });
    // the dark "Follow" box is gone from this page: the box above says it once
    expect(document.querySelector(".pg-follow")).toBeNull();
    for (const gone of ["Full name", "Also known as", "Handle", "Based in", "Founder of"]) expect(texts("dt", box)).not.toContain(gone);
  });

  it("names each profile in the box as Notion does, from Site Copy or the body's Contact", async () => {
    await draw(
      { about: body(h2("Contact"), li("Code shelf (octo): Things I make")) },
      { "profile.ui.facts.contact": "Write to me", "profile.social.threads.note": "Sketches" },
    );
    const box = document.querySelector(".pg-facts")!;
    expect(texts("dt", box).slice(0, 2)).toEqual(["Write to me", "Code shelf"]);
    const github = box.querySelector('a[data-social="github"]')!;
    expect(github.textContent).toBe("octo");
    expect(github.nextElementSibling?.textContent).toBe("Things I make");
    expect(box.querySelector('a[data-social="threads"]')?.nextElementSibling?.textContent).toBe("Sketches");
  });
});
