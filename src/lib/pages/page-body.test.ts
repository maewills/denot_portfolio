/**
 * A Page row's page body read as its page's words (./page-body.ts): which
 * heading starts which part, what counts as an entry, a field and a line,
 * how entries that link somewhere are matched, what is left as it was, and
 * the body written back from a page's words.
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy, type SiteCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import type { ReadBlock } from "@/lib/notion/blocks";
import { PAGE_SLUGS, pageBodyBlocks, pageSlots, pageWords, readPageBody, pageSaysAnything, type PageSlug } from "./page-body";
import { datesOf } from "./page-cv";
import { matchByName } from "./page-lines";

type Run = { plain_text: string; annotations?: { bold?: boolean } };

let n = 0;
const block = (type: string, runs: Run[], children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: runs }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const plain = (text: string): Run[] => [{ plain_text: text }];

const p = (text: string) => block("paragraph", plain(text));
const h1 = (text: string, children?: ReadBlock[]) => block("heading_1", plain(text), children);
const h2 = (text: string, children?: ReadBlock[]) => block("heading_2", plain(text), children);
const h3 = (text: string, children?: ReadBlock[]) => block("heading_3", plain(text), children);
const li = (text: string) => block("bulleted_list_item", plain(text));
const ni = (text: string) => block("numbered_list_item", plain(text));

/** A block last edited at `time`, as src/lib/notion/blocks.ts keeps it. */
const at = (time: string, made: ReadBlock): ReadBlock => ({ ...made, edited: time });
const T1 = "2026-12-04T10:00:00.000Z";
const T2 = "2026-12-05T18:00:00.000Z";
const T3 = "2026-12-06T09:00:00.000Z";

/** A body's slots and lists, as the site reads them against `copy`. */
const read = (slug: PageSlug, blocks: ReadBlock[], copy: SiteCopy = {}) => pageWords(slug, readPageBody(blocks), copy);
const code = (key: string) => DEFAULT_COPY[key as keyof typeof DEFAULT_COPY];
const EM = "\u2014"; // an escape: no file holds the dash itself

describe("readPageBody", () => {
  it("reads the opening words, then each part, its entries and their lines, as written", () => {
    expect(readPageBody([p("Opening."), h2("What I do"), li("Design"), p("Range."), h3("An entry"), p("Its line."), h1("Another part")])).toEqual({
      opening: { name: "", lines: [{ text: "Opening.", item: false }], entries: [] },
      sections: [
        {
          name: "What I do",
          lines: [
            { text: "Design", item: true },
            { text: "Range.", item: false },
          ],
          entries: [{ name: "An entry", lines: [{ text: "Its line.", item: false }] }],
        },
        { name: "Another part", lines: [], entries: [] },
      ],
    });
  });

  it("takes paragraphs, list items, to-dos, quotes and callouts as lines, list items marked, and nothing else", () => {
    const body = readPageBody([
      p("a paragraph"),
      li("a bullet"),
      ni("a number"),
      block("to_do", plain("a to-do")),
      block("quote", plain("a quote")),
      block("callout", plain("a callout")),
      block("code", plain("const code = true")),
      block("heading_4", plain("not a part")),
      block("image", []),
      block("divider", []),
    ]);
    expect(body.opening.lines).toEqual([
      { text: "a paragraph", item: false },
      { text: "a bullet", item: true },
      { text: "a number", item: true },
      { text: "a to-do", item: true },
      { text: "a quote", item: false, quote: true },
      { text: "a callout", item: false },
    ]);
    expect(body.sections).toEqual([]);
  });

  it("reads a toggle heading's own children as what it holds", () => {
    const body = readPageBody([h2("Experience", [h3("A job", [p("Organisation: Somewhere")]), p("still the job's")]), p("and after it")]);
    expect(body.sections[0].entries).toEqual([
      {
        name: "A job",
        lines: [
          { text: "Organisation: Somewhere", item: false },
          { text: "still the job's", item: false },
          { text: "and after it", item: false },
        ],
      },
    ]);
  });

  it("reads plain text, Notion's or a block written to be sent: runs joined, spaces collapsed, no em dashes", () => {
    const body = readPageBody([
      block("paragraph", [{ plain_text: "Made  by " }, { plain_text: "hand", annotations: { bold: true } }, { plain_text: ` ${EM} slowly.\n` }]),
      { type: "paragraph", paragraph: { rich_text: [{ type: "text", text: { content: "Written to be sent" } }] } } as unknown as ReadBlock,
      p("   "),
    ]);
    expect(body.opening.lines.map((line) => line.text)).toEqual(["Made by hand, slowly.", "Written to be sent"]);
  });

  it("keeps the bold words a line opens with, and marks a quote", () => {
    const body = readPageBody([
      block("bulleted_list_item", [{ plain_text: "Log ", annotations: { bold: true } }, { plain_text: "Data:", annotations: { bold: true } }, { plain_text: " what servers keep." }]),
      block("paragraph", [{ plain_text: "Not " }, { plain_text: "bold first", annotations: { bold: true } }]),
      block("paragraph", [{ plain_text: `All bold ${EM} here`, annotations: { bold: true } }]),
      block("quote", plain("A pull quote.")),
    ]);
    expect(body.opening.lines).toEqual([
      { text: "Log Data: what servers keep.", item: true, lead: "Log Data:" },
      { text: "Not bold first", item: false },
      { text: "All bold, here", item: false, lead: "All bold, here" },
      { text: "A pull quote.", item: false, quote: true },
    ]);
  });

  it("starts a part with no name at a divider, the page's closing words, when anything follows it", () => {
    const body = readPageBody([h2("Contact"), p("Write to us."), block("divider", []), p("Subject to change."), h2("After"), block("divider", [])]);
    expect(body.sections).toEqual([
      { name: "Contact", lines: [{ text: "Write to us.", item: false }], entries: [] },
      { name: "", lines: [{ text: "Subject to change.", item: false }], entries: [], rule: true },
      { name: "After", lines: [], entries: [] },
    ]);
  });

  it("says whether a body says anything", () => {
    expect(pageSaysAnything(readPageBody([]))).toBe(false);
    expect(pageSaysAnything(readPageBody([p(""), block("divider", [])]))).toBe(false);
    expect(pageSaysAnything(readPageBody([h2("Profile")]))).toBe(true);
    expect(pageSaysAnything(readPageBody([p("words")]))).toBe(true);
  });
});

describe("when a body's words were last edited", () => {
  it("keeps each line's, entry's and part's last edit as read, from the block's own", () => {
    const body = readPageBody([at(T1, p("Opening.")), at(T1, h2("What I do")), at(T2, li("Design")), at(T1, h3("An entry")), at(T3, p("Its line.")), at(T2, block("divider", [])), at(T3, p("Closing."))]);
    expect(body.opening.lines).toEqual([{ text: "Opening.", item: false, edited: T1 }]);
    expect(body.sections[0]).toMatchObject({ name: "What I do", edited: T1, lines: [{ text: "Design", item: true, edited: T2 }] });
    expect(body.sections[0].entries).toEqual([{ name: "An entry", edited: T1, lines: [{ text: "Its line.", item: false, edited: T3 }] }]);
    expect(body.sections[1]).toMatchObject({ rule: true, edited: T2 });
    // Notion's own name for it, as a block read straight from the API has it
    expect(readPageBody([{ ...p("Raw."), last_edited_time: T3 } as ReadBlock]).opening.lines[0].edited).toBe(T3);
  });

  it("dates each CV slot by the latest of the blocks it was read from, and each list by its newest item", () => {
    const { edited } = read("cv", [
      at(T1, h2("What I do")),
      at(T1, li("Design")),
      at(T2, li("Build")),
      at(T1, p("A range,")),
      at(T3, p("and its second paragraph.")),
      at(T1, h2("Experience")),
      at(T2, h3("Founder")),
      at(T1, p("Organisation: Denot")),
      at(T3, p("Dates: 2021 to now")),
      at(T1, li("A line.")),
      at(T1, h3("Designer")),
      at(T2, p("Client: Someone")),
    ]);
    expect(edited["cv.do.1"]).toBe(T1);
    expect(edited["cv.do.2"]).toBe(T2);
    expect(edited["cv.do"]).toBe(T2);
    expect(edited["cv.range"]).toBe(T3);
    expect(edited["cv.job.1.title"]).toBe(T2);
    expect(edited["cv.job.1.organisation"]).toBe(T1);
    expect(edited["cv.job.1.from"]).toBe(T3);
    expect(edited["cv.job.1.summary.1"]).toBe(T1);
    // a job with no Client line says so as of its latest edit; one with one, as of that line's
    expect(edited["cv.job.1.client"]).toBe(T3);
    expect(edited["cv.job.2.client"]).toBe(T2);
    expect(edited["cv.job"]).toBe(T3);
  });

  it("dates About's roles by the line that lists them, and Links' buttons by their own line", () => {
    const about = read("about", [at(T2, p("Roles: Maker, Writer")), at(T1, p("Job title: Designer"))]);
    expect(about.edited).toMatchObject({ "profile.role.1": T2, "profile.role.2": T2, "profile.role": T2, "profile.jobTitle": T1 });
    const links = read("links", [at(T3, li("Say hello: Write any time"))]);
    const [label] = Object.keys(links.slots).filter((key) => key.endsWith(".label"));
    expect(links.edited[label]).toBe(T3);
    expect(links.edited[label.replace(/label$/, "note")]).toBe(T3);
  });

  it("dates nothing when the blocks have no time, as a body written in a test has none", () => {
    expect(read("cv", [h2("What I do"), li("Design")]).edited).toEqual({});
  });
});

describe("PAGE_SLUGS", () => {
  it("names the nine pages with a row of their own", () => {
    expect(PAGE_SLUGS).toEqual(["cv", "about", "links", "sponsor", "privacy", "terms", "art", "work", "home"]);
  });
});

describe("matchByName", () => {
  const names = [["Alpha", "Alpha, renamed"], ["Beta"], ["Gamma"]];

  it("matches by name whatever the case, as the code or Site Copy has it, wherever it is moved", () => {
    expect(matchByName(["gamma", "ALPHA, RENAMED", "Beta"], names)).toEqual([2, 0, 1]);
  });

  it("as the pages with readers of their own sort a body: own names first, no renaming in place, a repeat merged", () => {
    const own = { also: [["Beta"], [], []], byPlace: false, repeats: "merge" } as const;
    // "Beta" is Beta's own name, though Alpha lists it as another: its own wins
    expect(matchByName(["Beta"], names, own)).toEqual([1]);
    // another name, once no own name matches
    expect(matchByName(["beta"], [["Alpha"], ["Gamma"]], { also: [["Beta"], []] })).toEqual([0]);
    // nothing is renamed in place, and a part written twice is the same part
    expect(matchByName(["Alpha", "Something else", "alpha"], names, own)).toEqual([0, undefined, 0]);
    // by default the repeat is matched as if the first had taken its name, and falls to its place
    expect(matchByName(["Alpha", "Something else", "alpha"], names)).toEqual([0, 1, 2]);
  });

  it("takes an entry no name matches for the one at its place, unless that one is named elsewhere", () => {
    // renamed in place
    expect(matchByName(["Alpha", "Beta, new words", "Gamma"], names)).toEqual([0, 1, 2]);
    // moved and renamed: its place is Gamma's, which is named, so it goes nowhere
    expect(matchByName(["Alpha", "Gamma", "Beta, new words"], names)).toEqual([0, 2, undefined]);
  });

  it("leaves out an entry past the site's last, and a second with the same name", () => {
    expect(matchByName(["Alpha", "Beta", "Gamma", "Delta"], names)).toEqual([0, 1, 2, undefined]);
    expect(matchByName(["Beta", "Beta"], names)).toEqual([1, undefined]);
  });
});

describe("datesOf", () => {
  it("reads a Dates line's two ends however they are joined", () => {
    expect(datesOf("2021 to 2026")).toEqual({ from: "2021", to: "2026" });
    expect(datesOf("2026 to present")).toEqual({ from: "2026", to: "present" });
    expect(datesOf("2021\u20132026")).toEqual({ from: "2021", to: "2026" });
    expect(datesOf("2021 - 2026")).toEqual({ from: "2021", to: "2026" });
    expect(datesOf("2021-present")).toEqual({ from: "2021", to: "present" });
    // a spaced en dash or an em dash, calmed to a comma as the line is read
    expect(datesOf("2011, 2021")).toEqual({ from: "2011", to: "2021" });
    expect(datesOf("Autumn 2019 until Spring 2021")).toEqual({ from: "Autumn 2019", to: "Spring 2021" });
    expect(datesOf("2026")).toEqual({ from: "2026" });
    expect(datesOf("")).toEqual({});
  });
});

describe("a CV body", () => {
  it("reads as the CV does: the profile, what she does, the work, the jobs, skills, education and the closing", () => {
    const words = read("cv", [
      p("I'm Megan."),
      h2("Profile"),
      p("I design things."),
      h2("What I do"),
      li("Product design"),
      li("Web design"),
      p("I move between strategy and code."),
      h2("Selected work"),
      h3("Sea-Buddies"),
      p("An aquarium to decorate."),
      h2("Experience"),
      h3("Founder"),
      p("Organisation: Denot"),
      p("Dates: 2024 to present"),
      li("I run the studio."),
      h3("Designer"),
      p("Organisation: Quadmark"),
      p("Client: Google"),
      p("Dates: 2021 \u2013 2024"),
      p("I designed journeys."),
      p("And taught them."),
      h3("Earlier in my career"),
      p("I danced."),
      h2("Skills and tools"),
      li("Design: Figma, research"),
      li("Code: Next.js: and more"),
      h2("Education"),
      h3("BFA Dance"),
      p("School: Cornish College of the Arts"),
      p("Place: Seattle"),
      h2("Let's talk"),
      p("Write to me."),
    ]);
    expect(words.slots).toEqual({
      "cv.intro.1": "I'm Megan.",
      "cv.intro.2": "I design things.",
      "cv.do.1": "Product design",
      "cv.do.2": "Web design",
      "cv.range": "I move between strategy and code.",
      "cv.work.8.name": "Sea-Buddies",
      "cv.work.8.summary": "An aquarium to decorate.",
      "cv.earlier": "I danced.",
      "cv.job.1.title": "Founder",
      "cv.job.1.organisation": "Denot",
      "cv.job.1.client": "",
      "cv.job.1.from": "2024",
      "cv.job.1.to": "present",
      "cv.job.1.summary.1": "I run the studio.",
      "cv.job.2.title": "Designer",
      "cv.job.2.organisation": "Quadmark",
      "cv.job.2.client": "Google",
      "cv.job.2.from": "2021",
      "cv.job.2.to": "2024",
      "cv.job.2.summary.1": "I designed journeys.",
      "cv.job.2.summary.2": "And taught them.",
      "cv.skill.1.area": "Design",
      "cv.skill.1.detail": "Figma, research",
      "cv.skill.2.area": "Code",
      "cv.skill.2.detail": "Next.js: and more",
      "cv.education.1.award": "BFA Dance",
      "cv.education.1.school": "Cornish College of the Arts",
      "cv.education.1.place": "Seattle",
      "cv.closing.heading": "Let's talk",
      "cv.closing.body": "Write to me.",
    });
    // the lists it gives whole, and how long each is
    expect(words.lists).toEqual({ "cv.intro": 2, "cv.do": 2, "cv.job": 2, "cv.job.1.summary": 1, "cv.job.2.summary": 2, "cv.skill": 2, "cv.education": 1 });
  });

  it("knows a part by its heading whatever its level, case, apostrophe or closing colon, by its other names, and by its Site Copy row's words", () => {
    const words = read(
      "cv",
      [h1("WHAT I DO:"), li("one"), h2("  skills  "), li("Area: detail"), h1("Where I\u2019ve worked."), h3("A job"), h2("Qualifications"), h3("An award")],
      { "cv.ui.heading.experience": "Where I've worked" },
    );
    expect(words.slots).toMatchObject({ "cv.do.1": "one", "cv.skill.1.area": "Area", "cv.job.1.title": "A job", "cv.education.1.award": "An award" });
  });

  it("reads a job's Organisation, Client and Dates lines by their labels in any case, and its other lines as its own", () => {
    const words = read("cv", [
      h2("Experience"),
      h3("Lead"),
      p("organization : Somewhere"),
      p("YEARS: 2019-2021"),
      p("Clients are many: this line is the job's"),
      h3("Second"),
      p("Company: Elsewhere"),
      p(`Dates: 2011 ${EM} 2019`),
    ]);
    expect(words.slots).toMatchObject({
      "cv.job.1.organisation": "Somewhere",
      "cv.job.1.from": "2019",
      "cv.job.1.to": "2021",
      "cv.job.1.summary.1": "Clients are many: this line is the job's",
      "cv.job.2.organisation": "Elsewhere",
      "cv.job.2.from": "2011",
      "cv.job.2.to": "2019",
    });
  });

  it("matches a piece of work to the CV's by its name, as the code or Site Copy words it, wherever it is moved", () => {
    const words = read(
      "cv",
      [
        h2("Selected work"),
        h3("sea-buddies"), // the code's name, in another case, moved to the top
        p("Moved up."),
        h3("Retail, from Site Copy"), // the name its Site Copy row gives it
        p("Found by its row."),
        h3("Waymo, renamed in place"), // no name matches: the work at its place, the third, is Compute with Google
        p("In place."),
        h3("Nothing at all"), // its place, the fourth, is Starboard: no name, but free
        h3("Ten"),
        h3("Eleven"),
        h3("Twelve"),
        h3("Thirteen"),
        h3("Fourteen"),
        h3("Fifteen"), // past the CV's nine: nowhere
        p("Lost."),
      ],
      { "cv.work.1.name": "Retail, from Site Copy" },
    );
    expect(words.slots["cv.work.8.name"]).toBe("sea-buddies");
    expect(words.slots["cv.work.8.summary"]).toBe("Moved up.");
    expect(words.slots["cv.work.1.summary"]).toBe("Found by its row.");
    expect(words.slots["cv.work.3.name"]).toBe("Waymo, renamed in place");
    expect(words.slots["cv.work.4.name"]).toBe("Nothing at all");
    // an entry with no lines leaves its summary as it was
    expect(words.slots).not.toHaveProperty(["cv.work.4.summary"]);
    expect(Object.values(words.slots)).not.toContain("Lost.");
    // a linked list is never given whole: the works it does not name keep their words
    expect(words.lists).toEqual({});
  });

  it("leaves a part, an entry's field or an entry's lines it leaves out as they were, so it never blanks the page", () => {
    expect(read("cv", [h2("What I do"), li("only this")])).toEqual({ slots: { "cv.do.1": "only this" }, lists: { "cv.do": 1 }, edited: {} });
    // a part with nothing under it, or no list items, gives no list
    expect(read("cv", [h2("Experience"), h2("Skills and tools"), h2("What I do"), p("A range, alone.")])).toEqual({ slots: { "cv.range": "A range, alone." }, lists: {}, edited: {} });
    const words = read("cv", [h2("Experience"), h3("A job with no lines"), h2("Education"), h3("An award"), p("No school line")]);
    expect(words.slots).toEqual({ "cv.job.1.title": "A job with no lines", "cv.job.1.client": "", "cv.education.1.award": "An award", "cv.education.1.place": "" });
    expect(words.lists).toEqual({ "cv.job": 1, "cv.education": 1 });
  });

  it("keeps the words under a heading it does not know off the page, until the next it knows", () => {
    const words = read("cv", [p("Intro."), h2("Notes to self"), p("not for the site"), li("nor this"), h3("nor this"), h2("What I do"), li("shown"), h2("Private"), p("hidden"), h2("Skills"), li("A: b")]);
    expect(Object.values(words.slots)).toEqual(["Intro.", "shown", "A", "b"]);
  });

  it("takes a last heading it does not know, after the CV's own parts, as the closing; never one before them or alone", () => {
    expect(read("cv", [h2("What I do"), li("x"), h1("Let\u2019s make something"), p("One."), p("Two."), h3("an entry"), p("not the closing's")]).slots).toMatchObject({
      "cv.closing.heading": "Let\u2019s make something",
      "cv.closing.body": "One.\n\nTwo.",
    });
    // alone, it is a title she gave the page, not a closing
    expect(read("cv", [h1("My CV"), p("words")]).slots).toEqual({});
    // with a part the CV knows after it, it is a part to leave off the page
    expect(read("cv", [h2("Let's talk"), p("words"), h2("What I do"), li("x")]).slots).toEqual({ "cv.do.1": "x" });
    // and only the last: an unknown part before it is left off
    expect(read("cv", [h2("Skills"), li("A: b"), h2("Private"), p("hidden"), h2("Closing words"), p("Shown.")]).slots).toMatchObject({
      "cv.closing.heading": "Closing words",
      "cv.closing.body": "Shown.",
    });
  });

  it("reads a divider as nothing: the words after it are the part's and the entry's they follow, and the closing is as without it", () => {
    const blocks = [h2("Experience"), h3("Lead"), p("Organisation: Somewhere"), p("A line."), h2("Skills"), li("A: b"), h2("Let's talk"), p("Write to me.")];
    const ruled = [h2("Experience"), h3("Lead"), p("Organisation: Somewhere"), block("divider", []), p("A line."), h2("Skills"), li("A: b"), h2("Let's talk"), p("Write to me."), block("divider", []), p("P.S.")];
    const words = read("cv", ruled);
    expect(words.slots).toMatchObject({ "cv.job.1.summary.1": "A line.", "cv.closing.heading": "Let's talk", "cv.closing.body": "Write to me.\n\nP.S." });
    expect(read("cv", ruled.slice(0, -2))).toEqual(read("cv", blocks));
    // a divider at the very end, after the closing, changes nothing
    expect(read("cv", [...blocks, block("divider", [])])).toEqual(read("cv", blocks));
  });

  it("takes em dashes out of every slot it fills", () => {
    const words = read("cv", [p(`Plain ${EM} words`), h2("Experience"), h3(`Lead ${EM} designer`), p(`Organisation: Here ${EM} and there`), h2(`Thanks ${EM} truly`), p("Bye.")]);
    expect(JSON.stringify(words)).not.toContain(EM);
    expect(words.slots["cv.intro.1"]).toBe("Plain, words");
    expect(words.slots["cv.job.1.title"]).toBe("Lead, designer");
  });
});

describe("an About body", () => {
  it("reads as the page does: the title page, In short, the facets, the questions and her profiles", () => {
    const words = read("about", [
      p("Job title: Designer"),
      p("Roles: Founder, Builder \u00b7 Artist"),
      p("A line under her name."),
      h2("In short"),
      p("She designs."),
      h2("Founder, builder, designer, artist"),
      h3("Builder"), // moved first: still the Builder's, and its link to the Starboard study
      p("Heading: Ships things"),
      p("First paragraph."),
      p("Second paragraph."),
      p("Link: Read about it"),
      h3("founder"),
      p("Only a paragraph."),
      h2("Questions"),
      h3("Who is she?"),
      p("A designer."),
      p("And more."),
      h2("Elsewhere"),
      li("LinkedIn (in/someone): Career"),
      li("GitHub: Code"),
      p("Threads (@x): a paragraph is a note, not a profile"),
    ]);
    expect(words.slots).toEqual({
      "profile.jobTitle": "Designer",
      "profile.role.1": "Founder",
      "profile.role.2": "Builder",
      "profile.role.3": "Artist",
      "profile.tagline": "A line under her name.",
      "profile.description": "She designs.",
      "profile.facet.2.role": "Builder",
      "profile.facet.2.heading": "Ships things",
      "profile.facet.2.body.1": "First paragraph.",
      "profile.facet.2.body.2": "Second paragraph.",
      "profile.facet.2.more": "Read about it",
      "profile.facet.1.role": "founder",
      "profile.facet.1.body.1": "Only a paragraph.",
      "profile.question.1.q": "Who is she?",
      "profile.question.1.a": "A designer.\n\nAnd more.",
      "profile.social.linkedin.label": "LinkedIn",
      "profile.social.linkedin.handle": "in/someone",
      "profile.social.linkedin.note": "Career",
      "profile.social.github.label": "GitHub",
      "profile.social.github.note": "Code",
    });
    expect(words.lists).toEqual({ "profile.role": 3, "profile.facet.2.body": 2, "profile.facet.1.body": 1, "profile.question": 1 });
  });

  it("knows a facet by the role its Site Copy row gives it, and the facets' part by its other names", () => {
    const words = read("about", [h2("The four roles"), h3("Maker"), p("Heading: From Site Copy's name")], { "profile.facet.2.role": "Maker" });
    expect(words.slots).toEqual({ "profile.facet.2.role": "Maker", "profile.facet.2.heading": "From Site Copy's name" });
  });
});

describe("a Links body", () => {
  it("reads each list item as a button, matched to the site's by its label, moved or renamed in place", () => {
    const words = read("links", [
      p("These are the buttons: a paragraph, so a note to herself."),
      li("my cv: The whole story"), // moved first, the code's label in another case
      li("See all my work: Renamed in place"), // no name matches: the second place's button is the CV's, named above, so nowhere
      h2("Links"),
      ni("Say hello: Write any time"),
      h2("Private"),
      li("About me: hidden under a heading the page does not know"),
    ]);
    expect(words).toEqual({
      slots: {
        "links.item.2.label": "my cv",
        "links.item.2.note": "The whole story",
        "links.item.7.label": "Say hello",
        "links.item.7.note": "Write any time",
      },
      lists: {},
      edited: {},
    });
  });
});

/** How many items the code gives a list (`cv.job`: its jobs, `cv.do`: what she does). */
const codeCount = (list: string) =>
  new Set(
    Object.keys(DEFAULT_COPY)
      .filter((key) => key.startsWith(`${list}.`))
      .map((key) => key.slice(list.length + 1).split(".")[0])
      .filter((n) => /^\d+$/.test(n)),
  ).size;

describe("pageBodyBlocks", () => {
  /** The pages with readers of their own (the others are read by outline: ./page-outline.test.ts). */
  const OWN = ["cv", "about", "links"] as const satisfies readonly PageSlug[];

  /** Every slot of the page the body is written from: its words, not its headings and labels. */
  const covered: Record<(typeof OWN)[number], (key: string) => boolean> = {
    cv: (key) => key.startsWith("cv.") && !key.startsWith("cv.ui."),
    // knowsAbout is not on the About page: it stays its Site Copy row
    about: (key) => key.startsWith("profile.") && !key.startsWith("profile.ui.") && key !== "profile.knowsAbout",
    links: (key) => key.startsWith("links.") && !key.startsWith("links.ui."),
  };

  it.each(OWN)("writes %s's words as its body, which reads back to exactly the code's words", (slug) => {
    const { slots, lists } = pageWords(slug, readPageBody(pageBodyBlocks(slug, makeT(DEFAULT_COPY))));
    for (const [key, value] of Object.entries(slots)) expect(value, key).toBe(code(key) ?? "");
    const missing = Object.keys(DEFAULT_COPY).filter((key) => covered[slug](key) && !(key in slots));
    expect(missing).toEqual([]);
    // and each list it gives whole is as long as the code's
    for (const [list, count] of Object.entries(lists)) expect(count, list).toBe(codeCount(list));
  });

  it("writes blocks as Notion's API takes them: headings, paragraphs and bullets of plain text, no em dashes", () => {
    for (const slug of OWN) {
      const blocks = pageBodyBlocks(slug, makeT(DEFAULT_COPY));
      expect(blocks.length, slug).toBeGreaterThan(5);
      for (const b of blocks) {
        expect(b.object).toBe("block");
        expect(["heading_2", "heading_3", "paragraph", "bulleted_list_item"]).toContain(b.type);
        const runs = (b[b.type] as { rich_text: { type: string; text: { content: string } }[] }).rich_text;
        expect(runs.length).toBeGreaterThan(0);
        for (const run of runs) {
          expect(Object.keys(run).sort()).toEqual(["text", "type"]);
          expect(run.text.content.length).toBeLessThanOrEqual(2000);
        }
      }
      expect(JSON.stringify(blocks)).not.toMatch(/[\u2014\u2015]/);
    }
    // the CV reads as the CV does, part by part
    const cv = pageBodyBlocks("cv", makeT(DEFAULT_COPY));
    const headings = cv.filter((b) => b.type === "heading_2").map((b) => (b.heading_2 as { rich_text: { text: { content: string } }[] }).rich_text[0].text.content);
    expect(headings).toEqual(["Profile", "What I do", "Selected work", "Experience", "Skills and tools", "Education", code("cv.closing.heading")]);
  });

  it("writes a page's words as they are now, its parts named as Site Copy names them, and reads them back", () => {
    const copy: SiteCopy = { "cv.ui.heading.what": "Services", "cv.do.2": "Reworded in Site Copy", "cv.ui.heading.experience": "Jobs I have had" };
    const t = makeT(resolveCopy(copy, pageSlots("cv")));
    const blocks = pageBodyBlocks("cv", t);
    expect(JSON.stringify(blocks)).toContain("Jobs I have had");
    const { slots } = pageWords("cv", readPageBody(blocks), copy);
    expect(slots["cv.do.2"]).toBe("Reworded in Site Copy");
    expect(slots["cv.job.3.organisation"]).toBe(code("cv.job.3.organisation"));
  });

  it("writes a long line in runs Notion takes, and reads it back whole", () => {
    const long = "word ".repeat(900).trim();
    const t = makeT({ ...DEFAULT_COPY, "links.item.1.note": long });
    const blocks = pageBodyBlocks("links", t);
    expect((blocks[0].bulleted_list_item as { rich_text: unknown[] }).rich_text).toHaveLength(3);
    expect(pageWords("links", readPageBody(blocks)).slots["links.item.1.note"]).toBe(long);
  });
});
