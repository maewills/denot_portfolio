import { describe, expect, it } from "vitest";

import { isHideable } from "@/lib/copy/slots";
import { splitCaption } from "./alt-text";
import { collectHeadings } from "./headings";
import { artText, authorOf, contentQuery, personNamed, pictureWords, readContent, readPerson, readNote, schemaOf, type Person, workText } from "./rows";
import { everyRow } from "./client";
import { isPageRow, noteSlug, offsetIn, slugify, zonedTime } from "./properties";
import type { NotionRow, RichRun } from "./types";

const text = (s: string): RichRun[] => (s ? [{ type: "text", plain_text: s, text: { content: s } }] : []);

type FileItem = { type: string; name?: string; file?: { url: string }; external?: { url: string } };

/** A file uploaded to Notion, as a query gives it: an address that expires. */
const upload = (name: string): FileItem => ({ type: "file", name, file: { url: `https://s3.example/${name}?X-Amz-Signature=sig` } });

/** A row of a REPO THEM database, as a query returns it. */
function row(props: {
  id?: string;
  kind?: string | null;
  title?: string;
  published?: boolean;
  slug?: string;
  date?: { start: string; time_zone?: string | null } | null;
  description?: string;
  tags?: { name: string; color?: string }[];
  category?: string;
  featured?: boolean;
  author?: string;
  cover?: NotionRow["cover"];
  image?: FileItem[];
  desktopImage?: FileItem[];
  mobileImage?: FileItem[];
  font?: string;
  text?: string;
  link?: string;
  order?: number | null;
  hidden?: boolean;
  workType?: string;
  year?: string;
  role?: string;
  client?: string;
  theme?: string;
  in_trash?: boolean;
  edited?: string;
}): NotionRow {
  const p: NonNullable<NotionRow["properties"]> = {
    Title: { type: "title", title: text(props.title ?? "A note") },
    Published: { type: "checkbox", checkbox: props.published ?? true },
    Slug: { type: "rich_text", rich_text: text(props.slug ?? "") },
    "Published Date": { type: "date", date: props.date === undefined ? { start: "2026-11-01" } : props.date },
    Description: { type: "rich_text", rich_text: text(props.description ?? "") },
    Tags: { type: "multi_select", multi_select: props.tags ?? [] },
    Category: { type: "select", select: props.category ? { name: props.category, color: "blue" } : null },
    Featured: { type: "checkbox", checkbox: props.featured ?? false },
    Author: { type: "rich_text", rich_text: text(props.author ?? "") },
    Image: { type: "files", files: props.image ?? [] },
    "Desktop Image": { type: "files", files: props.desktopImage ?? [] },
    "Mobile Image": { type: "files", files: props.mobileImage ?? [] },
    Font: { type: "select", select: props.font ? { name: props.font } : null },
    Text: { type: "rich_text", rich_text: text(props.text ?? "") },
    Link: { type: "url", url: props.link ?? null },
    Order: { type: "number", number: props.order ?? null },
    Hidden: { type: "checkbox", checkbox: props.hidden ?? false },
    "Work Type": { type: "rich_text", rich_text: text(props.workType ?? "") },
    Year: { type: "rich_text", rich_text: text(props.year ?? "") },
    Role: { type: "rich_text", rich_text: text(props.role ?? "") },
    Client: { type: "rich_text", rich_text: text(props.client ?? "") },
    Theme: { type: "select", select: props.theme ? { name: props.theme, color: "orange" } : null },
  };
  if (props.kind !== null) p.Kind = { type: "select", select: { name: props.kind ?? "Post" } };
  return {
    object: "page",
    id: props.id ?? "11111111-2222-3333-4444-555555555555",
    created_time: "2026-10-01T09:00:00.000Z",
    last_edited_time: props.edited ?? "2026-11-27T10:00:00.000Z",
    in_trash: props.in_trash ?? false,
    cover: props.cover ?? null,
    properties: p,
  };
}

describe("readNote", () => {
  it("reads a ticked Post as a note", () => {
    const note = readNote(
      row({
        title: "Haunting the grid",
        description: "A moonlit sketch.",
        tags: [{ name: "Design", color: "purple" }, { name: "Odd", color: "chartreuse" }],
        category: "Guides",
        featured: true,
        author: "Megan Williams",
        font: "Serif",
      }),
    );
    expect(note).toMatchObject({
      title: "Haunting the grid",
      slug: "haunting-the-grid",
      description: "A moonlit sketch.",
      date: "2026-11-01",
      category: { name: "Guides" },
      tags: [{ name: "Design", color: "purple" }, { name: "Odd", color: "default" }],
      featured: true,
      author: "Megan Williams",
      font: "serif",
      fullWidth: false,
    });
  });

  it("uses Slug when it is set, its slashes joined as hyphens", () => {
    expect(readNote(row({ slug: "CI/CD basics" }))?.slug).toBe("ci-cd-basics");
  });

  it("is null for an unticked, trashed, untitled row, or a row of another Kind", () => {
    expect(readNote(row({ published: false }))).toBeNull();
    expect(readNote(row({ in_trash: true }))).toBeNull();
    expect(readNote(row({ title: "" }))).toBeNull();
    expect(readNote(row({ kind: "Page" }))).toBeNull();
    expect(readNote(row({ kind: "Site Copy" }))).toBeNull();
  });

  it("takes every ticked row as a note in a database without a Kind", () => {
    expect(readNote(row({ kind: null }))?.title).toBe("A note");
  });

  it("keeps a date still to come: whether it is live is decided when it is shown", () => {
    expect(readNote(row({ date: { start: "2099-01-01" } }))?.date).toBe("2099-01-01");
  });

  it("takes the page's own cover before the Image property, never Notion's file address", () => {
    const withBoth = readNote(
      row({
        cover: { type: "file", file: { url: "https://s3.example/cover.png?sig" } },
        image: [{ type: "file", name: "x.png", file: { url: "https://s3.example/x.png?sig" } }],
      }),
    );
    expect(withBoth?.cover).toMatchObject({ owner: "page", field: "cover" });
    expect(JSON.stringify(withBoth)).not.toContain("s3.example");
    const imageOnly = readNote(row({ image: [{ type: "external", external: { url: "https://example.com/a.jpg" } }] }));
    expect(imageOnly?.cover).toMatchObject({ field: "prop", prop: "Image", index: 0, external: "https://example.com/a.jpg" });
  });
});

describe("readContent", () => {
  it("sorts the rows into notes, people and Site Copy", () => {
    const content = readContent([
      row({ id: "a", title: "Note" }),
      row({ id: "b", kind: "Person", title: "Megan Williams", description: "Designer", text: "Makes things." }),
      row({ id: "c", kind: "Site Copy", title: "field-notes.intro", text: "From Notion." }),
      row({ id: "d", kind: "Site Copy", title: "field-notes.intro", text: "A second row loses." }),
      row({ id: "e", kind: "Site Copy", title: "field-notes.empty", text: "Nothing yet.", published: false }),
      row({ id: "f", kind: "Page", title: "About" }),
    ]);
    expect(content.notes.map((n) => n.title)).toEqual(["Note"]);
    expect(content.people).toEqual([{ name: "Megan Williams", role: "Designer", bio: "Makes things." }]);
    expect(content.copy).toEqual({ "field-notes.intro": "From Notion." });
    expect(content.pictures).toEqual({});
  });

  it("reads every slot, keeps a ticked blank row as blank, and trims the words", () => {
    const content = readContent([
      row({ id: "a", kind: "Site Copy", title: "hero.title", text: "  Denot  " }),
      row({ id: "b", kind: "Site Copy", title: "intro.builds.5", text: "" }),
      row({ id: "c", kind: "Site Copy", title: "about.body.1", text: "Line one\nLine two" }),
      row({ id: "d", kind: "Site Copy", title: "", text: "No key, no slot." }),
      row({ id: "e", kind: "Site Copy", title: "privacy.intro", text: "Gone.", in_trash: true }),
    ]);
    expect(content.copy).toEqual({ "hero.title": "Denot", "intro.builds.5": "", "about.body.1": "Line one\nLine two" });
  });

  it("knows when each slot's row was last edited, to weigh it against a Page row's line", () => {
    const content = readContent([
      row({ id: "a", kind: "Site Copy", title: "hero.title", text: "Denot", edited: "2026-12-05T18:01:00.000Z" }),
      row({ id: "b", kind: "Site Copy", title: "hero.title", text: "A second row loses", edited: "2026-12-06T09:00:00.000Z" }),
      row({ id: "c", kind: "Site Copy", title: "intro.builds.5", text: "" }),
    ]);
    // the time of the row whose words show, not a later duplicate's
    expect(content.copyEdited).toEqual({ "hero.title": "2026-12-05T18:01:00.000Z", "intro.builds.5": "2026-11-27T10:00:00.000Z" });
  });

  it("takes a line that can go off its page when its only rows are unticked, and never otherwise", () => {
    const content = readContent([
      // merged into another line and unticked: off
      row({ id: "a", kind: "Site Copy", title: "about.body.2", text: "Merged into about.body.3.", published: false, edited: "2026-12-05T18:00:00.000Z" }),
      row({ id: "b", kind: "Site Copy", title: "about.body.4", text: "Older.", published: false, edited: "2026-12-04T10:00:00.000Z" }),
      row({ id: "c", kind: "Site Copy", title: "about.body.4", text: "Newer.", published: false, edited: "2026-12-05T17:58:00.000Z" }),
      // a duplicate tried out and the original unticked: the ticked row shows
      row({ id: "d", kind: "Site Copy", title: "intro.builds.1", text: "The original.", published: false }),
      row({ id: "e", kind: "Site Copy", title: "intro.builds.1", text: "The new words." }),
      // a Hidden row is put away: it says nothing
      row({ id: "f", kind: "Site Copy", title: "about.body.5", text: "Put away.", published: false, hidden: true }),
      // a slot that must keep words: unticked, it shows the code's
      row({ id: "g", kind: "Site Copy", title: "hero.title", text: "Unticked.", published: false }),
      // which lines can go is the copy layer's to say (src/lib/copy/slots.ts, isHideable)
    ], { hasKind: true, hideable: isHideable });
    expect(content.copy).toEqual({ "about.body.2": "", "about.body.4": "", "intro.builds.1": "The new words." });
    // when it was unticked, the latest of its rows: a Page row's line edited before gives way
    expect(content.copyEdited).toEqual({
      "about.body.2": "2026-12-05T18:00:00.000Z",
      "about.body.4": "2026-12-05T17:58:00.000Z",
      "intro.builds.1": "2026-11-27T10:00:00.000Z",
    });
  });

  it("takes em dashes out of the site's own words, never out of a note or a bio", () => {
    const EM = "\u2014"; // an escape: no file holds the dash itself
    const content = readContent([
      row({ id: "a", kind: "Site Copy", title: "meta.support.title", text: `Sponsor ${EM} Megan` }),
      row({ id: "b", title: `Trust ${EM} and the Bad Fan`, description: `"Quoted."${EM}Clive Thompson` }),
      row({ id: "c", kind: "Person", title: "Megan Williams", text: `Designer ${EM} and writer` }),
    ]);
    expect(content.copy["meta.support.title"]).toBe("Sponsor, Megan");
    expect(content.notes[0]).toMatchObject({ title: `Trust ${EM} and the Bad Fan`, description: `"Quoted."${EM}Clive Thompson` });
    expect(content.people[0].bio).toBe(`Designer ${EM} and writer`);
  });

  it("reads each ticked Work row's Order by its Slug: the book's order", () => {
    const work = (id: string, slug: string, order: number | null, more: Parameters<typeof row>[0] = {}) =>
      row({ id, kind: "Work", title: slug, slug, order, ...more });
    const content = readContent([
      work("w1", "starboard", 1),
      work("w2", "repothem", 2),
      work("w3", "sea-buddies", null), // no number: not in the book
      work("w4", "deadgoodclub", 3, { published: false }), // unticked
      work("w5", "mobilefreemondays", 4, { hidden: true }), // hidden
      work("w6", "", 5), // no Slug to tie it to
      work("w7", "starboard", 9), // a second row for the same work: the first wins
      work("w8", "  how-to-puzzle-out-ai-writing  ", 6), // spaces around a Slug
      row({ id: "p1", kind: "Post", title: "A note", slug: "a-note", order: 7 }), // a note's Order is not the book's
      work("w9", "oracle-cards", 0, { in_trash: true }), // in the bin
    ]);
    expect(content.workOrder).toEqual({ starboard: 1, repothem: 2, "how-to-puzzle-out-ai-writing": 6 });
    expect(content.notes.map((note) => note.slug)).toEqual(["a-note"]);
  });

  it("reads a row whose key is also a name every object has (constructor, toString) like any other", () => {
    const content = readContent([
      row({ id: "a", kind: "Site Copy", title: "constructor", text: "Kept." }),
      row({ id: "w1", kind: "Work", title: "toString", slug: "toString", order: 1 }),
      row({ id: "w2", kind: "Work", title: "valueOf", slug: "valueOf", order: 2 }),
    ]);
    expect(Object.hasOwn(content.copy, "constructor")).toBe(true);
    expect(content.copy.constructor).toBe("Kept.");
    expect(Object.hasOwn(content.workOrder, "tostring") || Object.hasOwn(content.workOrder, "toString")).toBe(true);
    expect(Object.values(content.workOrder)).toEqual([1, 2]);
  });

  it("takes a notes-only database's description as Field Notes' intro, its em dashes out, but never over a Site Copy row", () => {
    expect(readContent([], { hasKind: false, description: "Notes \u2014 from the shed." }).copy).toEqual({ "field-notes.intro": "Notes, from the shed." });
    expect(readContent([], { hasKind: true, description: "The database." }).copy).toEqual({});
    expect(readContent([row({ kind: "Site Copy", title: "field-notes.intro", text: "From the row." })], { hasKind: false, description: "The database." }).copy).toEqual({
      "field-notes.intro": "From the row.",
    });
  });

  it("reads no Work rows in a notes-only database", () => {
    expect(readContent([row({ kind: null, title: "A note", order: 1 })]).workOrder).toEqual({});
  });

  it("reads a Work row's Desktop Image and Mobile Image as its computer and phone pictures, by its Slug", () => {
    const work = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Work", title: slug, slug, ...more });
    const content = readContent([
      work("w1", "google-retail-training", { desktopImage: [upload("home.png"), upload("second.png")], mobileImage: [upload("lesson.png")] }),
      work("w2", "starboard", { desktopImage: [{ type: "external", external: { url: "https://example.com/board.png" } }] }),
      work("w3", "oracle-cards", { mobileImage: [upload("card.png")] }),
      work("w4", "sea-buddies"), // no pictures: the code's
      work("w5", "deadgoodclub", { desktopImage: [upload("x.png")], hidden: true }), // hidden
      work("w6", "repothem", { desktopImage: [upload("x.png")], published: false }), // unticked
      work("w7", "google-retail-training", { desktopImage: [upload("late.png")] }), // a second row: the first wins
      work("w8", "", { desktopImage: [upload("x.png")] }), // no Slug
      row({ id: "c1", kind: "Site Copy", title: "starboard", desktopImage: [upload("x.png")] }), // not a Work row
    ]);
    expect(Object.keys(content.workPictures)).toEqual(["google-retail-training", "starboard", "oracle-cards"]);
    // the first file of each: one picture a frame
    expect(content.workPictures["google-retail-training"].desktop).toMatchObject({ owner: "page", id: "w1", field: "prop", prop: "Desktop Image", index: 0, name: "home.png" });
    expect(content.workPictures["google-retail-training"].phone).toMatchObject({ id: "w1", prop: "Mobile Image", index: 0, name: "lesson.png" });
    expect(content.workPictures.starboard).toEqual({ desktop: expect.objectContaining({ external: "https://example.com/board.png" }) });
    expect(content.workPictures["oracle-cards"]).toEqual({ phone: expect.objectContaining({ prop: "Mobile Image" }) });
    // never Notion's address, which expires within the hour
    expect(JSON.stringify(content)).not.toContain("s3.example");
  });

  it("reads a Work row's words by its Slug, each field trimmed and calmed, and an empty one left out", () => {
    const work = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Work", slug, ...more });
    const content = readContent([
      work("w1", "google-retail-training", {
        title: " Google Retail Training ",
        workType: "Learning programme",
        description: "A programme people come back to \u2014 again",
        year: "2024",
        role: "Digital Experience Designer",
        client: "Google, via Quadmark",
        link: " https://example.com/retail ",
        theme: "Learning journeys at scale",
      }),
      work("w2", "starboard", { title: "Starboard Manifest" }), // its Title alone
      work("w3", "oracle-cards", { title: "", order: 2 }), // no words at all: left out
      work("w4", "deadgoodclub", { title: "Hidden", hidden: true }),
      work("w5", "repothem", { title: "Unticked", published: false }),
      work("w6", "google-retail-training", { title: "A second row" }), // the first wins
      row({ id: "c1", kind: "Site Copy", title: "book.project.starboard.name", text: "Not a Work row" }),
    ]);
    expect(content.workWords).toEqual({
      "google-retail-training": {
        name: "Google Retail Training",
        workType: "Learning programme",
        // no em dash on the site, as in Site Copy (./dashes.ts)
        description: expect.not.stringContaining("\u2014"),
        year: "2024",
        role: "Digital Experience Designer",
        client: "Google, via Quadmark",
        link: "https://example.com/retail",
        theme: "Learning journeys at scale",
      },
      starboard: { name: "Starboard Manifest" },
    });
    expect(content.workWords["google-retail-training"].description).toMatch(/^A programme people come back to\W+again$/);
    // the words never become Site Copy here: the site lays them over it (src/lib/pages/work-words.ts)
    expect(content.copy).toEqual({ "book.project.starboard.name": "Not a Work row" });
  });

  it("reads each ticked Page row by its Slug: where its body is, and when it last changed", () => {
    const page = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Page", title: slug.toUpperCase(), slug, ...more });
    const content = readContent([
      page("p1", "cv"),
      page("p2", " about "), // spaces around a Slug
      page("p3", "links", { published: false }), // unticked
      page("p4", "links", { hidden: true }), // hidden
      page("p5", ""), // no Slug to tie it to
      page("p6", "cv"), // a second row for the same page: the first wins
      page("p7", "home"), // a page the site has no row for: kept, and passed over where it is read
      page("p8", "links", { in_trash: true }), // in the bin
      row({ id: "w1", kind: "Work", title: "cv", slug: "cv" }), // a Work row is not a Page row
      row({ id: "c1", kind: "Site Copy", title: "cv.range", text: "Site Copy" }),
    ]);
    expect(content.pageRows).toEqual({
      cv: { id: "p1", lastEdited: "2026-11-27T10:00:00.000Z" },
      about: { id: "p2", lastEdited: "2026-11-27T10:00:00.000Z" },
      home: { id: "p7", lastEdited: "2026-11-27T10:00:00.000Z" },
    });
    // a Page row's own properties never become words: its body does (src/lib/pages/page-words.ts)
    expect(content.copy).toEqual({ "cv.range": "Site Copy" });
    expect(content.notes).toEqual([]);
    expect(content.workPages).toEqual({ cv: { id: "w1", lastEdited: "2026-11-27T10:00:00.000Z" } });
    expect(readContent([row({ kind: null, title: "A note", slug: "cv" })]).pageRows).toEqual({});
  });

  it("reads a Work row's Text as the words of its pictures and its link", () => {
    const text = [
      "the home screen on web and phone",
      "Alt: Starboard Manifest: the home page, headed \"Your vision board\"",
      "",
      "alt text: Starboard Manifest \u2014 on a phone",
      "",
      "Credit: Images: Google",
      " link:  starboardmanifest.com ",
    ].join("\n");
    expect(workText(text)).toEqual({
      shotCaption: "the home screen on web and phone",
      // the words after the label, colons and all
      desktopAlt: 'Starboard Manifest: the home page, headed "Your vision board"',
      phoneAlt: "Starboard Manifest, on a phone",
      credit: "Images: Google",
      siteLabel: "starboardmanifest.com",
    });
    const content = readContent([row({ id: "w1", kind: "Work", title: "Starboard Manifest", slug: "starboard", text })]);
    expect(content.workWords.starboard).toMatchObject({ name: "Starboard Manifest", shotCaption: "the home screen on web and phone", phoneAlt: "Starboard Manifest, on a phone", credit: "Images: Google" });
  });

  it("reads what a Work row's Text has and no more", () => {
    // labelled lines wherever they stand, alone or inside a paragraph
    expect(workText("Credit: Images: Waymo")).toMatchObject({ credit: "Images: Waymo", shotCaption: undefined, desktopAlt: undefined, phoneAlt: undefined, siteLabel: undefined });
    expect(workText("Link: the repo on GitHub\nthe live demo\nAlt: REPO THEM: the live demo")).toMatchObject({ siteLabel: "the repo on GitHub", shotCaption: "the live demo", desktopAlt: "REPO THEM: the live demo" });
    // the phone's picture alone: a bare Alt: stands for the computer's, and fills nothing
    const phoneOnly = readContent([row({ id: "w1", kind: "Work", title: "", slug: "starboard", text: "Alt:\n\nAlt: On a phone" })]).workWords.starboard;
    expect(phoneOnly).toEqual({ phoneAlt: "On a phone" });
    // other work has no caption: its first paragraph is its Alt: line alone
    expect(workText("Alt: A white car\r\n\r\nAlt: On a phone")).toMatchObject({ shotCaption: "", desktopAlt: "A white car", phoneAlt: "On a phone" });
    // an empty Text says nothing, so the row's other words stand alone
    expect(readContent([row({ id: "w1", kind: "Work", title: "Starboard", slug: "starboard", text: "  " })]).workWords.starboard).toEqual({ name: "Starboard" });
  });

  it("reads an Art row's pictures in order, each with its phone version and its words", () => {
    const art = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Art", title: slug, slug, ...more });
    const content = readContent([
      art("a1", "dance", {
        desktopImage: [upload("stage-wide.jpg"), upload("rehearsal.jpg"), upload("bow.jpg")],
        mobileImage: [upload("stage-tall.jpg")],
        text: "Giselle, 2009\nAlt: Four dancers mid-leap on a bare stage\n\nRehearsal \u2014 Seattle\n\nAlt:",
      }),
      art("a2", "fiction", { mobileImage: [upload("chart.jpg")] }),
      art("a3", "world-zombie-day"), // no pictures: the drawn plate stays
      art("a4", "drawings", { desktopImage: [upload("x.jpg")], hidden: true }),
      art("a5", "dance", { desktopImage: [upload("late.jpg")] }), // a second row: the first wins
    ]);
    expect(Object.keys(content.artPictures)).toEqual(["dance", "fiction"]);
    const [stage, rehearsal, bow] = content.artPictures.dance;
    expect(stage.desktop).toMatchObject({ id: "a1", prop: "Desktop Image", index: 0 });
    expect(stage.mobile).toMatchObject({ id: "a1", prop: "Mobile Image", index: 0 });
    expect(stage).toMatchObject({ caption: "Giselle, 2009", alt: "Four dancers mid-leap on a bare stage" });
    // no Mobile Image at its place: the one picture on every screen; no em dash in the site's words
    expect(rehearsal).toMatchObject({ desktop: { index: 1 }, caption: "Rehearsal, Seattle", alt: null });
    expect(rehearsal).not.toHaveProperty("mobile");
    // a bare Alt: marks it as decoration
    expect(bow).toMatchObject({ caption: "", alt: "" });
    // a Mobile Image alone is shown on every screen
    expect(content.artPictures.fiction).toEqual([{ desktop: expect.objectContaining({ prop: "Mobile Image", index: 0 }), caption: "", alt: null }]);
  });

  it("reads an Art row's Title and Description as its chapter's words, and keeps the row to read its page by", () => {
    const art = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Art", slug, ...more });
    const content = readContent([
      art("a1", "youtube", { title: " Hiraesu Caf\u00e9 // Dreamwave LoFi ", description: " A meadow \u2014 at the edge of the map. " }),
      art("a2", "etsy", { title: "Il Fuoco Designs" }), // no Description: the title alone
      art("a3", "dance", { title: "", description: "" }), // says nothing: left out, its row still kept
      art("a4", "youtube", { title: "A second row", description: "Never read." }), // the first ticked row wins
      art("a5", "fiction", { title: "Unticked", published: false }),
      art("a6", "world-zombie-day", { title: "Hidden", hidden: true }),
      art("a7", "music", { title: "Birdie Jung", link: " https://jungrdryas.bandcamp.com/track/tonights-a-drum " }), // its Link: where its button goes
    ]);
    expect(content.artWords).toEqual({
      // trimmed, and no em dash in the site's words
      youtube: { title: "Hiraesu Caf\u00e9 // Dreamwave LoFi", description: "A meadow, at the edge of the map." },
      etsy: { title: "Il Fuoco Designs" },
      music: { title: "Birdie Jung", link: "https://jungrdryas.bandcamp.com/track/tonights-a-drum" },
    });
    expect(Object.keys(content.artPages)).toEqual(["youtube", "etsy", "dance", "music"]);
    expect(content.artPages.youtube).toEqual({ id: "a1", lastEdited: expect.any(String) });
    // an Art row's words are never Site Copy
    expect(content.copy).toEqual({});
  });

  it("reads an Art row's Link as where its button goes, and its Text's Link: line as the button's words, never a picture's", () => {
    const art = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Art", title: "", slug, ...more });
    const content = readContent([
      art("a1", "youtube", { link: " https://www.youtube.com/@hiraesu.cafe.dreamwave ", text: "Link:  Watch the films \u2014 all of them " }),
      art("a2", "etsy", {
        desktopImage: [upload("shirt.jpg"), upload("tote.jpg")],
        // the Link: line inside a picture's paragraph, and between them: neither is a picture's words
        text: "The shirt\nAlt: A black T-shirt\nlink: Visit the shop\n\nThe tote\nAlt: A canvas tote",
      }),
      art("a3", "music", { link: "https://jungrdryas.bandcamp.com/track/tonights-a-drum" }),
    ]);
    expect(content.artWords).toEqual({
      youtube: { link: "https://www.youtube.com/@hiraesu.cafe.dreamwave", linkLabel: "Watch the films, all of them" },
      etsy: { linkLabel: "Visit the shop" },
      // kept as typed: whether a button can take it is the site's to say (src/lib/site/art.ts, placeUrl)
      music: { link: "https://jungrdryas.bandcamp.com/track/tonights-a-drum" },
    });
    expect(content.artPictures.etsy.map(({ caption, alt }) => ({ caption, alt }))).toEqual([
      { caption: "The shirt", alt: "A black T-shirt" },
      { caption: "The tote", alt: "A canvas tote" },
    ]);
    // the first Link: line counts; a Text of pictures alone has none
    expect(artText("Link: One\nLink: Two")).toEqual({ pictures: "", linkLabel: "One" });
    expect(artText("The owl\nAlt: An owl")).toEqual({ pictures: "The owl\nAlt: An owl" });
    // a bare Link: line says nothing, so the button keeps its words
    expect(readContent([art("a1", "youtube", { text: "Link:" })]).artWords).toEqual({});
  });

  it("gives a chapter's first ticked row its pictures too, even when it has none and a later row does", () => {
    const art = (id: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Art", title: "Dance", slug: "dance", ...more });
    const content = readContent([art("a1"), art("a2", { desktopImage: [upload("late.jpg")] })]);
    expect(content.artPictures).toEqual({});
    expect(content.artPages.dance.id).toBe("a1");
  });

  it("takes a chapter off the Art page when its Art row is unticked, and never otherwise", () => {
    const art = (id: string, slug: string, more: Parameters<typeof row>[0] = {}) => row({ id, kind: "Art", title: slug, slug, ...more });
    const content = readContent([
      art("a1", "world-zombie-day", { published: false }), // unticked: off
      art("a2", " drawings ", { published: false, desktopImage: [upload("cat.jpg")] }), // unticked, spaces around its Slug: off, its pictures unread
      art("a3", "dance", { published: false, hidden: true }), // unticked but Hidden: passed over, so the chapter stays
      art("a4", "fiction", { published: false }), // unticked, but a ticked row for it below keeps it on
      art("a5", "fiction", { desktopImage: [upload("chart.jpg")] }),
      art("a6", "", { published: false }), // no Slug to tie it to
      art("a7", "youtube", { published: false, in_trash: true }), // in the bin
      row({ id: "w1", kind: "Work", title: "etsy", slug: "etsy", published: false }), // an unticked Work row is not an Art row
      row({ id: "c1", kind: "Site Copy", title: "art.section.etsy.title", published: false }),
    ]);
    expect(content.artOff).toEqual(["world-zombie-day", "drawings"]);
    expect(Object.keys(content.artPictures)).toEqual(["fiction"]);
    // ticked rows alone: nothing is off
    expect(readContent([art("b1", "dance"), art("b2", "drawings", { hidden: true })]).artOff).toEqual([]);
    // the ticked row wins wherever it comes
    expect(readContent([art("c1", "dance"), art("c2", "dance", { published: false })]).artOff).toEqual([]);
  });

  it("reads pictures' words a paragraph each: the caption, and an Alt: line", () => {
    expect(pictureWords("")).toEqual([]);
    expect(pictureWords("One\r\n\r\nTwo\nmore\n  \nalt text: Three's alt")).toEqual([
      { caption: "One", alt: null },
      { caption: "Two more", alt: null },
      { caption: "", alt: "Three's alt" },
    ]);
  });

  it("reads a Site Copy row's Image as that slot's picture, never Notion's file address", () => {
    const content = readContent([
      row({ id: "a", kind: "Site Copy", title: "meta.site.image", text: "Denot", image: [{ type: "file", name: "share.png", file: { url: "https://s3.example/share.png?sig" } }] }),
      row({ id: "b", kind: "Site Copy", title: "meta.terms.image", text: "Terms", image: [{ type: "external", external: { url: "https://example.com/terms.png" } }] }),
      row({ id: "c", kind: "Site Copy", title: "meta.home.image", text: "No picture yet" }),
      row({ id: "d", kind: "Site Copy", title: "meta.site.image", text: "Loses", image: [{ type: "external", external: { url: "https://example.com/loses.png" } }] }),
    ]);
    expect(content.pictures["meta.site.image"]).toMatchObject({ owner: "page", id: "a", field: "prop", prop: "Image", index: 0 });
    expect(content.pictures["meta.terms.image"]).toMatchObject({ external: "https://example.com/terms.png" });
    expect(Object.keys(content.pictures)).toEqual(["meta.site.image", "meta.terms.image"]);
    expect(content.copy["meta.site.image"]).toBe("Denot");
    expect(JSON.stringify(content)).not.toContain("s3.example");
  });

  it("matches a note's author to a Person whatever the case and spacing", () => {
    const people: Person[] = [{ name: "Megan  Williams", role: "", bio: "" }];
    expect(authorOf({ author: "megan williams" }, people)?.name).toBe("Megan  Williams");
    expect(authorOf({ author: "Someone else" }, people)).toBeUndefined();
    expect(authorOf({}, people)).toBeUndefined();
  });

  it("reads a Person only when ticked", () => {
    expect(readPerson(row({ kind: "Person", title: "Ghost", published: false }))).toBeNull();
  });

  it("reads a Person's portrait, job title, bio and link", () => {
    const person = readPerson(
      row({
        kind: "Person",
        title: "Megan Aileen Williams",
        description: "Product, UX and Web Designer",
        text: "A line about her.",
        link: "https://denot.app/about",
        image: [{ type: "file", name: "megan.jpg", file: { url: "https://s3.example/megan.jpg?sig" } }],
      }),
    );
    expect(person).toMatchObject({ name: "Megan Aileen Williams", role: "Product, UX and Web Designer", bio: "A line about her.", link: "https://denot.app/about" });
    expect(person?.image).toMatchObject({ field: "prop", prop: "Image", index: 0 });
    expect(JSON.stringify(person)).not.toContain("s3.example");
  });

  it("keeps a Person's Link only when it is a path or an https address", () => {
    const link = (link: string) => readPerson(row({ kind: "Person", title: "Guest", link }))?.link;
    expect(link("/about")).toBe("/about");
    expect(link("https://example.com/me")).toBe("https://example.com/me");
    expect(link("javascript:alert(1)")).toBeUndefined();
    expect(link("//evil.example")).toBeUndefined();
    expect(link("http://example.com")).toBeUndefined();
    expect(link("")).toBeUndefined();
  });

  it("reads people beside notes and Site Copy", () => {
    const content = readContent([row({ id: "p", kind: "Person", title: "Megan Aileen Williams" }), row({ id: "n", title: "A note" })]);
    expect(content.people.map((p) => p.name)).toEqual(["Megan Aileen Williams"]);
    expect(content.notes).toHaveLength(1);
  });

  it("finds a person by any of their names", () => {
    const people: Person[] = [{ name: "Megan Aileen Williams", role: "", bio: "" }];
    expect(personNamed(people, "Megan Williams", "megan  aileen WILLIAMS")?.name).toBe("Megan Aileen Williams");
    expect(personNamed(people, "", "Megan Williams")).toBeUndefined();
  });
});

describe("the query", () => {
  it("asks a REPO THEM database for ticked posts, people, Work and Page rows, and every Site Copy and Art row", () => {
    const schema = schemaOf({ Title: { type: "title" }, Kind: { type: "select" } });
    expect(schema).toEqual({ hasKind: true, titleProperty: "Title" });
    const body = contentQuery(schema)("cursor-2");
    expect(body.start_cursor).toBe("cursor-2");
    expect(body.page_size).toBe(100);
    const ticked = { property: "Published", checkbox: { equals: true } };
    const ofKind = (name: string) => ({ property: "Kind", select: { equals: name } });
    const kind = (name: string) => ({ and: [ticked, ofKind(name)] });
    // every slot, not only Field Notes': all the site's words are Site Copy rows
    // and the Work and Art rows, for the book's order and their pictures, and the Page rows, for their bodies;
    // every Site Copy and Art row, ticked or not, since an unticked one takes
    // its line (one that can go) or its chapter off the page
    expect(body.filter).toEqual({ or: [kind("Post"), kind("Person"), ofKind("Site Copy"), kind("Work"), ofKind("Art"), kind("Page")] });
    expect(contentQuery(schema)()).not.toHaveProperty("start_cursor");
  });

  it("asks a notes-only database for every ticked row", () => {
    const schema = schemaOf({ Name: { type: "title" } });
    expect(schema).toEqual({ hasKind: false, titleProperty: "Name" });
    expect(contentQuery(schema)().filter).toEqual({ property: "Published", checkbox: { equals: true } });
  });
});

describe("dates and slugs", () => {
  it("keeps a date alone, and gives a zoned time its offset that day", () => {
    expect(zonedTime("2026-11-28")).toBe("2026-11-28");
    expect(zonedTime("2026-11-28T16:00:00.000+01:00")).toBe("2026-11-28T16:00:00.000+01:00");
    expect(zonedTime("2026-07-01T16:00:00.000", "Europe/London")).toBe("2026-07-01T16:00:00.000+01:00");
    expect(zonedTime("2026-12-01T16:00:00.000", "Europe/London")).toBe("2026-12-01T16:00:00.000+00:00");
    expect(zonedTime("2026-12-01T16:00:00.000")).toBe("2026-12-01T16:00:00.000Z");
    expect(offsetIn("Not/AZone", "2026-12-01T16:00")).toBe("Z");
  });

  it("makes addresses from words", () => {
    expect(slugify("Haunting the Grid: Part 2!")).toBe("haunting-the-grid-part-2");
    expect(slugify("Café & crème")).toBe("cafe-and-creme");
    expect(noteSlug("", "ニュース")).toBe("ニュース");
  });
});

describe("alt text and headings", () => {
  it("reads an image's alt text from its caption's Alt: line, and shows the rest", () => {
    const { caption, alt } = splitCaption(text("Alt: A pencil grid\nThe first sketch."));
    expect(alt).toBe("A pencil grid");
    expect(caption.map((r) => r.plain_text).join("")).toBe("The first sketch.");
    expect(splitCaption(text("Just a caption"))).toMatchObject({ alt: null });
    expect(splitCaption(text("Alt:")).alt).toBe("");
  });

  it("outlines headings under the note's title, never skipping a level, with unique anchors", () => {
    const h = (type: string, s: string) => ({ id: `${type}-${s}`, type, [type]: { rich_text: text(s) } });
    const headings = collectHeadings([h("heading_2", "Start"), h("heading_3", "Deep"), h("heading_1", "Start")]);
    expect(headings.map((x) => [x.tag, x.anchor])).toEqual([
      ["h2", "start"],
      ["h3", "deep"],
      ["h2", "start-2"],
    ]);
  });
});

describe("a picture's version", () => {
  const signed = (path: string, sig: string) => `https://prod-files-secure.s3.us-west-2.amazonaws.com/ws/${path}?X-Amz-Signature=${sig}`;
  const cover = (path: string, sig: string, edited: string) => {
    const r = row({ cover: { type: "file", file: { url: signed(path, sig) } }, image: [{ type: "file", name: "a.png", file: { url: signed(`img-${path}`, sig) } }] });
    return readNote({ ...r, last_edited_time: edited })!;
  };

  it("holds through an edit to the note's words and Notion's hourly new signature", () => {
    const a = cover("file-1/cover.png", "aaa", "2026-11-27T10:00:00.000Z");
    const b = cover("file-1/cover.png", "bbb", "2026-11-28T09:00:00.000Z");
    expect(a.cover!.v).toMatch(/^[0-9a-f]{16}$/);
    expect(b.cover!.v).toBe(a.cover!.v);
  });

  it("changes with a new upload, which Notion gives a new path", () => {
    expect(cover("file-2/cover.png", "aaa", "x").cover!.v).not.toBe(cover("file-1/cover.png", "aaa", "x").cover!.v);
  });

  it("falls back to the last edit only where there is no address to read", () => {
    const r = row({ cover: { type: "file", file: {} as { url: string } } });
    expect(readNote({ ...r, last_edited_time: "2026-11-27T10:00:00.000Z" })!.cover!.v).toBe("2026-11-27T10:00:00.000Z");
  });
});

describe("everyRow", () => {
  it("keeps the page rows of every page of results, and drops data sources and results with no id", async () => {
    const pages = [
      { results: [{ object: "page", id: "a" }, { object: "data_source", id: "ds" }, { object: "page" }], has_more: true, next_cursor: "c1" },
      { results: [{ object: "page", id: "b" }, null, "nonsense"], has_more: false, next_cursor: null },
    ];
    const asked: (string | undefined)[] = [];
    const rows = await everyRow(
      async (body: { cursor?: string }) => pages[asked.push(body.cursor) - 1],
      (cursor) => ({ cursor }),
    );
    expect(rows.map((r) => r.id)).toEqual(["a", "b"]);
    expect(asked).toEqual([undefined, "c1"]);
    expect(isPageRow({ id: 7 })).toBe(false);
    // the one door rows come in by: a row with an empty id is never let in
    expect(isPageRow({ id: "" })).toBe(false);
  });
});
