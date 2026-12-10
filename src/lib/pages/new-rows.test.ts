/**
 * Work and chapters that are in Notion alone (./new-rows.ts): which rows
 * are new, what each field of a row becomes, and what shows nowhere.
 */
import { describe, expect, it } from "vitest";

import { entriesWithWords } from "@/lib/copy/portfolio";
import { artSectionsWithWords } from "@/lib/copy/art";
import { copyReader } from "@/lib/copy/slots";
import { slugFrom } from "@/lib/notion/rows";
import { llmsText } from "@/lib/seo/llms";
import { workIndexJsonLd } from "@/lib/seo/jsonld";
import { placeOf, placesOf, SECTIONS } from "@/lib/site/art";
import { ENTRIES } from "@/lib/site/portfolio";
import { projects } from "@/lib/site/projects";
import { artLinks } from "./art-words";
import { isNewChapter, isNewWork, isRowSlug, NEW_WORK_IMAGE, newChapters, newEntries } from "./new-rows";

describe("a Slug", () => {
  it("is an address: lower-case words with hyphens between", () => {
    for (const slug of ["tide-tables", "a", "2026-zine", "x1"]) expect(isRowSlug(slug), slug).toBe(true);
    for (const slug of ["", "Tide Tables", "tide_tables", "-tide", "tide-", "tide--tables", "tide/tables", "../etc", "café", "a".repeat(81)]) expect(isRowSlug(slug), slug).toBe(false);
  });

  it("is made from a Title when a row has none", () => {
    expect(slugFrom("Tide Tables")).toBe("tide-tables");
    expect(slugFrom("  Hiraesu Café // Dreamwave LoFi ")).toBe("hiraesu-cafe-dreamwave-lofi");
    expect(slugFrom("World Zombie Day: London")).toBe("world-zombie-day-london");
    expect(slugFrom("!!!")).toBe("");
    expect(isRowSlug(slugFrom("Tonight's a drum"))).toBe(true);
  });

  it("names new work, or a new chapter, only when the code has none by it", () => {
    expect(isNewWork("tide-tables")).toBe(true);
    for (const { id } of projects) expect(isNewWork(id), id).toBe(false);
    for (const { slug } of ENTRIES) expect(isNewWork(slug), slug).toBe(false);
    expect(isNewChapter("pottery")).toBe(true);
    expect(isNewChapter("drawings")).toBe(false);
    for (const { id } of SECTIONS) expect(isNewChapter(id), id).toBe(false);
    expect(isNewChapter("Not a slug")).toBe(false);
  });
});

describe("newEntries", () => {
  const row = { name: "Tide Tables", workType: "Web app", description: "The sea, by the hour.", role: "Design + build", theme: "Small worlds and play" };

  it("makes a piece of work of a row the code does not have, field by field", () => {
    const [entry] = newEntries(
      { "tide-tables": { ...row, client: "The Harbour", link: "https://tides.example.com/", siteLabel: "tides.example.com, live", credit: "Image: The Harbour", desktopAlt: "A tide table", phoneAlt: "The same, on a phone" } },
      { "tide-tables": { intro: ["A table of tides.", "For one harbour."], parts: { did: ["Drew every hour."], outcomes: ["Used daily."], problem: ["Not shown."] } } },
    );
    expect(entry).toEqual({
      fromNotion: true,
      slug: "tide-tables",
      theme: "small-worlds",
      image: NEW_WORK_IMAGE,
      name: "Tide Tables",
      tagline: "The sea, by the hour.",
      kind: "Web app",
      role: "Design + build",
      client: "The Harbour",
      credit: "Image: The Harbour",
      site: { url: "https://tides.example.com/", label: "tides.example.com, live" },
      alts: { desktop: "A tide table", phone: "The same, on a phone" },
      summary: "A table of tides.\n\nFor one harbour.",
      did: ["Drew every hour."],
      outcomes: ["Used daily."],
    });
  });

  it("makes do with a Title alone: the first chapter, no link, nothing invented", () => {
    expect(newEntries({ zine: { name: "Zine" } })).toEqual([{ fromNotion: true, slug: "zine", theme: "zero-to-one", image: NEW_WORK_IMAGE, name: "Zine", tagline: "", kind: "", role: "", summary: "", did: [], outcomes: [] }]);
  });

  it("files it under a chapter as Notion renames it, and names a link by where it goes", () => {
    const [entry] = newEntries({ zine: { name: "Zine", theme: "Play", link: "https://www.zine.example.com/issue/1" } }, {}, { "portfolio.theme.small-worlds.title": "Play" });
    expect(entry.theme).toBe("small-worlds");
    expect(entry.site).toEqual({ url: "https://www.zine.example.com/issue/1", label: "zine.example.com" });
    // a Theme that names no chapter, and a Link that is no address
    const [lost] = newEntries({ zine: { name: "Zine", theme: "No such chapter", link: "javascript:alert(1)" } });
    expect(lost.theme).toBe("zero-to-one");
    expect(lost).not.toHaveProperty("site");
  });

  it("passes over work the code has, a row with no Title, and a Slug that is no address", () => {
    expect(newEntries({ starboard: row, [ENTRIES[0].slug]: row, nameless: { description: "No Title." }, "Not A Slug": row })).toEqual([]);
  });

  it("joins the Work page's entries, with its pictures from Notion, and is told to search engines and llms.txt", () => {
    const extra = newEntries({ "tide-tables": { ...row, desktopAlt: "A tide table" } }, { "tide-tables": { intro: ["A table of tides."], parts: {} } });
    const t = copyReader({});
    const entries = entriesWithWords(t, { extra, shots: { "tide-tables": { desktop: "/media/x", phone: "/media/y" } } });
    expect(entries.map((entry) => entry.slug)).toEqual([...ENTRIES.map((entry) => entry.slug), "tide-tables"]);
    expect(entries.at(-1)!.shots).toEqual({ desktop: { src: "/media/x", alt: "A tide table", remote: true }, phone: { src: "/media/y", alt: "Tide Tables, on a phone", remote: true } });
    // none set: the frames are left out, as other work's are
    expect(entriesWithWords(t, { extra }).at(-1)!.shots).toBeUndefined();
    const [collection] = workIndexJsonLd({}, extra) as { mainEntity: { itemListElement: { name: string; url: string }[] } }[];
    expect(JSON.stringify(collection)).toContain("https://denot.app/work/tide-tables");
    expect(llmsText({ copy: {}, newWork: extra })).toContain("- [Tide Tables](https://denot.app/work/tide-tables): A table of tides.");
  });
});

describe("newChapters", () => {
  it("makes a chapter of a row the code does not have: its Title, its Description, then its page", () => {
    expect(newChapters({ pottery: { title: "Pots", description: "Thrown on a wheel." } }, { pottery: { lines: [{ text: "thrown on a wheel." }, { text: "Fired twice." }] } })).toEqual([
      { fromNotion: true, id: "pottery", title: "Pots", plate: "easel", body: ["Thrown on a wheel.", "Fired twice."], pictures: [] },
    ]);
  });

  it("gives it a button to its Link, https only, with the place's own mark when it is on one", () => {
    const [shop, band, slip, plain] = newChapters({
      pottery: { title: "Pots", link: " https://pots.example.com/shop " },
      band: { title: "A band", link: "https://someone.bandcamp.com/album/x" },
      slip: { title: "A slip", link: "http://pots.example.com" },
      plain: { title: "Plain", link: "javascript:alert(1)" },
    });
    expect(shop.visit).toEqual({ url: "https://pots.example.com/shop" });
    expect(band.visit).toEqual({ url: "https://someone.bandcamp.com/album/x", place: "bandcamp" });
    expect(slip).not.toHaveProperty("visit");
    expect(plain).not.toHaveProperty("visit");
    expect(placeOf("https://bandcamp.com.evil.example/x")).toBeUndefined();
    // and it is one of the page's places, for search engines
    expect(placesOf([shop, band, slip], undefined)).toEqual(["https://pots.example.com/shop", "https://someone.bandcamp.com/album/x"]);
  });

  it("words its button as the Text's Link: line says, wherever it goes", () => {
    const [shop, band] = newChapters({
      pottery: { title: "Pots", link: "https://pots.example.com/shop", linkLabel: "Buy a pot" },
      band: { title: "A band", link: "https://someone.bandcamp.com/album/x", linkLabel: "Hear the album" },
    });
    expect(shop.visit).toEqual({ url: "https://pots.example.com/shop", label: "Buy a pot" });
    expect(band.visit).toEqual({ url: "https://someone.bandcamp.com/album/x", place: "bandcamp", label: "Hear the album" });
    // a Link: line with no Link is no button
    expect(newChapters({ quiet: { title: "Quiet", linkLabel: "Words with nowhere to go" } })[0]).not.toHaveProperty("visit");
  });

  it("puts them in the rows' Order, a row with none last, the rest as they came", () => {
    const words = { c: { title: "C" }, b: { title: "B" }, a: { title: "A" }, d: { title: "D" } };
    expect(newChapters(words, {}, { a: 1, b: 2 }).map((chapter) => chapter.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("passes over the code's chapters, Image-making, a row with no Title and a Slug that is no address", () => {
    expect(newChapters({ dance: { title: "Dance" }, music: { title: "Birdie Jung" }, drawings: { title: "Image-making" }, untitled: { description: "No Title." }, "Not A Slug": { title: "No" } })).toEqual([]);
  });

  it("follows the code's chapters on the page and in llms.txt, a linked paragraph keeping its address", () => {
    const lines = { pottery: { lines: [{ text: "A pot", href: "https://pots.example.com/pot" }] } };
    const extra = newChapters({ pottery: { title: "Pots", description: "Thrown on a wheel.", link: "https://pots.example.com" } }, lines);
    expect(artSectionsWithWords(copyReader({}), extra).map((section) => section.id)).toEqual([...SECTIONS.map((section) => section.id), "pottery"]);
    expect(artLinks({ pottery: { title: "Pots", description: "Thrown on a wheel." } }, lines)).toEqual({ "art.section.pottery.body.2": "https://pots.example.com/pot" });
    expect(llmsText({ copy: {}, newArt: extra })).toContain("- [Pots](https://pots.example.com/): Thrown on a wheel. A pot");
  });
});
