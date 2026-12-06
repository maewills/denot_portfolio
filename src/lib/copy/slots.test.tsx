// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { fillNodes } from "./nodes";
import { DEFAULT_COPY, HIDEABLE, defaultWords, type SlotKey } from "./site-copy";
import { copyReader, copyText, hasDefault, isHideable, resolveCopy, wordsFor, type SiteCopy } from "./slots";
import { fillIn } from "./reader";
import { makeT } from "./words";
import * as SURFACES from "./surfaces";

describe("a slot's words", () => {
  it("are a ticked row's words", () => {
    expect(copyText({ "hero.title": "Denot, from Notion" }, "hero.title")).toBe("Denot, from Notion");
  });

  it("are the code's words when there is no ticked row (unticked rows never reach the site)", () => {
    expect(copyText({}, "hero.title")).toBe(DEFAULT_COPY["hero.title"]);
    expect(copyText({ "hero.subtitle": "Another slot's words" }, "hero.title")).toBe(DEFAULT_COPY["hero.title"]);
  });

  it("are hidden by a ticked row left blank only where the page can go without them", () => {
    expect(isHideable("privacy.use.4")).toBe(true);
    expect(copyText({ "privacy.use.4": "" }, "privacy.use.4")).toBe("");
    expect(copyText({ "privacy.use.4": "   " }, "privacy.use.4")).toBe("");
    // a heading, a button, a link or metadata left blank keeps its words
    for (const key of ["privacy.title", "nav.links.work", "cookie.accept", "meta.site.title"] as const) {
      expect(isHideable(key)).toBe(false);
      expect(copyText({ [key]: "" }, key)).toBe(DEFAULT_COPY[key]);
    }
  });

  it("keep Notion's line breaks and inner spacing", () => {
    expect(copyText({ "about.body.1": "One line\nand the next" }, "about.body.1")).toBe("One line\nand the next");
  });

  it("are the code's words for a slot made from a data file, too", () => {
    expect(copyText({}, "book.project.starboard.name")).toBe(DEFAULT_COPY["book.project.starboard.name"]);
    expect(copyText({ "book.project.starboard.name": "Starboard, from Notion" }, "book.project.starboard.name")).toBe("Starboard, from Notion");
  });

  it("are read the same through a copy reader", () => {
    const copy = { "hero.title": "Denot, from Notion", "privacy.use.4": "" };
    const t = copyReader(copy);
    for (const key of ["hero.title", "privacy.use.4", "meta.site.title"] as const) expect(t(key)).toBe(copyText(copy, key));
  });
});

describe("resolveCopy", () => {
  const copy: SiteCopy = { "hero.title": "From Notion", "privacy.use.1": "", "nav.links.work": "" };

  it("hands a component the final words of exactly the slots it asked for", () => {
    const words = resolveCopy(copy, ["hero.", "cookie.settings"]);
    expect(Object.keys(words).every((k) => k.startsWith("hero.") || k === "cookie.settings")).toBe(true);
    expect(words["hero.title"]).toBe("From Notion");
    expect(words["cookie.settings"]).toBe(DEFAULT_COPY["cookie.settings"]);
    expect(Object.keys(words)).toHaveLength(Object.keys(DEFAULT_COPY).filter((k) => k.startsWith("hero.")).length + 1);
  });

  it("matches a prefix only by its dot, and a whole key exactly", () => {
    expect(Object.keys(resolveCopy({}, ["cookie.settings"]))).toEqual(["cookie.settings"]);
    expect(Object.keys(resolveCopy({}, ["cookie"]))).toEqual([]);
  });

  it("resolves blanks before the browser sees them", () => {
    expect(resolveCopy(copy, ["privacy."])["privacy.use.1"]).toBe("");
    expect(resolveCopy(copy, ["nav."])["nav.links.work"]).toBe(DEFAULT_COPY["nav.links.work"]);
  });

  /** Read outside the surfaces' lists, slot by slot: by the metadata and the structured data. */
  const READ_ELSEWHERE = ["meta.", "jsonld."];
  const claims = (key: string, prefix: string) => (prefix.endsWith(".") ? key.startsWith(prefix) : key === prefix);

  it("every slot is drawn by some surface or page", () => {
    const surfaces = [...Object.values(SURFACES).flat(), ...READ_ELSEWHERE];
    const unclaimed = Object.keys(DEFAULT_COPY).filter((k) => !surfaces.some((p) => claims(k, p)));
    expect(unclaimed).toEqual([]);
  });

  it("every surface's list names only slots there are: no prefix or key in it matches none", () => {
    const keys = Object.keys(DEFAULT_COPY);
    const dead = Object.entries(SURFACES).flatMap(([name, slots]) => slots.filter((p) => !keys.some((k) => claims(k, p))).map((p) => `${name}: ${p}`));
    expect(dead).toEqual([]);
  });

  it("wordsFor reads a page's slots, Notion's words before the code's, and only those", () => {
    const t = wordsFor({ "terms.title": "Notion's terms" }, SURFACES.TERMS_SLOTS);
    expect(t("terms.title")).toBe("Notion's terms");
    expect(t("legal.back")).toBe(DEFAULT_COPY["legal.back"]);
    expect(() => t("nav.links.work")).toThrow();
  });
});

describe("the registry", () => {
  it("holds every slot's words, trimmed, never blank", () => {
    const entries = Object.entries(DEFAULT_COPY);
    expect(entries.length).toBeGreaterThan(450);
    for (const [key, value = ""] of entries) {
      expect(key, key).toMatch(/^[a-z][a-zA-Z0-9-]*(\.[a-zA-Z0-9-]+)+$/);
      expect(value.trim(), key).toBe(value);
      expect(value, key).not.toBe("");
      // Notion's rich text holds at most 2000 characters a run
      expect(value.length, key).toBeLessThanOrEqual(2000);
    }
  });

  it("only lets slots that exist be hidden", () => {
    for (const key of HIDEABLE) expect(DEFAULT_COPY, key).toHaveProperty([key]);
  });
});

describe("fillIn and makeT", () => {
  it("fill a slot's blanks, and leave a blank they weren't given as written", () => {
    expect(fillIn("{minutes} min read", { minutes: 4 })).toBe("4 min read");
    expect(fillIn("{title} · Field Notes", {})).toBe("{title} · Field Notes");
  });

  it("read the words handed over, and say so loudly when a slot wasn't", () => {
    const t = makeT({ "hero.title": "Denot", "intro.builds.1": "" });
    expect(t("hero.title")).toBe("Denot");
    expect(t("intro.builds.1")).toBe("");
    expect(() => t("hero.subtitle")).toThrow(/hero\.subtitle/);
  });
});

describe("fillNodes", () => {
  it("draws elements in a slot's blanks and keeps the sentence around them", () => {
    const html = renderToStaticMarkup(<p>{fillNodes("Cookie {cookie}, kept for a year: {button}.", { cookie: <code>ph_*</code>, button: <button>Settings</button> })}</p>);
    expect(html).toBe("<p>Cookie <code>ph_*</code>, kept for a year: <button>Settings</button>.</p>");
  });

  it("keeps each piece of the sentence its own text node, as the JSX it replaced", () => {
    const pieces = fillNodes("Kept for {months} months · up to {years} years", { months: 12, years: 2 }) as unknown[];
    expect(pieces.filter((p) => typeof p === "string")).toEqual(["Kept for ", " months · up to ", " years"]);
    // JSX's `{" "}` before a button: the space is a node of its own
    const apart = fillNodes("At any time: {button}.", { button: <button>Settings</button> }, { spaceApart: ["button"] }) as unknown[];
    expect(apart.filter((p) => typeof p === "string")).toEqual(["At any time:", " ", "."]);
    expect(renderToStaticMarkup(<p>{apart as never}</p>)).toBe("<p>At any time: <button>Settings</button>.</p>");
  });

  it("leaves a blank it has no element for as written", () => {
    expect(renderToStaticMarkup(<p>{fillNodes("At {place}.", {})}</p>)).toBe("<p>At {place}.</p>");
  });
});

describe("the slot keys", () => {
  it("are the written keys, the keys made from data, and the items of the written lists, and no others", () => {
    const written: SlotKey = "privacy.use.title";
    const item: SlotKey = "privacy.use.7";
    const made: SlotKey = "cv.job.3.title";
    // @ts-expect-error a list the code never wrote
    const misspelt: SlotKey = "privacy.uses.3";
    // @ts-expect-error a key nothing makes
    const unknown: SlotKey = "hero.nothing";
    expect([written, item, made, misspelt, unknown]).toHaveLength(5);
  });

  it("read as text, find the code's words only for a slot it has", () => {
    expect(hasDefault("hero.title")).toBe(true);
    expect(hasDefault("privacy.use.99")).toBe(false);
    expect(hasDefault("toString")).toBe(false);
    expect(defaultWords("hero.title")).toBe(DEFAULT_COPY["hero.title"]);
    expect(defaultWords("constructor")).toBeUndefined();
  });
});
