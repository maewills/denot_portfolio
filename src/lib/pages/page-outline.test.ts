/**
 * The pages read by outline (./page-outline.ts, ./outlined-pages.ts): how a
 * body's headings find their parts, how a part's lines find their pieces,
 * what is left as it was, and each page's body written from its words and
 * read back to exactly those words.
 */
import { describe, expect, it } from "vitest";

import { artSectionsWithWords, drawingsWithWords } from "@/lib/copy/art";
import { themesWithWords } from "@/lib/copy/portfolio";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy, type SiteCopy, type SlotKey } from "@/lib/copy/slots";
import { itemsOf } from "@/lib/copy/reader";
import { makeT } from "@/lib/copy/words";
import { SECTIONS } from "@/lib/site/art";
import { withPageBodies } from "@/lib/pages/page-words";
import { THEMES } from "@/lib/site/portfolio";
import type { ReadBlock } from "@/lib/notion/blocks";
import { pageBodyBlocks, pageSlots, pageWords, readPageBody, type PageSlug } from "./page-body";
import { field, labelled, list, quote, readOutline, seq, text, type Outline } from "./page-outline";
import { pageWordsCollector } from "./page-lines";
import { OUTLINED_SLUGS } from "./outlined-pages";

type Run = { plain_text: string; annotations?: { bold?: boolean } };

let n = 0;
const block = (type: string, runs: Run[]): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: runs } }) as unknown as ReadBlock;
const plain = (words: string): Run[] => [{ plain_text: words }];
const bold = (label: string, rest: string): Run[] => [{ plain_text: label, annotations: { bold: true } }, { plain_text: rest }];

const p = (words: string) => block("paragraph", plain(words));
const h1 = (words: string) => block("heading_1", plain(words));
const h2 = (words: string) => block("heading_2", plain(words));
const h3 = (words: string) => block("heading_3", plain(words));
const li = (words: string) => block("bulleted_list_item", plain(words));
const q = (words: string) => block("quote", plain(words));
const hr = () => block("divider", []);
const bp = (label: string, rest: string) => block("paragraph", bold(label, rest));
const bli = (label: string, rest: string) => block("bulleted_list_item", bold(label, rest));

/** A body's slots and lists, as the site reads them against `copy`. */
const read = (slug: PageSlug, blocks: ReadBlock[], copy: SiteCopy = {}) => pageWords(slug, readPageBody(blocks), copy);
const code = (key: string) => DEFAULT_COPY[key as SlotKey];
const EM = "\u2014"; // an escape: no file holds the dash itself

describe("a part's heading", () => {
  it("finds its section by the title's words, as the code or Site Copy has them, in any case, wherever it is moved", () => {
    const words = read(
      "privacy",
      [h2("YOUR RIGHTS:"), p("Rights intro."), h1("Things we track"), p("Collect intro."), h2("Data security"), p("Secure.")],
      { "privacy.collect.title": "Things we track" },
    );
    expect(words.slots).toEqual({
      "privacy.rights.title": "YOUR RIGHTS:",
      "privacy.rights.intro": "Rights intro.",
      "privacy.collect.title": "Things we track",
      "privacy.collect.intro": "Collect intro.",
      "privacy.security.title": "Data security",
      "privacy.security.body": "Secure.",
    });
  });

  it("takes a heading no name matches for the section at its own place, renamed, unless that one is named elsewhere", () => {
    // renamed in place: the second section is How We Use Information
    expect(read("privacy", [h2("Information We Collect"), h2("What we do with it"), p("Use intro.")]).slots).toMatchObject({
      "privacy.use.title": "What we do with it",
      "privacy.use.intro": "Use intro.",
    });
    // its place is named elsewhere in the body: its words go nowhere
    const words = read("privacy", [h2("Cookies"), h2("Nobody knows this one"), p("Lost."), h2("How We Use Information")]);
    expect(Object.values(words.slots)).not.toContain("Lost.");
    // and past the page's last section, nowhere
    const past = read("work", [...THEMES.map((theme) => h2(theme.title)), h2("Notes to self"), p("Private.")]);
    expect(Object.values(past.slots)).not.toContain("Private.");
  });

  it("reads the Work page's postscript by its name alone: its line and its link's words, as the About page's", () => {
    const themes = THEMES.flatMap((theme) => [h2(theme.title), p(`${theme.id} intro.`)]);
    const words = read("work", [...themes, h2("P.S."), p("The author has a page too."), p("Link: Meet her")]).slots;
    expect(words).toMatchObject({ "portfolio.ui.ps.line": "The author has a page too.", "portfolio.ui.ps.link": "Meet her" });
    // the heading only names it: the pencilled mark stays its Site Copy row
    expect(words).not.toHaveProperty("portfolio.ui.ps.mark");
    // by its other names, wherever it is
    expect(read("work", [h2("Postscript"), p("Ahead of the rest.")]).slots).toEqual({ "portfolio.ui.ps.line": "Ahead of the rest." });
    // and as Site Copy rewords its mark
    expect(read("work", [h2("PPS"), p("Again.")], { "portfolio.ui.ps.mark": "PPS" }).slots).toEqual({ "portfolio.ui.ps.line": "Again." });
    // never by its place: a heading of hers after the themes that names nothing stays hers alone
    const hers = read("work", [...themes, h2("Notes to self"), p("Private."), p("Link: Mine")]).slots;
    expect(Object.keys(hers).filter((key) => key.startsWith("portfolio.ui.ps."))).toEqual([]);
    expect(Object.values(hers)).not.toContain("Private.");
  });

  it("knows a part by its other names", () => {
    expect(read("sponsor", [h2("Thank you"), p("Thanks, all.")]).slots).toEqual({ "support.ui.thanks": "Thanks, all." });
    expect(read("home", [h2("Experience design"), p("Title: Makes")]).slots).toEqual({ "xd.title": "Makes" });
  });

  it("is a section's title on the legal and other pages, but only names the part on the home page", () => {
    expect(read("terms", [h2("services"), p("We make things.")]).slots).toEqual({ "terms.services.title": "services", "terms.services.body": "We make things." });
    // the home page's eyebrow labels stay their Site Copy rows
    const words = read("home", [h2("About"), p("Title: A studio of one"), h2("intro"), p("Title: Spaces")], { "about.label": "ABOUT THE STUDIO" });
    expect(words.slots).toEqual({ "about.title": "A studio of one", "intro.title": "Spaces" });
    // a section's eyebrow label, as Site Copy rewords it, names it too
    expect(read("home", [h2("About the studio"), p("Title: Renamed")], { "about.label": "ABOUT THE STUDIO" }).slots).toEqual({ "about.title": "Renamed" });
  });

  it("reads a Heading 3 in a part with entries as its entry, matched by name, by its other names or by its place", () => {
    // "We build:" names no entry: it takes the first, renamed where it stands
    const words = read("home", [h2("Intro"), h3("We build:"), li("Apps"), li("Sites"), h3("Cards"), p("One."), p("Two.")]);
    expect(words.slots).toEqual({ "intro.card.1": "One.", "intro.card.2": "Two.", "intro.builds.heading": "We build:", "intro.builds.1": "Apps", "intro.builds.2": "Sites" });
    expect(words.lists).toEqual({ "intro.builds": 2 });
    const art = read("art", [h2("Image-making"), h3("the ghost"), p("Alt: A ghost, in pencil"), h3("A new caption for the cat")]);
    expect(art.slots).toEqual({
      "art.ui.drawings.heading": "Image-making",
      "art.drawing.8.caption": "the ghost",
      "art.drawing.8.alt": "A ghost, in pencil",
      "art.drawing.2.caption": "A new caption for the cat",
    });
  });
});

describe("a part's lines", () => {
  /** A part of each kind of piece, to read lines into. */
  const outline: Outline = {
    opening: [
      text("privacy.use.intro"),
      list("privacy.use"),
      text("privacy.rights.intro"),
      field("privacy.updated", ["Updated"], "legal.updated.label"),
      seq("intro.card", 4),
      quote("about.pullquote"),
    ],
    sections: [],
  };
  const words = (...blocks: ReadBlock[]) => readOutline(outline, readPageBody(blocks));

  it("gives text before a list to the text before it, and text after it to the next text piece", () => {
    expect(words(p("Before."), p("And more."), li("One"), li("Two"), p("After.")).slots).toMatchObject({
      "privacy.use.intro": "Before.\n\nAnd more.",
      "privacy.use.1": "One",
      "privacy.use.2": "Two",
      "privacy.rights.intro": "After.",
    });
  });

  it("gives text after the last text piece to the last before it, and fills a sequence in order", () => {
    const sequence: Outline = { opening: [text("privacy.use.intro"), field("privacy.updated", ["Updated"])], sections: [] };
    expect(readOutline(sequence, readPageBody([p("Intro."), p("Updated: today"), p("A last line.")])).slots).toEqual({
      "privacy.use.intro": "Intro.\n\nA last line.",
      "privacy.updated": "today",
    });
    const cards: Outline = { opening: [seq("intro.card", 2)], sections: [] };
    expect(readOutline(cards, readPageBody([p("One."), p("Two."), p("Three, past the last place.")])).slots).toEqual({ "intro.card.1": "One.", "intro.card.2": "Two." });
  });

  it("reads a field as `Label: value`, its label as the page words it or by another name, or as a bold label, with or without its colon", () => {
    expect(words(p("Last updated: 1 December 2026")).slots).toEqual({ "privacy.updated": "1 December 2026" });
    expect(words(p("updated : 2 December")).slots).toEqual({ "privacy.updated": "2 December" });
    expect(words(bp("Updated", " 3 December")).slots).toEqual({ "privacy.updated": "3 December" });
    expect(words(bp("Last updated:", " 4 December")).slots).toEqual({ "privacy.updated": "4 December" });
    expect(readOutline(outline, readPageBody([p("Changed on: 5 December")]), { "legal.updated.label": "Changed on:" }).slots).toEqual({ "privacy.updated": "5 December" });
    // a line whose label names no field is text
    expect(words(p("Noted: not a field")).slots).toEqual({ "privacy.use.intro": "Noted: not a field" });
  });

  it("reads a quote block as the part's quote", () => {
    expect(words(p("Text."), q("Quoted.")).slots).toEqual({ "privacy.use.intro": "Text.", "about.pullquote": "Quoted." });
  });

  it("takes the first line that gives a field as the field's, and the rest as nothing", () => {
    expect(words(p("Updated: first"), p("Updated: second")).slots).toEqual({ "privacy.updated": "first" });
  });

  it("reads a quote block as text in a part with no quote, and quotes after the first as more of the quote", () => {
    const plainPart: Outline = { opening: [text("privacy.use.intro")], sections: [] };
    expect(readOutline(plainPart, readPageBody([q("Quoted, as text.")])).slots).toEqual({ "privacy.use.intro": "Quoted, as text." });
    expect(words(q("One."), q("Two.")).slots).toEqual({ "about.pullquote": "One.\n\nTwo." });
  });

  it("places text after a field or a labelled line in the first text piece after it", () => {
    // the field is the fourth piece: the text after it goes on to the sequence after it, not back to the intro
    expect(words(p("Intro."), p("Updated: today"), p("A card."), p("Another card.")).slots).toEqual({
      "privacy.use.intro": "Intro.",
      "privacy.updated": "today",
      "intro.card.1": "A card.",
      "intro.card.2": "Another card.",
    });
    const labelledPart: Outline = {
      opening: [text("privacy.collect.intro"), labelled("item", [["privacy.collect.logData.label", "privacy.collect.logData"]]), text("privacy.cookies.choice")],
      sections: [],
    };
    expect(readOutline(labelledPart, readPageBody([p("Before."), bli("Logs", " what the server keeps"), p("After.")])).slots).toEqual({
      "privacy.collect.intro": "Before.",
      "privacy.collect.logData.label": "Logs",
      "privacy.collect.logData": "what the server keeps",
      "privacy.cookies.choice": "After.",
    });
  });

  it("keeps a placeholder in curly brackets as written, and takes out em dashes", () => {
    const got = words(p(`By {name} ${EM} and friends.`), li(`One ${EM} two`));
    expect(got.slots).toEqual({ "privacy.use.intro": "By {name}, and friends.", "privacy.use.1": "One, two" });
    expect(JSON.stringify(read("privacy", [h2(`Cookies ${EM} all of them`), bp(`Season ${EM} kept:`, ` here ${EM} there`)]))).not.toContain(EM);
  });
});

describe("a labelled line", () => {
  it("with a bold label, sets the label as written and the value; matched by name, an unknown label by its place", () => {
    const words = read("privacy", [
      h2("Information We Collect"),
      p("We collect a little."),
      bli("Server logs:", " Our host keeps a short log."), // no name matches: the first place, Log Data
      bli("analytics", ": Counted, with consent."), // a colon after the bold words is the label's
      bli("Cookies:", " Small files."),
    ]);
    expect(words.slots).toEqual({
      "privacy.collect.title": "Information We Collect",
      "privacy.collect.intro": "We collect a little.",
      "privacy.collect.logData.label": "Server logs:",
      "privacy.collect.logData": "Our host keeps a short log.",
      "privacy.collect.analytics.label": "analytics:",
      "privacy.collect.analytics": "Counted, with consent.",
      "privacy.collect.cookies.label": "Cookies:",
      "privacy.collect.cookies": "Small files.",
    });
  });

  it("with no bold, keeps the page's label and sets the value, the longest label first", () => {
    const words = read("privacy", [
      h2("Cookies"),
      // a label whose words end with a colon needs it: this is the intro
      p("Season after season we keep nothing."),
      p("Analytics Cookies: Only with consent."),
      p("Essential Cookies: Needed."),
      li("Google Analytics 4 (Google): cookies {cookie} and {cookie2}."),
      // text after the labelled lines is the line under them
      p("Change your mind with {button}."),
    ]);
    expect(words.slots).toEqual({
      "privacy.cookies.title": "Cookies",
      "privacy.cookies.intro": "Season after season we keep nothing.",
      "privacy.cookies.analytics": "Only with consent.",
      "privacy.cookies.essential": "Needed.",
      "privacy.cookies.ga": "(Google): cookies {cookie} and {cookie2}.",
      "privacy.cookies.choice": "Change your mind with {button}.",
    });
  });

  it("knows a label by its Site Copy words", () => {
    expect(read("privacy", [h2("Information We Collect"), li("Server data: kept briefly.")], { "privacy.collect.logData.label": "Server data:" }).slots).toMatchObject({
      "privacy.collect.logData": "kept briefly.",
    });
  });
});

describe("a list", () => {
  it("is the body's whole: the site blanks the code's items past its last, and takes more than the code has", () => {
    const fewer = withPageBodies({}, { privacy: readPageBody([h2("Your Rights"), li("Ask"), li("Object")]) });
    const t = makeT(resolveCopy(fewer, ["privacy."]));
    expect(itemsOf(t, "privacy.rights", 0)).toEqual(["Ask", "Object"]);
    expect(fewer["privacy.rights.5"]).toBe("");
    const more = withPageBodies({}, { terms: readPageBody([h2("User Responsibilities"), ...Array.from({ length: 7 }, (_, i) => li(`Rule ${i + 1}`))]) });
    expect(itemsOf(makeT(resolveCopy(more, ["terms."])), "terms.responsibilities", 0)).toEqual(Array.from({ length: 7 }, (_, i) => `Rule ${i + 1}`));
  });

  it("in a designed component's places, stops at its last place", () => {
    const words = read("home", [h2("Builds"), ...Array.from({ length: 5 }, (_, i) => li(`If ${i + 1}.`)), p("Closing.")]);
    expect(words.lists).toEqual({ "xd.if": 3 });
    expect(words.slots).toEqual({ "xd.if.1": "If 1.", "xd.if.2": "If 2.", "xd.if.3": "If 3.", "xd.closing": "Closing." });
    const t = makeT(resolveCopy(withPageBodies({}, { home: readPageBody([h2("Builds"), li("Only one.")]) }), ["xd."]));
    expect([t("xd.if.1"), t("xd.if.2"), t("xd.if.3")]).toEqual(["Only one.", "", ""]);
  });

  it("on the Art and Work pages, leaves each drawing and theme on its own, matched by name", () => {
    const art = withPageBodies({}, { art: readPageBody([h2("Image-making"), h3("The ghost"), p("Alt: A ghost, drawn in pencil"), h3("The witch, renamed in place")]) });
    const drawings = drawingsWithWords(makeT(resolveCopy(art, ["art."])));
    const ghost = drawings.find((drawing) => drawing.src === "/drawings/ghost.png");
    expect(ghost).toMatchObject({ caption: "The ghost", alt: "A ghost, drawn in pencil" });
    // no name matches: the drawing at its place, the second
    expect(drawings[1].caption).toBe("The witch, renamed in place");
    expect(drawings[0]).toMatchObject({ caption: code("art.drawing.1.caption"), alt: code("art.drawing.1.alt") });
    const last = THEMES.at(-1)!;
    const work = withPageBodies({}, { work: readPageBody([h2("Zero to one, renamed"), h2(last.title), p("A new intro.")]) });
    const themes = themesWithWords(makeT(resolveCopy(work, ["portfolio."])));
    expect(themes.at(-1)).toMatchObject({ id: last.id, title: last.title, intro: "A new intro." });
    expect(themes[0]).toMatchObject({ id: THEMES[0].id, title: "Zero to one, renamed", intro: THEMES[0].intro });
  });

  it("of paragraphs is a chapter's whole body", () => {
    const copy = withPageBodies({}, { art: readPageBody([h2("Dance"), p("One paragraph."), li("And a bullet.")]) });
    const dance = artSectionsWithWords(makeT(resolveCopy(copy, ["art."]))).find((section) => section.id === "dance");
    expect(dance?.body).toEqual(["One paragraph.", "And a bullet."]);
  });
});

describe("what a body fills, gathered", () => {
  it("puts only words, sets a slot even to nothing, and counts a list only when it has entries", () => {
    const { words, put, set, count, list: whole } = pageWordsCollector();
    put("cv.range", "");
    put("cv.earlier", "Before that.");
    set("cv.job.1.client", "");
    count("cv.skill", 0);
    count("cv.job", 2);
    whole("cv.do", [{ text: "Design" }, { text: "" }, { text: "Build" }]);
    whole("cv.intro", []);
    expect(words).toEqual({
      slots: { "cv.earlier": "Before that.", "cv.job.1.client": "", "cv.do.1": "Design", "cv.do.2": "Build" },
      lists: { "cv.job": 2, "cv.do": 2 },
      edited: {},
    });
  });
});

describe("the closing", () => {
  it("is the words after a divider, or under a heading the closing is called", () => {
    expect(read("privacy", [h2("Contact Us"), p("Ask us."), hr(), p("Subject to change.")]).slots).toEqual({
      "privacy.contact.title": "Contact Us",
      "privacy.contact.intro": "Ask us.",
      "privacy.footnote": "Subject to change.",
    });
    expect(read("terms", [h2("Footnote"), p("Changes happen.")]).slots).toEqual({ "terms.footnote": "Changes happen." });
    expect(read("sponsor", [p("Intro."), hr(), p("Thanks.")]).slots).toEqual({ "support.ui.intro": "Intro.", "support.ui.thanks": "Thanks." });
  });

  it("on a page with none, a divider is only a line across the page", () => {
    expect(read("work", [p("Intro."), hr(), p("More intro.")]).slots).toEqual({ "portfolio.ui.intro": "Intro.\n\nMore intro." });
  });
});

describe("leaving something out", () => {
  it("changes nothing: a part, a piece or a field the body leaves out keeps its words, and a seq its other places", () => {
    expect(read("privacy", [])).toEqual({ slots: {}, lists: {}, edited: {} });
    expect(read("privacy", [h2("Your Rights")])).toEqual({ slots: { "privacy.rights.title": "Your Rights" }, lists: {}, edited: {} });
    const home = withPageBodies({}, { home: readPageBody([h2("About"), p("A new first paragraph.")]) });
    const t = makeT(resolveCopy(home, ["about."]));
    expect(t("about.body.1")).toBe("A new first paragraph.");
    for (const k of [2, 3, 4, 5, 6, 7, 8]) expect(t(`about.body.${k}` as SlotKey)).toBe(code(`about.body.${k}`));
    expect(t("about.title")).toBe(code("about.title"));
    expect(t("about.pullquote")).toBe(code("about.pullquote"));
  });

  it("keeps the words before the first heading off the home page, which has no opening", () => {
    expect(read("home", [p("A note to myself.")]).slots).toEqual({});
  });
});

describe("the newest edit", () => {
  /** A block last edited at `time`, as src/lib/notion/blocks.ts keeps it. */
  const at = (time: string, made: ReadBlock): ReadBlock => ({ ...made, edited: time });
  const T0 = "2026-11-20T09:00:00.000Z";
  const T1 = "2026-12-04T10:21:00.000Z";
  const T2 = "2026-12-05T18:01:00.000Z";
  const T3 = "2026-12-06T09:00:00.000Z";

  it("dates each slot by the latest of the blocks it was read from, and a list by its newest item", () => {
    const words = read("home", [
      at(T1, h2("Hero")),
      at(T2, p("Prehead: Once upon a time")),
      at(T1, p("A first paragraph.")),
      at(T3, p("A second.")),
      at(T2, h2("About")),
      at(T1, p("Title: A studio")),
      at(T1, p("One.")),
      at(T3, p("Two.")),
      at(T2, q("A quote.")),
      at(T1, h2("Builds")),
      at(T1, li("If one.")),
      at(T2, li("If two.")),
    ]);
    expect(words.edited).toEqual({
      "hero.prehead": T2,
      "hero.body": T3,
      "about.title": T1,
      "about.body.1": T1,
      "about.body.2": T3,
      "about.pullquote": T2,
      "xd.if.1": T1,
      "xd.if.2": T2,
      "xd.if": T2,
    });
    // a section's title is its heading's words, dated by the heading
    expect(read("privacy", [at(T2, h2("Your Rights"))]).edited).toEqual({ "privacy.rights.title": T2 });
    // a labelled line dates its label and its value
    expect(read("privacy", [at(T1, h2("Information We Collect")), at(T3, bli("Visit logs:", " counted, never kept"))]).edited).toEqual({
      "privacy.collect.title": T1,
      "privacy.collect.logData.label": T3,
      "privacy.collect.logData": T3,
    });
  });

  it("keeps the dates when a divider's words fold into the part before it", () => {
    const title = code(`portfolio.theme.${THEMES[0].id}.title`)!;
    const words = read("work", [at(T1, p("Intro.")), at(T1, h2(title)), at(T1, p("Its intro.")), at(T2, hr()), at(T3, p("Folded in."))]);
    expect(words.edited).toEqual({ "portfolio.ui.intro": T1, [`portfolio.theme.${THEMES[0].id}.title`]: T1, [`portfolio.theme.${THEMES[0].id}.intro`]: T3 });
  });

  it("lets a Site Copy row edited after the body's line win, and a line edited after the row win", () => {
    const bodies = {
      home: readPageBody([
        at(T1, h2("Hero")),
        at(T1, p("Prehead: Written for her")),
        at(T1, p("A body written for her.")),
        at(T1, h2("About")),
        at(T1, p("Title: A one-person studio")),
        at(T3, p("Rewritten in the body since.")),
      ]),
    };
    const copy = { "hero.prehead": "ONCE UPON A TIME", "hero.body": "Her newer words.", "about.title": "Her older words", "about.body.1": "Her row, before the body's line." };
    const rows = { "hero.prehead": T2, "hero.body": T2, "about.title": T0, "about.body.1": T2 };
    const t = makeT(resolveCopy(withPageBodies(copy, bodies, rows), ["hero.", "about."]));
    expect(t("hero.prehead")).toBe("ONCE UPON A TIME");
    expect(t("hero.body")).toBe("Her newer words.");
    expect(t("about.title")).toBe("A one-person studio");
    expect(t("about.body.1")).toBe("Rewritten in the body since.");
  });

  it("lets the body win in a tie, or when either time is unknown, as it always has", () => {
    const bodies = { home: readPageBody([at(T2, h2("Hero")), at(T2, p("Prehead: The body's")), h2("About"), p("Title: Undated")]) };
    const copy = { "hero.prehead": "The row's", "about.title": "The row's title" };
    expect(withPageBodies(copy, bodies, { "hero.prehead": T2, "about.title": T3 })).toMatchObject({ "hero.prehead": "The body's", "about.title": "Undated" });
    expect(withPageBodies(copy, bodies)).toMatchObject({ "hero.prehead": "The body's", "about.title": "Undated" });
  });

  it("keeps a list item whose row was edited after the body's list, and blanks the rest past its last", () => {
    const bodies = { privacy: readPageBody([at(T1, h2("Your Rights")), at(T1, li("Ask")), at(T2, li("Object"))]) };
    const copy = { "privacy.rights.3": "Her third, added since", "privacy.rights.4": "An older fourth" };
    const out = withPageBodies(copy, bodies, { "privacy.rights.3": T3, "privacy.rights.4": T1 });
    expect(itemsOf(makeT(resolveCopy(out, ["privacy."])), "privacy.rights", 0)).toEqual(["Ask", "Object", "Her third, added since"]);
    expect(out["privacy.rights.4"]).toBe("");
  });

  it("takes her edits since a home page body was written for her from the site's words: a merged line, the lines it replaced unticked", () => {
    // the body, written on one day from the code's words, every block dated then
    const written = pageBodyBlocks("home", makeT(DEFAULT_COPY)).map((made) => ({ ...made, id: `w${++n}`, edited: T1 }) as unknown as ReadBlock);
    const merged = "Megan designs digital experiences. With a steady pull toward the vintage and the uncanny, a taste for the surreal and a fondness for mystery.";
    // her rows the next day, as readContent gives them: an unticked line that can go is ""
    const copy: SiteCopy = { "hero.prehead": "ONCE UPON A TIME", "about.body.3": merged, "about.body.2": "", "about.body.4": "", "about.body.5": "", "about.body.7": "" };
    const rows = Object.fromEntries(Object.keys(copy).map((key) => [key, T2]));
    const t = makeT(resolveCopy(withPageBodies(copy, { home: readPageBody(written) }, rows), ["hero.", "about."]));
    expect(t("hero.prehead")).toBe("ONCE UPON A TIME");
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((k) => t(`about.body.${k}` as SlotKey))).toEqual([code("about.body.1"), "", merged, "", "", code("about.body.6"), "", code("about.body.8")]);
    // the lines she left alone keep the body's words
    expect(t("hero.title")).toBe(code("hero.title"));
    expect(t("about.pullquote")).toBe(code("about.pullquote"));
  });
});

// ---------------------------------------------------------------- each page, written and read back

/** Every slot as the pages read them: the code's, and Site Copy's over them. */
const prefixes = [...new Set(Object.keys(DEFAULT_COPY).map((key) => `${key.split(".")[0]}.`))];
const resolved = (copy: SiteCopy) => resolveCopy(copy, prefixes);

/** Site Copy rewording some slots of each page: a section title, a label, a list item blanked at the end. */
const REWORDED: SiteCopy = {
  "support.ui.involved.heading": "Join in",
  "support.ui.coffee.intro": "A coffee, from Site Copy.",
  "privacy.collect.title": "What we collect, from Site Copy",
  "privacy.collect.logData.label": "Server data:",
  "privacy.use.4": "",
  "privacy.cookies.posthog.label": "PostHog, the product analytics",
  "legal.updated.label": "Updated on:",
  "legal.email.label": "Write to:",
  "terms.ip.title": "Who owns what",
  "terms.responsibilities.2": "Keep out of places you should not be",
  "art.ui.drawings.heading": "Drawings",
  "art.drawing.3.caption": "The skeleton, reworded",
  "art.section.fiction.title": "Novels",
  "portfolio.theme.public.title": "For the public",
  "portfolio.ui.intro": "Work, by {name}, from Site Copy.",
  "hero.subtitle": "AppCraft, from Site Copy.",
  "about.label": "THE STUDIO",
  "intro.builds.heading": "We build:",
  "about.body.3": "A third paragraph, from Site Copy.",
  "xd.if.2": "If it should feel made by hand.",
};

describe.each(OUTLINED_SLUGS)("the %s page's body", (slug) => {
  it.each([
    ["the code's words", {}],
    ["Site Copy's words", REWORDED],
  ] as const)("written from %s, reads back to exactly the words the page shows", (_, copy) => {
    const t = makeT(resolveCopy(copy, pageSlots(slug)));
    const blocks = pageBodyBlocks(slug, t);
    const body = readPageBody(blocks);
    expect(resolved(withPageBodies(copy, { [slug]: body }))).toEqual(resolved(copy));
    // and the body says every word of the page's it was written from
    const { slots } = pageWords(slug, body, copy);
    expect(Object.keys(slots).length).toBeGreaterThan(3);
  });

  it("is written as Notion's API takes it: headings, paragraphs, bullets, quotes and a divider, plain or bold, no em dashes", () => {
    const blocks = pageBodyBlocks(slug, makeT(resolveCopy({}, pageSlots(slug))));
    expect(blocks.length).toBeGreaterThan(5);
    for (const b of blocks) {
      expect(b.object).toBe("block");
      expect(["heading_2", "heading_3", "paragraph", "bulleted_list_item", "quote", "divider"]).toContain(b.type);
      if (b.type === "divider") {
        expect(b.divider).toEqual({});
        continue;
      }
      const runs = (b[b.type] as { rich_text: { type: string; text: { content: string }; annotations?: unknown }[] }).rich_text;
      expect(runs.length).toBeGreaterThan(0);
      for (const run of runs) {
        expect(run.type).toBe("text");
        expect(run.text.content.length).toBeLessThanOrEqual(2000);
        if (run.annotations) expect(run.annotations).toEqual({ bold: true });
      }
    }
    expect(JSON.stringify(blocks)).not.toMatch(/[\u2014\u2015]/);
  });
});

/** A block's words, as written. */
const wordsOf = (b: { type: string; [payload: string]: unknown }) =>
  ((b[b.type] as { rich_text?: { text: { content: string }; annotations?: { bold?: boolean } }[] }).rich_text ?? []).map((run) => (run.annotations?.bold ? `**${run.text.content}**` : run.text.content)).join("");

describe("the bodies written", () => {
  const written = (slug: PageSlug) => pageBodyBlocks(slug, makeT(resolveCopy({}, pageSlots(slug)))).map((b) => `${b.type}: ${wordsOf(b)}`);

  it("give each section its title as a heading, a field as `Label: value`, a labelled item with its label in bold, and the closing after a divider", () => {
    const privacy = written("privacy");
    expect(privacy[0]).toBe(`paragraph: Last updated: ${code("privacy.updated")}`);
    expect(privacy[1]).toBe(`heading_2: ${code("privacy.collect.title")}`);
    expect(privacy).toContain(`bulleted_list_item: **${code("privacy.collect.logData.label")}** ${code("privacy.collect.logData")}`);
    expect(privacy).toContain(`paragraph: **${code("privacy.cookies.season.label")}** ${code("privacy.cookies.season")}`);
    expect(privacy).toContain(`paragraph: Email: ${code("privacy.contact.email")}`);
    expect(privacy.slice(-2)).toEqual(["divider: ", `paragraph: ${code("privacy.footnote")}`]);
  });

  it("name the home page's parts, and put the pull quote after the fifth paragraph", () => {
    const home = written("home");
    expect(home.filter((line) => line.startsWith("heading_2"))).toEqual(["heading_2: Hero", "heading_2: Intro", "heading_2: Selected work", "heading_2: About", "heading_2: Builds"]);
    const at = home.indexOf(`quote: ${code("about.pullquote")}`);
    expect(home[at - 1]).toBe(`paragraph: ${code("about.body.5")}`);
    expect(home[at + 1]).toBe(`paragraph: ${code("about.body.6")}`);
  });

  it("follow the code's drawings, chapters and themes", () => {
    const art = written("art");
    expect(art.filter((line) => line.startsWith("heading_2"))).toEqual([`heading_2: ${code("art.ui.drawings.heading")}`, ...SECTIONS.map((section) => `heading_2: ${section.title}`)]);
    expect(art.filter((line) => line.startsWith("heading_3"))).toEqual(drawingsWithWords(makeT(DEFAULT_COPY)).map((drawing) => `heading_3: ${drawing.caption}`));
    // and the Work page's postscript after its themes, its mark the heading, its line under it
    const work = written("work");
    expect(work.filter((line) => line.startsWith("heading_2"))).toEqual([
      ...themesWithWords(makeT(DEFAULT_COPY)).map((theme) => `heading_2: ${theme.title}`),
      `heading_2: ${code("portfolio.ui.ps.mark")}`,
    ]);
    expect(work.slice(-3)).toEqual([
      `heading_2: ${code("portfolio.ui.ps.mark")}`,
      `paragraph: ${code("portfolio.ui.ps.line")}`,
      `paragraph: Link: ${code("portfolio.ui.ps.link")}`,
    ]);
  });
});
