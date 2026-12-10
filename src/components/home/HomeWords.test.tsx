/**
 * The home page's sections drawn from a Page row's body (Slug `home`,
 * src/lib/pages/outlined-pages.ts): each section's words in the places the
 * design has, and a shorter list of the "Denot builds:" and "If..." lines
 * drawn without gaps.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BeforeAfterSlider } from "@/components/home/BeforeAfterSlider";
import { HowWeWork } from "@/components/home/HowWeWork";
import { Intro } from "@/components/home/Intro";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import { withPageBodies } from "@/lib/pages/page-words";

// the sections' motion runs only in the browser, after drawing
vi.mock("@/lib/gsap", () => ({ gsap: {}, ScrollTrigger: {}, SplitText: {} }));

const block = (type: string, text: string) => ({ id: text, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const h2 = (text: string) => block("heading_2", text);
const h3 = (text: string) => block("heading_3", text);
const p = (text: string) => block("paragraph", text);
const li = (text: string) => block("bulleted_list_item", text);
const q = (text: string) => block("quote", text);

/** The home page's words with this body over the code's. */
const words = (...blocks: ReadBlock[]) => resolveCopy(withPageBodies({}, { home: readPageBody(blocks) }), HOME_SLOTS);
const draw = (node: React.ReactElement) => {
  document.body.innerHTML = renderToStaticMarkup(node);
};
const texts = (selector: string) => [...document.querySelectorAll(selector)].map((el) => el.textContent);
/** Line breaks in About (the stamp's own lines aside): none, as its
 *  paragraphs are spaced by the stylesheet (globals.css, .about-copy). */
const BREAKS = "#about :not(.stamp) > br";

describe("the home page with a Page row of its own", () => {
  it("draws Intro's title, its builds whole and its card's lines in their places", () => {
    draw(<Intro words={words(h2("Intro"), p("Title: Spaces made to last."), h3("Denot builds:"), li("Apps"), li("Sites"), h3("Cards"), p("First."), p("Second."))} />);
    expect(document.body.textContent).toContain("Spaces made to last.");
    expect(texts("#intro ul li")).toEqual(["Apps", "Sites"]);
    expect(texts(".content-block p")).toEqual(["First.", "Second.", DEFAULT_COPY["intro.card.3"], DEFAULT_COPY["intro.card.4"]]);
    // the eyebrow label stays its Site Copy row
    expect(document.querySelector(".section-label")?.textContent).toBe(DEFAULT_COPY["intro.label"]);
  });

  it("sets Intro's card as a pencil edit: the quoted words struck, the turn underlined from the thing it finds", () => {
    draw(<Intro words={resolveCopy({}, HOME_SLOTS)} />);
    // the set-up reads whole, its quoted words in a pencil stroke of their own
    expect(document.querySelector(".intro-setup")?.textContent).toBe(DEFAULT_COPY["intro.card.1"]);
    expect(texts(".intro-setup .intro-struck")).toEqual(['"build the thing."']);
    // the turn reads whole, underlined from its first "the"
    expect(document.querySelector(".intro-turn")?.textContent).toBe(DEFAULT_COPY["intro.card.2"]);
    expect(texts(".intro-turn .pencil-underline")).toEqual(["the shape of it."]);
    // the lines that answer it, in order
    expect(texts(".intro-then")).toEqual([DEFAULT_COPY["intro.card.3"], DEFAULT_COPY["intro.card.4"]]);
    expect(document.querySelectorAll(".content-block.intro-edit")).toHaveLength(1);
  });

  it("strikes nothing in a set-up with no quoted words, underlines a whole turn with no article, and leaves out an emptied turn", () => {
    draw(<Intro words={words(h2("Intro"), h3("Cards"), p("We make things."), p("Finding answers."))} />);
    expect(document.querySelector(".intro-setup")?.textContent).toBe("We make things.");
    expect(document.querySelector(".intro-struck")).toBeNull();
    expect(texts(".intro-turn .pencil-underline")).toEqual(["Finding answers."]);

    draw(<Intro words={{ ...resolveCopy({}, HOME_SLOTS), "intro.card.2": "" }} />);
    expect(document.querySelector(".intro-turn")).toBeNull();
    expect(texts(".content-block p")).toEqual([DEFAULT_COPY["intro.card.1"], DEFAULT_COPY["intro.card.3"], DEFAULT_COPY["intro.card.4"]]);
  });

  it("draws About's title, paragraphs and pull quote in their places", () => {
    draw(<HowWeWork words={words(h2("About"), p("Title: A studio of one"), p("A new first paragraph."), q("A new pull quote."))} />);
    expect(document.body.textContent).toContain("A studio of one");
    expect(document.body.textContent).not.toContain(DEFAULT_COPY["about.title"]);
    expect(document.body.textContent).toContain("A new first paragraph.");
    expect(document.body.textContent).toContain(DEFAULT_COPY["about.body.2"]);
    expect(document.querySelector(".pull-quote")?.textContent).toBe("A new pull quote.");
  });

  it("draws only the About paragraphs with words: a line merged into another and unticked leaves no gap", () => {
    // all eight, side by side in one column, the pull quote after the fifth:
    // each paragraph's space from the next is the stylesheet's (globals.css,
    // .about-copy), never a line break drawn between them
    draw(<HowWeWork words={resolveCopy({}, HOME_SLOTS)} />);
    const all = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => DEFAULT_COPY[`about.body.${k}` as keyof typeof DEFAULT_COPY]);
    expect(texts("#about .text-body")).toEqual(all);
    expect(texts(".about-copy > .text-body")).toEqual(all);
    expect([...document.querySelectorAll(".about-copy > *")].map((el) => el.className.split(" ")[0])).toEqual([
      ...Array(5).fill("text-body"), "pull-quote", ...Array(3).fill("text-body"), "about-more", "about-card",
    ]);
    expect(document.querySelectorAll(BREAKS)).toHaveLength(0);
    // the link on carries its words in a pencil line of their own, line by line
    expect(document.querySelector(".about-more a.pg-more-link > .pencil-underline")?.textContent).toBe(DEFAULT_COPY["about.more"]);

    // her Site Copy rows: the second, fourth and fifth merged into the third, and the seventh unticked
    const merged = "Megan designs digital experiences. With a steady pull toward the vintage and the uncanny.";
    draw(<HowWeWork words={resolveCopy({ "about.body.2": "", "about.body.3": merged, "about.body.4": "", "about.body.5": "", "about.body.7": "" }, HOME_SLOTS)} />);
    expect(texts("#about .text-body")).toEqual([all[0], merged, all[5], all[7]]);
    // no paragraph left empty, and the lead still a paragraph's space from the next: siblings, as before
    expect([...document.querySelectorAll("#about p")].filter((el) => !el.textContent?.trim())).toEqual([]);
    expect(document.querySelector(".about-copy > .text-body + .text-body")?.textContent).toBe(merged);
    expect(document.querySelector(".pull-quote")?.textContent).toBe(DEFAULT_COPY["about.pullquote"]);

    // every paragraph emptied: no group drawn at all
    const none = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((k) => [`about.body.${k}`, ""]));
    draw(<HowWeWork words={resolveCopy(none, HOME_SLOTS)} />);
    expect(texts("#about .text-body")).toEqual([]);
    expect(document.querySelectorAll(BREAKS)).toHaveLength(0);
  });

  it("draws the Builds section's If lines the body gives, with no gap for the rest", () => {
    draw(<BeforeAfterSlider words={words(h2("Builds"), p("Digital spaces to enter."), li("If it has a point of view."), p("Built here."))} />);
    const body = document.body.textContent ?? "";
    expect(body).toContain("Digital spaces to enter.");
    expect(body).toContain("If it has a point of view.");
    expect(body).not.toContain(DEFAULT_COPY["xd.if.2"]);
    expect(body).toContain("Built here.");
    // and with no body, the code's three
    draw(<BeforeAfterSlider words={resolveCopy({}, HOME_SLOTS)} />);
    for (const n of [1, 2, 3] as const) expect(document.body.textContent).toContain(DEFAULT_COPY[`xd.if.${n}`]);
  });
});
