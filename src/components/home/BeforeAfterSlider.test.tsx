/**
 * The Experience Design slider's page (BeforeAfterSlider.tsx and its
 * stylesheet): its season's own colour, solid, with a wash the whole height
 * of it under its words, and the world's great letters seen through it as a
 * ghost that is faint under the words and strong beside them. The colours
 * are proven to read in every season by the token tests
 * (src/lib/season/tokens/tokens-css.test.ts); this holds the stylesheet to
 * what those tests assume, and the cat to its share of the screen.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { BeforeAfterSlider } from "@/components/home/BeforeAfterSlider";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { media, rule, stylesheet, uses } from "@/test/css";
import { headOf, preloadedImages } from "@/test/head";
import { GHOST_UNDER_WORDS } from "@/lib/season/tokens/palette";

// the edge's motion runs only in the browser, after drawing
vi.mock("@/lib/gsap", () => ({ gsap: {}, ScrollTrigger: {}, SplitText: {} }));

const SHEET = "src/components/home/BeforeAfterSlider.module.css";
const sheet = stylesheet(SHEET);
const phone = media(sheet, "(max-width: 767px)");
const SHOUTED = [1, 2, 3, 4, 5, 6].map((n) => DEFAULT_COPY[`xd.before.${n}` as keyof typeof DEFAULT_COPY]);

/** The value of a custom property, its white space made one space. */
const flat = (value: string) => value.replace(/\s+/g, " ").trim();

describe("the slider's page", () => {
  beforeAll(() => {
    document.body.innerHTML = renderToStaticMarkup(<BeforeAfterSlider words={resolveCopy({}, HOME_SLOTS)} />);
  });

  it("draws the world's six words in the world, one paragraph a word or two to a line, and their ghost on the page, hidden from a screen reader", () => {
    const world = document.querySelector(".img-wrap.is-before")!;
    const page = document.querySelector(".img-wrap.is-after")!;
    const ghost = page.querySelector(".xd-ghost")!;
    // read as the sentence they are, not six paragraphs
    expect(world.querySelectorAll("p")).toHaveLength(1);
    expect(world.querySelector("p")!.textContent).toBe(SHOUTED.join(" "));
    expect([...world.querySelectorAll("p > span")].map((line) => line.textContent)).toEqual(SHOUTED);
    expect([...ghost.querySelectorAll("p > span")].map((line) => line.textContent)).toEqual(SHOUTED);
    expect(ghost.getAttribute("aria-hidden")).toBe("true");
    // laid out by the world's own rule, so the two line up letter for letter
    const worldClass = [...world.classList].find((name) => name !== "img-wrap" && name !== "is-before")!;
    expect(ghost.classList.contains(worldClass)).toBe(true);
    // the ghost lies under the page's words, and the boxed veil is gone
    expect(ghost.compareDocumentPosition(page.querySelector(".xd-words")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector(".xd-veil")).toBeNull();
  });

  it("is a slider named for what it does, saying where its edge rests in words, before any script", () => {
    const area = document.querySelector("[role=slider]")!;
    expect(area.getAttribute("aria-label")).toBe(DEFAULT_COPY["xd.handle.alt"]);
    expect(area.getAttribute("aria-valuenow")).toBe("70");
    expect(area.getAttribute("aria-valuetext")).toBe("70% page, 30% world beneath");
  });

  it("fetches its sign up front but low, so it is not preloaded in the head ahead of the page's scripts", () => {
    const sign = document.querySelector<HTMLImageElement>('.slide-sign img[src="/slider/sign.webp"]')!;
    expect(sign.getAttribute("fetchpriority")).toBe("low");
    expect(sign.getAttribute("loading")).toBeNull();
    expect(preloadedImages(headOf(<BeforeAfterSlider words={resolveCopy({}, HOME_SLOTS)} />))).not.toContain("/slider/sign.webp");
  });

  it("sets one flourish, between the lead and the ifs, and none under them: the closing line follows the last if", () => {
    const words = document.querySelector(".xd-words")!;
    const flourishes = words.querySelectorAll(".orn-flourish");
    expect(flourishes).toHaveLength(1);
    const paragraphs = [...words.querySelectorAll("p")];
    const lead = paragraphs.find((p) => p.textContent === DEFAULT_COPY["xd.lead"])!;
    const ifs = paragraphs.filter((p) => p.textContent!.startsWith("If you"));
    expect(ifs).toHaveLength(3);
    const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(lead, flourishes[0])).toBe(true);
    expect(follows(flourishes[0], ifs[0])).toBe(true);
    // nothing drawn after the ifs before the closing line
    expect(ifs[2].parentElement!.nextElementSibling).toBeNull();
    expect(paragraphs.map((p) => p.textContent).slice(-2)).toEqual([DEFAULT_COPY["xd.if.3"], DEFAULT_COPY["xd.closing"]]);
    expect(() => rule(sheet, ".flourishBelow")).toThrow();
  });

  it("is solid: the dark world under it never shows through its colour", () => {
    const after = rule(sheet, ".after");
    const fill = flat(after.background);
    expect(fill).toMatch(/^linear-gradient\(/);
    // every stop opaque: no "/ alpha" on any colour
    expect(fill).not.toMatch(/\/\s*[\d.]/);
    expect(after["background-color"]).toBeUndefined();
  });

  it("holds the wash under the words the whole height of the page, then eases it into the panel's colour", () => {
    const fill = flat(rule(sheet, ".after").background);
    expect(fill).toBe(
      "linear-gradient( 90deg, rgb(var(--slider-veil-rgb)) 0%, rgb(var(--slider-veil-rgb)) var(--words-end), rgb(var(--slider-after-rgb)) var(--wash-end) )",
    );
    // a horizontal wash only: nothing fades it at the top or the foot
    expect(uses(sheet, "180deg")).toEqual([]);
  });

  it("knows where the words end, on a computer and on a phone", () => {
    const words = rule(sheet, ".words");
    expect(flat(rule(sheet, ".after")["--words-end"])).toBe(`calc(${words.left} + ${words["max-width"]})`);
    const phoneWords = rule(phone, ".words");
    expect(flat(rule(phone, ".after")["--words-end"])).toBe(`calc(${phoneWords.left} + ${phoneWords["max-width"]})`);
  });

  it("keeps the ghost under the words at the strength the colour maths proves readable, and stronger beside them", () => {
    const after = rule(sheet, ".after");
    expect(Number(after["--ghost-under"])).toBe(GHOST_UNDER_WORDS);
    expect(Number(after["--ghost-beside"])).toBeGreaterThan(GHOST_UNDER_WORDS);
    const ghost = rule(sheet, ".ghost");
    const mask = flat(ghost["mask-image"]);
    expect(mask).toBe(
      "linear-gradient( 90deg, rgb(0 0 0 / var(--ghost-under)) 0%, rgb(0 0 0 / var(--ghost-under)) var(--words-end), rgb(0 0 0 / var(--ghost-beside)) var(--ghost-end) )",
    );
    expect(flat(ghost["-webkit-mask-image"])).toBe(mask);
    // the ghost is the paper's colour alone: no glow, and none of the world's dark behind it
    expect(rule(sheet, ".ghost .word")["text-shadow"]).toBe("none");
    expect(ghost.background).toBe("none");
  });
});

describe("the cat", () => {
  it("is its drawn 1152px on a laptop and grows with a wider screen, as far as the height allows", () => {
    const cat = rule(sheet, ".cat");
    expect(flat(cat["--cat"])).toBe("clamp(1152px, min(80vw, 135vh), 2000px)");
    expect(cat.width).toBe("var(--cat)");
    expect(cat.height).toBe("var(--cat)");
  });

  it("keeps its place as it grows: 200px and 300px past the corner at 1152px", () => {
    const cat = rule(sheet, ".cat");
    const factor = (value: string) => Number(value.match(/var\(--cat\) \* (-[\d.]+)/)![1]);
    expect(1152 * factor(cat.right)).toBeCloseTo(-200, 0);
    expect(1152 * factor(cat.bottom)).toBeCloseTo(-300, 0);
  });

  it("is 380px on a phone, as before", () => {
    const cat = rule(phone, ".cat");
    expect(cat["--cat"]).toBe("380px");
    expect(cat.right).toBe("-40px");
    expect(cat.bottom).toBe("-40px");
  });
});
