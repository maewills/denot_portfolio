/**
 * A Work row's words on the site (./work-words.ts): which slot each field
 * fills, which wins, where a Link goes and what it says, and the chapter a
 * Theme files the work under.
 */
import { describe, expect, it } from "vitest";

import { entriesWithWords, themesWithWords } from "@/lib/copy/portfolio";
import { projectsWithWords } from "@/lib/copy/projects";
import { copyText, resolveCopy, type SiteCopy, type SlotKey } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { llmsText } from "@/lib/seo/llms";
import { filedUnder, withWorkRows, workCopy } from "./work-words";
import { hostOf, siteOf, webAddress } from "@/lib/site/web-address";

/** Every slot as a page reads it, from these words. */
const reader = (copy: SiteCopy) => makeT(resolveCopy(copy, ["portfolio.", "book.project."]));

describe("a Work row's words", () => {
  it("fill a case study's slots: Title, Work Type, Description, Year and Role", () => {
    expect(
      workCopy({
        starboard: { name: "Starboard", workType: "Vision board app", description: "A board you replay.", year: "2025", role: "Founder", client: "Nobody" },
      }),
    ).toEqual({
      "book.project.starboard.name": "Starboard",
      "book.project.starboard.tagline": "Vision board app",
      "book.project.starboard.hook": "A board you replay.",
      "book.project.starboard.year": "2025",
      "book.project.starboard.role": "Founder",
      // a case study names no client
    });
  });

  it("fill other work's slots: Title, Work Type, Description, Role and, for client work, Client", () => {
    expect(
      workCopy({
        "google-retail-training": { name: "Retail Training", workType: "Programme", description: "People come back.", role: "Lead", client: "Google", year: "2024" },
        "oracle-cards": { client: "Nobody" }, // her own work: no client slot
      }),
    ).toEqual({
      "portfolio.entry.google-retail-training.name": "Retail Training",
      "portfolio.entry.google-retail-training.kind": "Programme",
      "portfolio.entry.google-retail-training.tagline": "People come back.",
      "portfolio.entry.google-retail-training.role": "Lead",
      "portfolio.entry.google-retail-training.client": "Google",
      // other work shows no year
    });
  });

  it("pass over a row for work the site doesn't have, and a field left empty", () => {
    expect(workCopy({ "no-such-work": { name: "Ghost" }, wagscouts: { name: "Hidden in the code" }, starboard: {} })).toEqual({});
  });

  it("win over the slot's Site Copy row, which wins over the code; an empty field leaves the row's words", () => {
    const copy = withWorkRows(
      { "book.project.starboard.name": "From Site Copy", "book.project.starboard.role": "Role from Site Copy" },
      { starboard: { name: "From the Work row" } },
    );
    const t = reader(copy);
    expect(t("book.project.starboard.name")).toBe("From the Work row");
    expect(t("book.project.starboard.role")).toBe("Role from Site Copy");
    expect(t("book.project.starboard.tagline")).toBe(DEFAULT_COPY["book.project.starboard.tagline"]);
    // and every page that reads the slot shows it: the book, the case study, the Work page
    const [starboard] = projectsWithWords(t).filter((p) => p.id === "starboard");
    expect(starboard.name).toBe("From the Work row");
    expect(entriesWithWords(reader(withWorkRows({}, { "learn-chromebook": { name: "Compute with Google, renamed" } }))).find((e) => e.slug === "learn-chromebook")?.name).toBe(
      "Compute with Google, renamed",
    );
  });
});

describe("a Work row's Text", () => {
  const text = { shotCaption: "the lantern-lit home screen", desktopAlt: "The home page by lantern light", phoneAlt: "The home page on a phone", credit: "Images: The Lantern Works", siteLabel: "the app" };

  it("fills a case study's caption, its pictures' alt text and its link's words; it has no credit", () => {
    expect(workCopy({ starboard: text })).toEqual({
      "book.project.starboard.shotCaption": "the lantern-lit home screen",
      "book.project.starboard.shot.desktop": "The home page by lantern light",
      "book.project.starboard.shot.phone": "The home page on a phone",
      "book.project.starboard.site": "the app",
    });
  });

  it("fills other work's alt text, its credit where the code has one, and its link's words where it links out", () => {
    // client work with a credit and no link
    expect(workCopy({ "google-retail-training": text })).toEqual({
      "portfolio.entry.google-retail-training.shot.desktop": "The home page by lantern light",
      "portfolio.entry.google-retail-training.shot.phone": "The home page on a phone",
      "portfolio.entry.google-retail-training.credit": "Images: The Lantern Works",
    });
    // her own work: a link, no credit
    expect(workCopy({ "oracle-cards": text })).toEqual({
      "portfolio.entry.oracle-cards.shot.desktop": "The home page by lantern light",
      "portfolio.entry.oracle-cards.shot.phone": "The home page on a phone",
      "portfolio.entry.oracle-cards.site": "the app",
    });
  });

  it("wins over the slots' Site Copy rows, and reaches the page", () => {
    const copy = withWorkRows(
      { "book.project.starboard.shot.desktop": "A Site Copy alt", "book.project.starboard.shotCaption": "a Site Copy caption", "book.project.starboard.site": "a Site Copy label" },
      { starboard: text },
    );
    const starboard = projectsWithWords(reader(copy)).find((p) => p.id === "starboard")!;
    expect(starboard.shotCaption).toBe("the lantern-lit home screen");
    expect(starboard.shots?.desktop?.alt).toBe("The home page by lantern light");
    expect(starboard.shots?.phone?.alt).toBe("The home page on a phone");
    expect(starboard.site?.label).toBe("the app");
    const google = entriesWithWords(reader(withWorkRows({}, { "google-retail-training": text }))).find((e) => e.slug === "google-retail-training")!;
    expect(google.credit).toBe("Images: The Lantern Works");
  });

  it("names a link moved somewhere new, over the new host", () => {
    expect(workCopy({ starboard: { link: "https://starboard.example/", siteLabel: "the app" } })).toEqual({
      "book.project.starboard.url": "https://starboard.example/",
      "book.project.starboard.site": "the app",
    });
  });
});

describe("a Work row's Link", () => {
  it("moves the live work's link, named by its new host unless its words were written in Notion", () => {
    expect(workCopy({ starboard: { link: "https://www.starboard.example/app" } })).toEqual({
      "book.project.starboard.url": "https://www.starboard.example/app",
      "book.project.starboard.site": "starboard.example",
    });
    // reworded in Notion: those words stay
    expect(workCopy({ starboard: { link: "https://starboard.example/" } }, { "book.project.starboard.site": "the app" })).toEqual({
      "book.project.starboard.url": "https://starboard.example/",
    });
    // the same host, a new page: the code's words still fit
    expect(workCopy({ starboard: { link: "https://www.starboardmanifest.com/start" } })).toEqual({ "book.project.starboard.url": "https://www.starboardmanifest.com/start" });
  });

  it("reaches the page: the plate's link goes where the row says, and says where", () => {
    const copy = withWorkRows({}, { "world-zombie-day-london": { link: "https://london.zombieday.example/walk" } });
    expect(entriesWithWords(reader(copy)).find((e) => e.slug === "world-zombie-day-london")!.site).toEqual({
      url: "https://london.zombieday.example/walk",
      label: "london.zombieday.example",
    });
    // client work that never links out (training behind a log-in) gains no link
    expect(workCopy({ "waymo-learning-journeys": { link: "https://waymo.example/learn" } })).toEqual({});
  });

  it("goes nowhere that isn't the web", () => {
    for (const link of ["javascript:alert(1)", "data:text/html,hi", "/work", "mailto:hello@denot.app", "https://", "https://exa mple.com", "https://example.com/\nx", "nonsense"]) {
      expect(workCopy({ starboard: { link } }), link).toEqual({});
    }
    // nor does a `.url` slot reworded in Site Copy itself
    const [starboard] = projectsWithWords(reader({ "book.project.starboard.url": "javascript:alert(1)" })).filter((p) => p.id === "starboard");
    expect(starboard.site).toBeUndefined();
  });
});

describe("where the work links out", () => {
  it("is an http or https address only", () => {
    expect(webAddress(" https://example.com/a ")).toBe("https://example.com/a");
    expect(webAddress("http://example.com")).toBe("http://example.com");
    expect(webAddress("ftp://example.com")).toBeUndefined();
    expect(webAddress("example.com")).toBeUndefined();
    expect(webAddress(undefined)).toBeUndefined();
  });

  it("is named by its host, without www, when it has no words", () => {
    expect(hostOf("https://www.mobilefreemondays.com/pledge")).toBe("mobilefreemondays.com");
    // words that are not an address are given back, never thrown on
    expect(hostOf("not an address")).toBe("not an address");
    expect(siteOf("https://crossword.deadgoodclub.com/", "")).toEqual({ url: "https://crossword.deadgoodclub.com/", label: "crossword.deadgoodclub.com" });
    expect(siteOf("https://crossword.deadgoodclub.com/", "the puzzles")).toEqual({ url: "https://crossword.deadgoodclub.com/", label: "the puzzles" });
    expect(siteOf("", "words")).toBeUndefined();
  });

  it("is the code's, unchanged, when nothing is set in Notion", () => {
    const t = reader({});
    for (const project of projectsWithWords(t)) {
      const own = project.site?.graphId ? { graphId: expect.stringMatching(/^https:\/\//) } : {};
      expect(project.site, project.id).toEqual(project.site && { url: expect.stringMatching(/^https:\/\//), label: expect.any(String), ...own });
    }
    // the one work whose own site gives it an id in its structured data (src/lib/seo/jsonld.ts)
    expect(projectsWithWords(t).find((p) => p.id === "starboard")?.site?.graphId).toBe("https://www.starboardmanifest.com/#app");
    expect(projectsWithWords(t).find((p) => p.id === "repothem")?.site).toEqual({ url: "https://github.com/maewills/repo-them-cms", label: "the repo on GitHub" });
    expect(entriesWithWords(t).find((e) => e.slug === "world-zombie-day-london")?.site).toEqual({ url: "https://worldzombieday.co.uk/", label: "worldzombieday.co.uk" });
  });
});

describe("a Work row's Theme", () => {
  it("files the work under the chapter it names, as the code names it or as Notion renames it", () => {
    const renamed = { "portfolio.theme.zero-to-one.title": "Indie builds" };
    expect(
      filedUnder(
        {
          "world-zombie-day-london": { theme: "Small worlds and play" },
          mobilefreemondays: { theme: "public and community " },
          "sea-buddies": { theme: "Indie builds" },
          starboard: { theme: "Zero-to-one products" },
          "oracle-cards": { theme: "A chapter nobody wrote" },
          "no-such-work": { theme: "Public and community" },
          repothem: { name: "No theme" },
        },
        renamed,
      ),
    ).toEqual({ "world-zombie-day-london": "small-worlds", mobilefreemondays: "public", "sea-buddies": "zero-to-one", starboard: "zero-to-one" });
  });

  it("moves a case study and an entry between the Work page's chapters", () => {
    const filed = { mobilefreemondays: "public", "world-zombie-day-london": "small-worlds" };
    const t = reader({});
    const themes = themesWithWords(t, filed);
    const chapter = (id: string) => themes.find((theme) => theme.id === id)!;
    expect(chapter("public").projects).toEqual(["mobilefreemondays"]);
    expect(chapter("zero-to-one").projects).toEqual(["starboard", "deadgoodclub", "repothem"]);
    expect(entriesWithWords(t, { filed }).find((e) => e.slug === "world-zombie-day-london")?.theme).toBe("small-worlds");
    // with nothing filed, as the code has them
    expect(themesWithWords(t).find((theme) => theme.id === "zero-to-one")!.projects).toEqual(["starboard", "deadgoodclub", "mobilefreemondays", "repothem"]);
    expect(entriesWithWords(t).find((e) => e.slug === "world-zombie-day-london")?.theme).toBe("public");
  });

  it("is told to machines too: llms.txt lists the work under its new chapter", () => {
    const copy = withWorkRows({}, { mobilefreemondays: { name: "Mobile Free Mondays, moved" } });
    const text = llmsText({ copy, filed: { mobilefreemondays: "public" } });
    const publicChapter = text.slice(text.indexOf(`### ${copyText(copy, "portfolio.theme.public.title" as SlotKey)}`));
    expect(publicChapter.slice(0, publicChapter.indexOf("\n### ", 4))).toContain("[Mobile Free Mondays, moved]");
  });
});

describe("a Work row's body", () => {
  const body = (parts: Record<string, string[]>, intro: string[] = [], proof?: { figure?: string; caption: string }) => ({ intro, parts, ...(proof ? { proof } : {}) });

  it("wins over the case study's slots: intro, paragraphs, lists longer and shorter than the code's, and the proof", () => {
    const copy = withWorkRows(
      { "book.project.sea-buddies.problem": "a Site Copy row" },
      {},
      { "sea-buddies": body({ problem: ["One.", "Two."], decisions: ["only one"], stack: ["a", "b", "c", "d", "e", "f", "g"] }, ["Intro one.", "Intro two."], { caption: "no figure" }) },
    );
    const t = reader(copy);
    const project = projectsWithWords(t).find((p) => p.id === "sea-buddies")!;
    expect(project.description).toBe("Intro one.\n\nIntro two.");
    expect(project.problem).toBe("One.\n\nTwo.");
    expect(project.decisions).toEqual(["only one"]);
    expect(project.stack).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(project.proof).toEqual({ figure: "", caption: "no figure" });
  });

  it("gives a list whole, past a Site Copy row that makes the code's longer", () => {
    const decisions = Object.keys(DEFAULT_COPY).filter((key) => /^book\.project\.sea-buddies\.decision\.\d+$/.test(key)).length;
    const extra = `book.project.sea-buddies.decision.${decisions + 1}`;
    const rows = { [extra]: "A decision a Site Copy row adds" };
    // with no body, the row's item shows after the code's
    expect(projectsWithWords(reader(withWorkRows(rows, {}))).find((p) => p.id === "sea-buddies")!.decisions).toContain("A decision a Site Copy row adds");
    const copy = withWorkRows(rows, {}, { "sea-buddies": body({ decisions: ["First.", "Second."] }) });
    expect(projectsWithWords(reader(copy)).find((p) => p.id === "sea-buddies")!.decisions).toEqual(["First.", "Second."]);
    expect(copy[extra]).toBe("");
  });

  it("fills other work's summary, what she did and what came of it, and nothing it has no place for", () => {
    const copy = withWorkRows({}, {}, { "learn-chromebook": body({ did: ["x", "y", "z", "w", "v", "u"], outcomes: ["A paragraph."], problem: ["no slot"] }, ["New intro."]) });
    const entry = entriesWithWords(reader(copy)).find((e) => e.slug === "learn-chromebook")!;
    expect(entry.summary).toBe("New intro.");
    expect(entry.did).toEqual(["x", "y", "z", "w", "v", "u"]);
    expect(entry.outcomes).toEqual(["A paragraph."]);
    expect(Object.keys(copy).some((key) => key.includes("problem"))).toBe(false);
  });

  it("leaves a part it does not tell as the row and the code have it, and ignores work the site does not know", () => {
    const copy = withWorkRows({ "book.project.sea-buddies.next": "from a row" }, {}, { "sea-buddies": body({ problem: ["p"] }), "no-such-work": body({}, ["x"]) });
    expect(copy["book.project.sea-buddies.next"]).toBe("from a row");
    expect(Object.keys(copy).some((key) => key.includes("no-such-work"))).toBe(false);
  });
});
