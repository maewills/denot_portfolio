/**
 * The stand-in Notion's content (e2e/support/fake-notion.mts): a "Denot
 * content" database, REPO THEM's shape, holding what Field Notes reads and
 * what it must leave alone:
 *
 * - three live notes: one featured, with a cover and every block type Field
 *   Notes draws; one with code; one with an outside cover;
 * - a draft (unticked) and a scheduled note (dated 2099), which must never show;
 * - a Person row, the featured note's author;
 * - Site Copy rows: one, ticked, for every slot on the site, with the
 *   code's words (as the real database holds them, `npm run notion:seed-copy`),
 *   read from the file FAKE_NOTION_SITE_COPY names (playwright.config.ts
 *   writes it from src/lib/copy/site-copy.ts); then a few edits an editor
 *   would make (COPY_EDITS), two share pictures, and a row for a slot the
 *   site doesn't have, which it ignores. FAKE_NOTION_COPY_EDITS=0 leaves the
 *   edits and pictures out, as the database is the day it is seeded, so the
 *   site says and shows exactly what its code does;
 * - a Kind = Page row, which is not a note; and, with the edits, Page rows
 *   whose bodies are the CV's, About's, the Links page's, Privacy's and the
 *   home page's words (PAGE_BODIES): a shorter What I do, a job added to the
 *   code's, a new closing, a new bio, a button's new note, a privacy
 *   section renamed with a bold label of its own, a whole list and a new
 *   footnote, and the home page's subtitle and About's first paragraph and
 *   title (its Site Copy row edited since, so the row's words show); an
 *   unticked CV row and a row for a page the site does not have, which it
 *   must never read;
 * - Work rows whose Order sets the book (WORK_ROWS): REPO THEM moved up, Mobile
 *   Free Mondays left out of it, and numbers the site must not take; and
 *   pictures uploaded to them (WORK_PICTURES), and to a frame's Site Copy row
 *   (SHOT_PICTURES), which take the place of the code's;
 * - Art rows (ART_ROWS): pictures for the Dance chapter, a computer's and a
 *   phone's cut, one more for Image-making, and a hidden row's, never shown;
 *   the YouTube chapter's button and film (ART_PLACE);
 * - the addresses of three tipping pages in their rows' Link (COPY_LINKS):
 *   two real (Ko-fi, GitHub Sponsors), one on the wrong site, which the
 *   support page must ignore;
 * - em dashes, typed as an editor might: in a page title (a Site Copy row,
 *   which the site takes them out of) and in a note's words, a caption and a
 *   code block (writing, which keeps them).
 *
 * Plain Node (type stripping), so only erasable TypeScript here.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

export const FAKE_DATABASE_ID = "5d1f0c0e-6a4b-4c2e-9f3a-1b2c3d4e5f60";
export const FAKE_DATA_SOURCE_ID = "6e2a1d1f-7b5c-4d3f-8a4b-2c3d4e5f6a71";

/** The intro Notion gives Field Notes in this database. */
export const FAKE_INTRO = "Field-tested notes from the Denot workshop, written in Notion.";

/**
 * What an editor changed in the stand-in's Site Copy, to show each rule
 * (src/lib/copy/slots.ts). e2e/site-copy.spec.ts checks each one.
 */
export const COPY_EDITS: Record<string, { text: string; published?: boolean; edited?: string }> = {
  // a ticked row's words replace the code's
  "about.pullquote": { text: "Every word on this page is a row in Notion." },
  // a ticked row left blank hides a list item…
  "privacy.use.4": { text: "" },
  // …but never a heading: it keeps the code's words
  "privacy.use.title": { text: "" },
  // an unticked row is never read: the code's words show…
  "terms.title": { text: "Words nobody published", published: false },
  // …but a line that can go comes off its page: About's fourth paragraph on the home page
  "about.body.4": { text: "Merged into the paragraph before, so unticked", published: false },
  // edited after the home page's body was written: the newest edit wins over the body's line
  "about.title": { text: "A studio of one, by lantern light", edited: "2026-12-05T18:01:00.000Z" },
  // a project's words, and a case study's own, are rows like any other
  "book.project.repothem.next": { text: "A next step written in Notion." },
  "study.next": { text: "Where it goes from here" },
  // an em dash typed into Notion never shows: the site reads it as a comma
  "meta.support.title": { text: "Sponsor \u2014 Megan Aileen Williams" },
  // a frame's words, reworded for the picture uploaded to its Work row
  "portfolio.entry.google-retail-training.shot.phone": { text: "A certification pathway in Google Retail Training on a phone" },
};

/**
 * The Link of a Site Copy row: where a tipping page's button goes
 * (src/lib/site/sponsor.ts), and where her art elsewhere is
 * (src/lib/site/art.ts). e2e/support-page.spec.ts and e2e/site-pages.spec.ts
 * check each.
 */
export const COPY_LINKS: Record<string, string> = {
  "support.way.kofi": "https://ko-fi.com/denot-test",
  "support.way.githubsponsors": "https://github.com/sponsors/denot-test",
  // Buy Me a Coffee is no longer one of the ways: never offered, even with
  // a row in Notion at its real address
  "support.way.buymeacoffee": "https://buymeacoffee.com/denot-test",
  // her YouTube moved, pasted with its share tag; Etsy's on the wrong site,
  // so the code's address stands
  "art.link.youtube": "https://www.youtube.com/@denot-test?si=AbCdEf123456",
  "art.link.etsy": "https://etsy.com.evil.example/shop/denot-test",
};

/** The em dash, written as an escape: no file in the repo holds one
 *  (src/lib/no-em-dash.test.ts). */
const EM = "\u2014";

/** The share pictures the stand-in's Site Copy rows hold, by slot. */
export const SHARE_PICTURES: Record<string, string> = {
  "meta.site.image": "share-site.jpg",
  "meta.terms.image": "share-terms.jpg",
};

/** Pictures uploaded to a frame's Site Copy row, by slot: the way pictures of
 *  the work were first set (src/lib/site/shots.ts). */
export const SHOT_PICTURES: Record<string, string> = {
  "portfolio.entry.oracle-cards.shot.desktop": "oracle-desktop.jpg",
};

/** Pictures uploaded to Work rows, by the work's Slug: a case study in the
 *  book, and work told on the Work page. */
export const WORK_PICTURES: Record<string, { desktop?: string; mobile?: string }> = {
  "sea-buddies": { mobile: "work-phone.jpg" },
  "google-retail-training": { desktop: "work-desktop.jpg", mobile: "work-phone.jpg" },
};

/** Every slot's words, as the real database holds them once seeded. */
function siteCopy(): Record<string, string> {
  const file = process.env.FAKE_NOTION_SITE_COPY;
  if (!file) return {};
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
}

const editsOn = () => process.env.FAKE_NOTION_COPY_EDITS !== "0";

export type FakeBlock = Record<string, unknown> & { id: string; type: string; has_children: boolean };
export type FakePage = { id: string; properties: Record<string, unknown> } & Record<string, unknown>;

/** A stable ID from a name, as Notion's look. */
export function fakeId(name: string): string {
  const h = createHash("sha256").update(name).digest("hex").slice(0, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const EDITED = "2026-11-27T10:00:00.000Z";

// ------------------------------------------------------------ rich text

type Run = Record<string, unknown>;
type Style = { bold?: boolean; italic?: boolean; code?: boolean; strikethrough?: boolean; underline?: boolean; color?: string; link?: string };

function t(content: string, style: Style = {}): Run {
  return {
    type: "text",
    text: { content, link: style.link ? { url: style.link } : null },
    annotations: {
      bold: Boolean(style.bold),
      italic: Boolean(style.italic),
      strikethrough: Boolean(style.strikethrough),
      underline: Boolean(style.underline),
      code: Boolean(style.code),
      color: style.color ?? "default",
    },
    plain_text: content,
    href: style.link ?? null,
  };
}

const mention = (pageId: string, text: string): Run => ({
  type: "mention",
  mention: { type: "page", page: { id: pageId } },
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: "default" },
  plain_text: text,
  href: `https://www.notion.so/${pageId.replace(/-/g, "")}`,
});

const equationRun = (expression: string): Run => ({
  type: "equation",
  equation: { expression },
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: "default" },
  plain_text: expression,
  href: null,
});

// ------------------------------------------------------------ blocks

type Spec = { type: string; payload?: Record<string, unknown>; children?: Spec[] };

const b = (type: string, payload: Record<string, unknown> = {}, children?: Spec[]): Spec => ({ type, payload, children });
const p = (...runs: Run[]) => b("paragraph", { rich_text: runs, color: "default" });
const h = (level: 1 | 2 | 3, text: string) => b(`heading_${level}`, { rich_text: [t(text)], color: "default", is_toggleable: false });
const li = (text: string, children?: Spec[]) => b("bulleted_list_item", { rich_text: [t(text)], color: "default" }, children);
const ni = (text: string) => b("numbered_list_item", { rich_text: [t(text)], color: "default" });

/** The files a note holds, as Notion gives them: an address on its file host
 *  that expires within the hour. */
const hosted = (base: string, name: string) => ({
  type: "file",
  file: { url: `${base}/files/${name}?X-Amz-Signature=fake&X-Amz-Expires=3600`, expiry_time: new Date(Date.now() + 3600_000).toISOString() },
});

// ------------------------------------------------------------ the database

const NOTE_SPELLS = fakeId("note:spells");
const NOTE_GRID = fakeId("note:grid");
const NOTE_MERGE = fakeId("note:merge");

function bodies(base: string, ids: { spells: string }): Record<string, Spec[]> {
  return {
    [NOTE_GRID]: [
      p(
        t("Every site I build starts on paper. "),
        t("This one started", { bold: true }),
        t(" with a grid drawn by moonlight, a "),
        t("pumpkin-orange", { color: "orange" }),
        t(" pencil, and "),
        t("a link home", { link: "https://denot.app/" }),
        t("."),
      ),
      b("table_of_contents", { color: "default" }),
      h(1, "Why a grid at all"),
      p(t("A grid is a promise: things line up, so the strange parts stand out. See "), mention(ids.spells, "Small spells in CSS"), t(" for the code.")),
      b("bulleted_list_item", { rich_text: [t("Columns that breathe")], color: "default" }, [li("Gutters wider than you think")]),
      li("Baselines that keep the rhythm"),
      li("One rule broken on purpose"),
      ni("Sketch it"),
      ni("Build it"),
      ni("Break it, kindly"),
      h(2, "The checklist"),
      b("to_do", { rich_text: [t("Pick the paper colour")], checked: true, color: "default" }),
      b("to_do", { rich_text: [t("Ink the margins")], checked: false, color: "default" }),
      b("quote", { rich_text: [t("Make the mark, then make it mean something.")], color: "default" }),
      b("callout", { rich_text: [t("Tip: the grid is for you, not the reader.")], icon: { type: "emoji", emoji: "🕯️" }, color: "yellow_background" }),
      b("callout", { rich_text: [t("A callout with no icon of its own gets the site's star.")], icon: null, color: "default" }),
      b("toggle", { rich_text: [t("The maths, if you want it")], color: "default" }, [p(t("Each column is "), equationRun("\\frac{w - g(n-1)}{n}"), t(" wide."))]),
      b("equation", { expression: "c = \\frac{w - g(n-1)}{n}" }),
      b("divider"),
      h(3, "In pictures"),
      b("image", { type: "file", file: hosted(base, "grid-sketch.jpg").file, caption: [t("Alt: A pencil grid on parchment under a crescent moon\nThe first sketch, at midnight.")] }),
      b("column_list", {}, [
        b("column", { width_ratio: 0.5 }, [p(t("Left column: the plan."))]),
        b("column", { width_ratio: 0.5 }, [p(t("Right column: what actually happened."))]),
      ]),
      b("table", { table_width: 2, has_column_header: true, has_row_header: false }, [
        b("table_row", { cells: [[t("Part")], [t("Width")]] }),
        b("table_row", { cells: [[t("Column")], [t("72px")]] }),
        b("table_row", { cells: [[t("Gutter")], [t("24px")]] }),
      ]),
      b("code", { rich_text: [t(".grid {\n  display: grid;\n  grid-template-columns: repeat(12, 1fr); /* twelve */\n}")], language: "css", caption: [] }),
      b("bookmark", { url: "https://www.notion.com/", caption: [t("Where these notes are written.")] }),
      b("video", { type: "external", external: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }, caption: [t("A short film about grids")] }),
      // a film uploaded to the note, its captions in two languages straight after it
      b("video", { type: "file", file: hosted(base, "grid-film.webm").file, caption: [t("Drawing the grid, in two seconds")], name: "grid-film.webm" }),
      b("file", { type: "file", file: hosted(base, "grid-film.vtt").file, caption: [], name: "grid-film.vtt" }),
      b("file", { type: "file", file: hosted(base, "grid-film.fr.vtt").file, caption: [t("Fran\u00e7ais, sous-titres")], name: "grid-film.fr.vtt" }),
      b("pdf", { type: "file", file: hosted(base, "grid-template.pdf").file, caption: [], name: "grid-template.pdf" }),
      b("link_to_page", { type: "page_id", page_id: ids.spells }),
      b("synced_block", { synced_from: null }, [p(t("Synced words, kept in step across notes."))]),
      b("child_database", { title: "Not drawn" }),
    ],
    [NOTE_SPELLS]: [
      p(t("Three small spells I reach for on every project.")),
      h(1, "The spell"),
      b("code", {
        rich_text: [t('export function spell(name: string): string {\n  // a comment, quietly\n  return `✦ ${name} ✦`;\n}\n\nconsole.log(spell("moon"), 42);')],
        language: "typescript",
        caption: [t("spell.ts")],
      }),
      p(t("Inline code works too: "), t("clamp(1rem, 2vw, 2rem)", { code: true }), t(".")),
    ],
    [NOTE_MERGE]: [
      p(t("Notes on building a playable CV: what merged, what didn't.")),
      // DASHED: prose and a caption lose their dashes; code keeps its own
      p(t(`Three pieces make a merge ${EM} five make two ${EM} and the map heals.`)),
      b("code", { rich_text: [t(`const join = " ${EM} "; // kept as written`)], language: "javascript", caption: [t(`The joiner ${EM} untouched`)] }),
    ],
  };
}

type Row = {
  id: string;
  kind: string;
  title: string;
  published: boolean;
  slug?: string;
  date?: string;
  description?: string;
  category?: string;
  tags?: [string, string][];
  featured?: boolean;
  author?: string;
  authorBio?: string;
  text?: string;
  link?: string;
  cover?: Record<string, unknown> | null;
  image?: Record<string, unknown>[];
  desktopImage?: Record<string, unknown>[];
  mobileImage?: Record<string, unknown>[];
  icon?: Record<string, unknown> | null;
  order?: number;
  hidden?: boolean;
  workType?: string;
  year?: string;
  role?: string;
  client?: string;
  theme?: string;
  created: string;
  /** when the row was last edited; every other row, and every block, at EDITED */
  edited?: string;
};

function rows(base: string): Row[] {
  return [
    {
      id: NOTE_GRID,
      kind: "Post",
      title: "Haunting the grid",
      published: true,
      slug: "",
      date: "2026-10-31",
      description: "How a moonlit pencil sketch became the layout for a whole site.",
      category: "Guides",
      tags: [["Design", "purple"], ["Process", "orange"]],
      featured: true,
      author: "Megan Williams",
      cover: hosted(base, "grid-cover.jpg"),
      image: [{ name: "grid-sketch.jpg", ...hosted(base, "grid-sketch.jpg") }],
      icon: { type: "emoji", emoji: "🌙" },
      created: "2026-10-01T09:00:00.000Z",
    },
    {
      id: NOTE_SPELLS,
      kind: "Post",
      title: "Small spells in CSS",
      published: true,
      slug: "small-spells",
      date: "2026-11-14T16:00:00.000+00:00",
      description: "Three snippets I reach for on every project.",
      tags: [["Code", "blue"]],
      created: "2026-11-01T09:00:00.000Z",
    },
    {
      id: NOTE_MERGE,
      kind: "Post",
      title: "Notes on the merge game",
      published: true,
      date: "2026-11-20",
      description: "Building a playable CV, one merge at a time.",
      tags: [["Process", "orange"], ["Games", "green"]],
      cover: { type: "external", external: { url: `${base}/files/merge-cover.jpg` } },
      created: "2026-11-02T09:00:00.000Z",
    },
    // Stories of client work told on the Work page: Waymo's is live and
    // Compute with Google's is scheduled. The Work page's plates do not link
    // to them (e2e/site-pages.spec.ts).
    {
      id: fakeId("note:waymo"),
      kind: "Post",
      title: "Making complex training easier to navigate and manage",
      published: true,
      slug: "waymou-connected-learning-journey",
      date: "2026-09-01",
      description: "How research, platform design and lifecycle communications made operational training easier to navigate.",
      created: "2026-09-01T09:00:00.000Z",
    },
    {
      id: fakeId("note:chromebook"),
      kind: "Post",
      title: "Building a Learning Experience From Awareness to Ambassadorship",
      published: true,
      slug: "awareness-to-ambassadorship-connected-learning-journey",
      date: "2099-06-01",
      created: "2026-09-02T09:00:00.000Z",
    },
    { id: fakeId("note:draft"), kind: "Post", title: "Unfinished thoughts", published: false, date: "2026-11-01", created: "2026-11-03T09:00:00.000Z" },
    { id: fakeId("note:future"), kind: "Post", title: "From the future", published: true, date: "2099-01-01", created: "2026-11-04T09:00:00.000Z" },
    { id: fakeId("page:about"), kind: "Page", title: "About", published: true, slug: "about", created: "2026-11-05T09:00:00.000Z" },
    ...(editsOn() ? PAGE_ROWS : []),
    {
      id: fakeId("person:megan"),
      kind: "Person",
      title: "Megan Williams",
      published: true,
      description: "Product Experience & Web Designer",
      authorBio: "Makes strange, careful things for the web at Denot.",
      image: [{ name: "megan.jpg", ...hosted(base, "megan.jpg") }],
      created: "2026-09-01T09:00:00.000Z",
    },
    { id: fakeId("copy:intro"), kind: "Site Copy", title: "field-notes.intro", published: true, text: FAKE_INTRO, created: "2026-09-01T09:00:00.000Z" },
    { id: fakeId("copy:unknown"), kind: "Site Copy", title: "home.hero.title", published: true, text: "Not a slot the site has", created: "2026-09-01T09:00:00.000Z" },
    ...workRows(base),
    ...(editsOn() ? artRows(base) : []),
    ...(editsOn() ? newRows(base) : []),
    ...copyRows(base),
  ];
}

// ------------------------------------------------------------ Page rows

/** Page rows beside the About row: the CV's, the Links page's, Privacy's
 *  and the home page's, whose bodies are those pages' words
 *  (src/lib/pages/page-body.ts); an unticked CV row, never fetched; and a
 *  row for a page the site does not have, never read. */
const PAGE_ROWS: Row[] = [
  { id: fakeId("page:cv"), kind: "Page", title: "CV", published: true, slug: "cv", created: "2026-11-05T09:00:00.000Z" },
  { id: fakeId("page:cv-draft"), kind: "Page", title: "CV (draft)", published: false, slug: "cv", created: "2026-11-04T09:00:00.000Z" },
  { id: fakeId("page:links"), kind: "Page", title: "Links", published: true, slug: "links", created: "2026-11-05T09:00:00.000Z" },
  { id: fakeId("page:privacy"), kind: "Page", title: "Privacy", published: true, slug: "privacy", created: "2026-11-05T09:00:00.000Z" },
  { id: fakeId("page:home"), kind: "Page", title: "Home", published: true, slug: "home", created: "2026-11-05T09:00:00.000Z" },
  { id: fakeId("page:pricing"), kind: "Page", title: "Pricing", published: true, slug: "pricing", created: "2026-11-05T09:00:00.000Z" },
];

/** The code's jobs, written as a Page row's body writes a job: its title, an
 *  Organisation, a Client and a Dates line, then its lines. */
function codeJobs(copy: Record<string, string>): Spec[] {
  const out: Spec[] = [];
  for (let n = 1; copy[`cv.job.${n}.title`]; n++) {
    const of = (field: string) => copy[`cv.job.${n}.${field}`];
    out.push(h(3, of("title")), p(t(`Organisation: ${of("organisation")}`)));
    if (of("client")) out.push(p(t(`Client: ${of("client")}`)));
    out.push(p(t(`Dates: ${of("from")} to ${of("to")}`)));
    for (let i = 1; of(`summary.${i}`); i++) out.push(p(t(of(`summary.${i}`))));
  }
  return out;
}

/** The Page rows' bodies, with the edits (e2e/notion-pages.spec.ts holds
 *  their words too: Playwright can't load this file). */
function pageBodies(): Record<string, Spec[]> {
  if (!editsOn()) return {};
  return {
    [fakeId("page:cv")]: [
      h(2, "What I do"),
      li("Haunted house tours"),
      li("Lantern repair"),
      h(2, "Experience"),
      h(3, "Head of Small Hauntings"),
      p(t("Organisation: The Lantern Works")),
      p(t("Dates: 2026 to present")),
      p(t("Keeps every lantern lit through October.")),
      ...codeJobs(siteCopy()),
      h(2, "Come and find me by lantern light"),
      p(t("The door is always open after dark.")),
    ],
    [fakeId("page:about")]: [h(2, "In short"), p(t("Megan Aileen Williams makes lanterns for haunted houses, in London."))],
    [fakeId("page:links")]: [li("See my work: Every piece, with the story behind it"), p(t("Paragraphs here are notes to myself, never shown."))],
    // a section renamed where it stands, its first label in bold and its
    // own; Your Rights, a list given whole; and a footnote under a divider
    [fakeId("page:privacy")]: [
      h(2, "What We Keep"),
      b("bulleted_list_item", { rich_text: [t("Server logs:", { bold: true }), t(" Our host keeps a short record of each visit, and nothing more.")], color: "default" }),
      h(2, "Your Rights"),
      li("Ask what we hold about you"),
      li("Ask us to delete it"),
      b("divider"),
      p(t("Written by lantern light, and read again each autumn.")),
    ],
    // the hero's subtitle, as a field; About's first paragraph, the rest
    // kept; and About's title, written before its Site Copy row was edited
    [fakeId("page:home")]: [
      h(2, "Hero"),
      p(t("Subtitle: Lanterns for the strange.")),
      h(2, "About"),
      p(t("Title: A title written before her row was edited")),
      p(t("Led by Megan Aileen Williams, who still trims every wick herself.")),
    ],
    [fakeId("page:cv-draft")]: [h(2, "What I do"), li("Never shown")],
    [fakeId("page:pricing")]: [li("See my work: Never read")],
  };
}

/** A file as a Files property holds it, by its name. */
const uploaded = (base: string, name: string | undefined) => (name ? [{ name, ...hosted(base, name) }] : []);

/** The Work rows, with their pictures when the stand-in holds edits. */
function workRows(base: string): Row[] {
  const extra: Row[] = editsOn()
    ? [...new Set([...Object.keys(WORK_PICTURES), ...Object.keys(WORK_WORDS)])]
        .filter((slug) => !WORK_ROWS.some((row) => row.slug === slug))
        .map((slug) => ({ id: fakeId(`work:${slug}`), kind: "Work", title: WORK_NAMES[slug] ?? slug, slug, published: true, created: "2026-09-03T09:00:00.000Z" }))
    : [];
  return [...WORK_ROWS, ...extra].map((row) => {
    const live = editsOn() && !row.hidden && row.published;
    const pictures = live ? WORK_PICTURES[row.slug ?? ""] : undefined;
    const words = live ? WORK_WORDS[row.slug ?? ""] : undefined;
    return { ...row, ...words, ...(pictures ? { desktopImage: uploaded(base, pictures.desktop), mobileImage: uploaded(base, pictures.mobile) } : {}) };
  });
}

/** The words of the Art rows' pictures (e2e/notion-pictures.spec.ts holds a copy). */
export const ART_WORDS = {
  dance: { caption: "Giselle, 2009", alt: "Four dancers mid-leap on a bare stage" },
  drawings: [
    { caption: "The owl", alt: "An owl on a branch, in ink" },
    { caption: "The moth", alt: "A moth with patterned wings, in coloured pencil" },
    { caption: "The beetle", alt: "A beetle with a green shell, in gouache" },
  ],
};

/**
 * The Dance chapter's words, as its Art row holds them: its Description,
 * then its page, which says the Description again, carries on under a
 * heading of her own and stops a paragraph short of the code's three
 * (e2e/notion-pictures.spec.ts holds a copy).
 */
export const ART_CHAPTER = { dance: ["Megan danced before she designed.", "The stage taught her how a room holds people."] };

/**
 * Her YouTube chapter's button and film, as its Art row holds them: its
 * Link, which wins over the Site Copy row's (COPY_LINKS), its Text's
 * `Link:` line, and the code's own film pasted onto its page as a video with
 * a caption of hers (e2e/site-pages.spec.ts holds a copy; e2e/analytics.spec.ts
 * the button's words).
 */
export const ART_PLACE = {
  youtube: {
    link: "https://www.youtube.com/@denot-art-row?si=Zz9Yy8Xx7",
    label: "Watch the films",
    film: "https://www.youtube.com/watch?v=UqOwXgdIz-o",
    caption: "Serendipity Stream, in its row",
  },
};

/**
 * Birdie Jung's chapter, as her Art row holds it: its Description, its Link
 * (a track: the chapter's button goes to that artist's home page) and a page that links to its
 * tracks, in its own order (e2e/site-pages.spec.ts holds a copy). One is
 * pasted as a mention, which Notion titles as Bandcamp does, "<name>, by
 * <artist>", copied with Bandcamp's own tag; one as a link on words of her
 * own; one as a bookmark, captioned, of a track whose page the stand-in
 * Bandcamp cannot give (BANDCAMP, `static`). A paragraph between them is
 * the chapter's second.
 */
export const ART_MUSIC = {
  description: "Sound baths for the stand-in.",
  link: "https://denot-test.bandcamp.com/track/a-drum",
  paragraph: "Recorded at home, at night.",
  tracks: [
    { url: "https://jungrdryas.bandcamp.com/track/tonights-a-drum?from=embed", words: "Tonight’s a drum, by Birdie Jung", caption: "Tonight’s a drum" },
    { url: "https://jungrdryas.bandcamp.com/track/night-bus", words: "Night bus", caption: "Night bus" },
    { url: "https://jungrdryas.bandcamp.com/track/static", words: "Static", caption: "Static" },
  ],
};

const linkMention = (url: string, title: string): Run => ({
  type: "mention",
  mention: { type: "link_mention", link_mention: { href: url, title } },
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: "default" },
  plain_text: url,
  href: url,
});

/**
 * Rows for work and a chapter the code does not have (src/lib/pages/new-rows.ts;
 * e2e/new-rows.spec.ts holds a copy): a Work row with no Slug, so filed by
 * its Title, with its pictures, its link and its story on its page; an Art
 * row with its paragraph and a Link that is on none of her places; and a
 * draft of each, which shows nowhere.
 */
export const NEW_WORK = {
  slug: "tide-tables",
  title: "Tide Tables",
  workType: "A pocket almanac",
  description: "The sea, by the hour.",
  role: "Design + build",
  theme: "Small worlds and play",
  link: "https://tides.denot-test.example/",
  text: "The almanac's first page\nAlt: A tide table drawn as a wave\n\nAlt: The same table, cut for a phone\n\nLink: tides.denot-test.example",
  intro: "A table of tides for one small harbour.",
  did: ["Drew every hour of the tide by hand."],
  outcomes: ["Pinned up in the harbour office."],
};
export const NEW_CHAPTER = {
  slug: "pottery",
  title: "Pots",
  description: "Thrown on a wheel, then fired twice.",
  link: "https://pots.denot-test.example/shop",
  next: "Each one is signed underneath.",
};

function newRows(base: string): Row[] {
  // no Slug: the row is filed by its Title; its story is on its page (newBodies)
  const work = { title: NEW_WORK.title, workType: NEW_WORK.workType, description: NEW_WORK.description, role: NEW_WORK.role, theme: NEW_WORK.theme, link: NEW_WORK.link, text: NEW_WORK.text };
  const created = "2026-09-05T09:00:00.000Z";
  return [
    { id: fakeId("work:new"), kind: "Work", published: true, ...work, desktopImage: uploaded(base, "dance-wide.jpg"), mobileImage: uploaded(base, "dance-tall.jpg"), created },
    { id: fakeId("work:new-draft"), kind: "Work", title: "A Draft Of Work", published: false, created },
    { id: fakeId("art:new"), kind: "Art", title: NEW_CHAPTER.title, slug: NEW_CHAPTER.slug, published: true, description: NEW_CHAPTER.description, link: NEW_CHAPTER.link, order: 9, created },
    { id: fakeId("art:new-draft"), kind: "Art", title: "A Draft Chapter", slug: "a-draft-chapter", published: false, created },
  ];
}

/** The new rows' bodies. */
function newBodies(): Record<string, Spec[]> {
  if (!editsOn()) return {};
  return {
    [fakeId("work:new")]: [p(t(NEW_WORK.intro)), h(2, "What I did"), ...NEW_WORK.did.map((line) => li(line)), h(2, "Outcomes"), ...NEW_WORK.outcomes.map((line) => li(line))],
    [fakeId("art:new")]: [p(t(NEW_CHAPTER.next))],
  };
}

/** The Art rows' bodies. */
function artBodies(): Record<string, Spec[]> {
  const [opening, next] = ART_CHAPTER.dance;
  const [drum, bus, staticTrack] = ART_MUSIC.tracks;
  const { film, caption } = ART_PLACE.youtube;
  return {
    [fakeId("art:dance")]: [p(t(opening)), h(2, "After the stage"), p(t(next))],
    [fakeId("art:music")]: [
      p(linkMention(drum.url, drum.words)),
      p(t(bus.words, { link: bus.url })),
      p(t(ART_MUSIC.paragraph)),
      b("bookmark", { url: staticTrack.url, caption: [t(staticTrack.words)] }),
    ],
    [fakeId("art:youtube")]: [b("video", { type: "external", external: { url: film }, caption: [t(caption)] })],
  };
}

/**
 * A stand-in Bandcamp (BANDCAMP_STAND_IN, playwright.config.ts): each track
 * by its host and name, as its page tells sites that show it: its number,
 * its name and its artist, and its cover among the stand-in's pictures. The
 * code's two tracks (src/lib/site/art.ts) and those of Birdie Jung's row
 * (ART_MUSIC); `static`'s page fails, as a Bandcamp that cannot be reached.
 */
/** The stand-in Bandcamp's tracks. Night bus is a song, with words (its page's structured data gives them); the rest are instrumentals. */
export const BANDCAMP: Record<string, { id: string; title: string; artist: string; cover: string; lyrics?: string } | { status: number }> = {
  "jungrdryas.bandcamp.com/1015-con-science": { id: "1015000001", title: "1015 Con Science", artist: "Birdie Jung", cover: "cover-con-science.jpg" },
  "jungrdryas.bandcamp.com/tonights-a-drum": { id: "2024000002", title: "Tonight's a drum", artist: "Birdie Jung", cover: "cover-drum.jpg" },
  "jungrdryas.bandcamp.com/night-bus": { id: "3036000003", title: "Night bus", artist: "Birdie Jung", cover: "cover-night-bus.jpg", lyrics: "Last bus home,\nthe top deck to myself\n\nThe city hums\nand I hum back" },
  "jungrdryas.bandcamp.com/static": { status: 503 },
};

const attr = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;");

/** A track's page on the stand-in Bandcamp, at `<host>/track/<name>`, as Bandcamp writes one's head. */
export function bandcampPage(path: string, base: string): { status: number; body: string } {
  const [host, kind, name] = path.split("/");
  const track = kind === "track" ? BANDCAMP[`${host}/${name}`] : undefined;
  if (!track) return { status: 404, body: "<!DOCTYPE html><title>Sorry, that something isn't here.</title>" };
  if ("status" in track) return { status: track.status, body: "" };
  const shared = `${track.title}, by ${track.artist}`;
  const properties = JSON.stringify({ item_type: "t", item_id: Number(track.id), tralbum_page_version: 0 });
  return {
    status: 200,
    body: `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${attr(track.title)} | ${attr(track.artist)}</title>
<meta name="title" content="${attr(shared)}">
<meta property="og:title" content="${attr(shared)}">
<meta property="og:type" content="song">
<meta property="og:site_name" content="${attr(track.artist)}">
<meta property="og:url" content="https://${host}/track/${name}">
<meta property="og:image" content="${base}/files/${track.cover}">
<meta property="og:video" content="https://bandcamp.com/EmbeddedPlayer/v=2/track=${track.id}/size=large/tracklist=false/artwork=small/">
<meta property="og:video:secure_url" content="https://bandcamp.com/EmbeddedPlayer/v=2/track=${track.id}/size=large/tracklist=false/artwork=small/">
<meta property="twitter:player" content="https://bandcamp.com/EmbeddedPlayer/v=2/track=${track.id}/size=large/linkcol=0084B4/notracklist=true/twitter=true/">
<meta name="bc-page-properties" content="${attr(properties)}">
<script type="application/ld+json">${JSON.stringify({ "@type": "MusicRecording", name: track.title, ...(track.lyrics ? { recordingOf: { "@type": "MusicComposition", lyrics: { "@type": "CreativeWork", text: track.lyrics } } } : {}) })}</script>
</head><body><h2 class="trackTitle">${attr(track.title)}</h2></body></html>`,
  };
}

/**
 * The Art rows: the Dance chapter's picture, cut once for a computer and once
 * for a phone, with its words, and the chapter's own words (ART_CHAPTER); three pictures for Image-making, which take
 * the drawings' place (two portraits around a landscape); a hidden row's
 * picture, which no page shows; World Zombie Day: London's row,
 * unticked, which takes that chapter off the Art page, picture and all;
 * Birdie Jung's, with its Link and a page that hangs its tracks (ART_MUSIC);
 * and her YouTube chapter's row, with its button and its film (ART_PLACE).
 */
function artRows(base: string): Row[] {
  const words = ({ caption, alt }: { caption: string; alt: string }) => `${caption}\nAlt: ${alt}`;
  return [
    {
      id: fakeId("art:dance"),
      kind: "Art",
      title: "Dance",
      slug: "dance",
      published: true,
      desktopImage: uploaded(base, "dance-wide.jpg"),
      mobileImage: uploaded(base, "dance-tall.jpg"),
      text: words(ART_WORDS.dance),
      description: ART_CHAPTER.dance[0],
      created: "2026-09-04T09:00:00.000Z",
    },
    {
      id: fakeId("art:drawings"),
      kind: "Art",
      title: "Image-making",
      slug: "drawings",
      published: true,
      desktopImage: ["owl.jpg", "moth.jpg", "beetle.jpg"].flatMap((name) => uploaded(base, name)),
      // a paragraph a picture, its caption then its Alt: line
      text: ART_WORDS.drawings.map(words).join("\n\n"),
      created: "2026-09-04T09:00:00.000Z",
    },
    { id: fakeId("art:fiction"), kind: "Art", title: "Fiction", slug: "fiction", published: true, hidden: true, desktopImage: uploaded(base, "dance-wide.jpg"), created: "2026-09-04T09:00:00.000Z" },
    {
      id: fakeId("art:music"),
      kind: "Art",
      title: "Birdie Jung",
      slug: "music",
      published: true,
      description: ART_MUSIC.description,
      link: ART_MUSIC.link,
      created: "2026-09-04T09:00:00.000Z",
    },
    {
      id: fakeId("art:world-zombie-day"),
      kind: "Art",
      title: "World Zombie Day: London",
      slug: "world-zombie-day",
      published: false,
      description: "A draft, kept in its row until the chapter is back.",
      desktopImage: uploaded(base, "dance-wide.jpg"),
      created: "2026-09-04T09:00:00.000Z",
    },
    {
      id: fakeId("art:youtube"),
      kind: "Art",
      title: "Midori Note",
      slug: "youtube",
      published: true,
      link: ART_PLACE.youtube.link,
      text: `Link: ${ART_PLACE.youtube.label}`,
      created: "2026-09-04T09:00:00.000Z",
    },
  ];
}

/**
 * The Work rows, whose Order sets the book (src/lib/site/book.ts): REPO THEM
 * moved up to second, Mobile Free Mondays left out (no number), and three
 * numbers the site must not take: a hidden row, an unticked one, and one on
 * work outside the Selected Work studies.
 */
export const BOOK_ORDER = ["starboard", "repothem", "sea-buddies", "how-to-puzzle-out-ai-writing", "deadgoodclub"] as const;

/** Each Work row's Title: the work's name, as the site already has it, so a
 *  row that changes nothing else changes nothing (src/lib/pages/work-words.ts). */
const WORK_NAMES: Record<string, string> = {
  starboard: "Starboard Manifest",
  repothem: "REPO THEM",
  "sea-buddies": "Sea-Buddies",
  "how-to-puzzle-out-ai-writing": "How to Puzzle Out AI Writing",
  deadgoodclub: "Dead Good Club",
  mobilefreemondays: "Mobile Free Mondays",
  "google-retail-training": "Google Retail Training",
  "oracle-cards": "The Sailor's Oracle",
  "world-zombie-day-london": "World Zombie Day: London",
};

/**
 * The Work rows' words, when the stand-in holds edits: a case study given a
 * new Work Type, Year and Role, the words of its pictures and its link, and filed under another chapter, and an entry
 * renamed, redescribed, relinked and moved (e2e/notion-work.spec.ts holds a
 * copy). Every other row's words are the site's own.
 */
export const WORK_WORDS: Record<string, Partial<Row>> = {
  mobilefreemondays: {
    workType: "A phone-free day, every week",
    year: "2025",
    role: "Campaign design and build",
    theme: "Small worlds and play",
    // its pictures' words and its link's, as a Work row's Text holds them
    text: "the home page by lantern light\nAlt: Mobile Free Mondays, lit by a lantern\n\nAlt: Mobile Free Mondays on a phone, lit by a lantern\n\nLink: the Monday club",
  },
  "world-zombie-day-london": {
    title: "Zombie Day London",
    workType: "Charity walk website",
    description: "A website for London\u2019s charity zombie walk, every October",
    role: "Web design and build",
    theme: "Small worlds and play",
    link: "https://london.zombieday.example/walk",
  },
};
const WORK_ROWS: Row[] = [
  ...BOOK_ORDER.map((slug, i) => ({ id: fakeId(`work:${slug}`), kind: "Work", title: WORK_NAMES[slug], slug, published: true, order: i + 1, created: "2026-09-03T09:00:00.000Z" })),
  { id: fakeId("work:mobilefreemondays"), kind: "Work", title: "Mobile Free Mondays", slug: "mobilefreemondays", published: true, created: "2026-09-03T09:00:00.000Z" },
  { id: fakeId("work:hidden"), kind: "Work", title: "Hidden", slug: "mobilefreemondays", published: true, hidden: true, order: 0, created: "2026-09-03T08:00:00.000Z" },
  { id: fakeId("work:unticked"), kind: "Work", title: "Unticked", slug: "mobilefreemondays", published: false, order: 0, created: "2026-09-03T08:00:00.000Z" },
  { id: fakeId("work:oracle"), kind: "Work", title: "The Sailor's Oracle", slug: "oracle-cards", published: true, order: 0, created: "2026-09-03T09:00:00.000Z" },
];

/** A Site Copy row for every slot, with its words, its edit and its picture. */
function copyRows(base: string): Row[] {
  const out: Row[] = [];
  for (const [key, words] of Object.entries(siteCopy())) {
    if (key === "field-notes.intro") continue;
    const edit = editsOn() ? COPY_EDITS[key] : undefined;
    const picture = editsOn() ? (SHARE_PICTURES[key] ?? SHOT_PICTURES[key]) : undefined;
    out.push({
      id: fakeId(`copy:${key}`),
      kind: "Site Copy",
      title: key,
      published: edit?.published ?? true,
      text: edit ? edit.text : words,
      ...(edit?.edited ? { edited: edit.edited } : {}),
      ...(COPY_LINKS[key] ? { link: COPY_LINKS[key] } : {}),
      ...(picture ? { image: [{ name: picture, ...hosted(base, picture) }] } : {}),
      created: "2026-09-02T09:00:00.000Z",
    });
  }
  return out;
}

/** REPO THEM's schema, as far as Field Notes reads it. */
const SCHEMA: Record<string, string> = {
  Title: "title",
  Kind: "select",
  Slug: "rich_text",
  Published: "checkbox",
  "Published Date": "date",
  Description: "rich_text",
  Category: "select",
  Tags: "multi_select",
  Featured: "checkbox",
  "Feature Block": "number",
  Image: "files",
  "Cover Position": "select",
  Author: "rich_text",
  "Author Bio": "rich_text",
  Text: "rich_text",
  Link: "url",
  Font: "select",
  "Full width": "checkbox",
  Order: "number",
  Hidden: "checkbox",
  "Desktop Image": "files",
  "Mobile Image": "files",
};

function pageOf(row: Row): FakePage {
  const rich = (s: string | undefined) => ({ type: "rich_text", rich_text: s ? [t(s)] : [] });
  return {
    object: "page",
    id: row.id,
    created_time: row.created,
    last_edited_time: row.edited ?? EDITED,
    in_trash: false,
    archived: false,
    icon: row.icon ?? null,
    cover: row.cover ?? null,
    url: `https://www.notion.so/${row.id.replace(/-/g, "")}`,
    properties: {
      Title: { type: "title", title: [t(row.title)] },
      Kind: { type: "select", select: { name: row.kind, color: "green" } },
      Slug: rich(row.slug),
      Published: { type: "checkbox", checkbox: row.published },
      "Published Date": { type: "date", date: row.date ? { start: row.date, end: null, time_zone: null } : null },
      Description: rich(row.description),
      Category: { type: "select", select: row.category ? { name: row.category, color: "blue" } : null },
      Tags: { type: "multi_select", multi_select: (row.tags ?? []).map(([name, color]) => ({ name, color })) },
      Featured: { type: "checkbox", checkbox: Boolean(row.featured) },
      "Feature Block": { type: "number", number: null },
      Image: { type: "files", files: row.image ?? [] },
      "Cover Position": { type: "select", select: null },
      Author: rich(row.author),
      "Author Bio": rich(row.authorBio),
      Text: rich(row.text),
      Link: { type: "url", url: row.link ?? null },
      Font: { type: "select", select: null },
      "Full width": { type: "checkbox", checkbox: false },
      Order: { type: "number", number: row.order ?? null },
      Hidden: { type: "checkbox", checkbox: Boolean(row.hidden) },
      "Desktop Image": { type: "files", files: row.desktopImage ?? [] },
      "Mobile Image": { type: "files", files: row.mobileImage ?? [] },
      "Work Type": rich(row.workType),
      Year: rich(row.year),
      Role: rich(row.role),
      Client: rich(row.client),
      Theme: { type: "select", select: row.theme ? { name: row.theme, color: "orange" } : null },
    },
  };
}

/** Everything the server answers with: the pages, each block by ID, and each
 *  parent's children in order. */
export function fixture(base: string) {
  const pages = rows(base).map(pageOf);
  const blocks: Record<string, FakeBlock> = {};
  const children: Record<string, FakeBlock[]> = {};
  const bare = (id: string) => id.replace(/-/g, "");
  const add = (parent: string, specs: Spec[], path: string) => {
    children[bare(parent)] = specs.map((spec, i) => {
      const id = fakeId(`${path}/${i}`);
      const block: FakeBlock = {
        object: "block",
        id,
        type: spec.type,
        created_time: EDITED,
        last_edited_time: EDITED,
        has_children: Boolean(spec.children?.length),
        in_trash: false,
        archived: false,
        [spec.type]: spec.payload ?? {},
      };
      blocks[bare(id)] = block;
      if (spec.children?.length) add(id, spec.children, `${path}/${i}`);
      return block;
    });
  };
  for (const [id, specs] of Object.entries(bodies(base, { spells: NOTE_SPELLS }))) add(id, specs, id);
  for (const [id, specs] of Object.entries(pageBodies())) add(id, specs, id);
  for (const [id, specs] of Object.entries(artBodies())) add(id, specs, id);
  for (const [id, specs] of Object.entries(newBodies())) add(id, specs, id);
  for (const page of pages) children[bare(page.id)] ??= [];
  const schema = Object.fromEntries(Object.entries(SCHEMA).map(([name, type]) => [name, { id: name, name, type, [type]: {} }]));
  return { pages, blocks, children, schema };
}

// ------------------------------------------------------------ pictures

const require = createRequire(import.meta.url);

const SCENES: Record<string, { w: number; h: number; svg: (w: number, h: number) => string }> = {
  "grid-cover.jpg": {
    w: 1600,
    h: 1000,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150c2a"/><stop offset="1" stop-color="#3d1d5c"/></linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#s)"/>
      <circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.14}" fill="#d4b860"/>
      <circle cx="${w * 0.75}" cy="${h * 0.27}" r="${h * 0.13}" fill="#150c2a" opacity="0.9"/>
      ${Array.from({ length: 13 }, (_, i) => `<line x1="${(w / 12) * i}" y1="${h * 0.55}" x2="${(w / 12) * i}" y2="${h}" stroke="#c8a868" stroke-width="2" opacity="0.5"/>`).join("")}
      <path d="M0 ${h * 0.78} Q ${w * 0.25} ${h * 0.62} ${w * 0.5} ${h * 0.75} T ${w} ${h * 0.7} V ${h} H 0 Z" fill="#c4520a" opacity="0.85"/>
    </svg>`,
  },
  "grid-sketch.jpg": {
    w: 1400,
    h: 900,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect width="100%" height="100%" fill="#f2e4c4"/>
      ${Array.from({ length: 13 }, (_, i) => `<line x1="${100 + ((w - 200) / 12) * i}" y1="80" x2="${100 + ((w - 200) / 12) * i}" y2="${h - 80}" stroke="#7a5c38" stroke-width="2" opacity="0.6"/>`).join("")}
      <circle cx="${w - 180}" cy="160" r="70" fill="none" stroke="#c4520a" stroke-width="6"/>
    </svg>`,
  },
  "merge-cover.jpg": {
    w: 1600,
    h: 1000,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect width="100%" height="100%" fill="#e8d4a0"/>
      ${Array.from({ length: 6 }, (_, i) => `<rect x="${180 + i * 210}" y="${h / 2 - 90 + (i % 2) * 60}" width="160" height="160" rx="20" fill="${["#c4520a", "#3d1d5c", "#4a5420", "#8b1515", "#d4b860", "#7a4aaf"][i]}"/>`).join("")}
    </svg>`,
  },
  "share-site.jpg": {
    w: 1200,
    h: 630,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#150c2a"/><circle cx="${w * 0.7}" cy="${h * 0.42}" r="${h * 0.22}" fill="#d4b860"/><circle cx="${w * 0.74}" cy="${h * 0.38}" r="${h * 0.2}" fill="#150c2a"/></svg>`,
  },
  "share-terms.jpg": {
    w: 1200,
    h: 630,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#e8d4a0"/>${Array.from({ length: 4 }, (_, i) => `<rect x="${150 + i * 240}" y="${h / 2 - 80}" width="160" height="160" rx="24" fill="${["#c4520a", "#3d1d5c", "#4a5420", "#8b1515"][i]}"/>`).join("")}</svg>`,
  },
  // the pictures of the work and the art uploaded to Work and Art rows: each
  // a size no code file has, so a page that shows one shows Notion's
  "work-desktop.jpg": {
    w: 1440,
    h: 900,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f2e4c4"/><rect width="100%" height="${h * 0.12}" fill="#3d1d5c"/><rect x="${w * 0.08}" y="${h * 0.25}" width="${w * 0.5}" height="${h * 0.1}" fill="#8b1515"/><rect x="${w * 0.08}" y="${h * 0.45}" width="${w * 0.84}" height="${h * 0.4}" fill="#c4520a" opacity="0.7"/></svg>`,
  },
  "work-phone.jpg": {
    w: 500,
    h: 1000,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#e8d4a0"/><rect width="100%" height="${h * 0.08}" fill="#3d1d5c"/><circle cx="${w / 2}" cy="${h * 0.4}" r="${w * 0.3}" fill="#4a5420"/></svg>`,
  },
  "oracle-desktop.jpg": {
    w: 1280,
    h: 800,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#150c2a"/>${Array.from({ length: 5 }, (_, i) => `<rect x="${120 + i * 220}" y="${h * 0.3}" width="160" height="240" rx="12" fill="#d4b860"/>`).join("")}</svg>`,
  },
  "dance-wide.jpg": {
    w: 1600,
    h: 1000,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#1a0f02"/><ellipse cx="${w / 2}" cy="${h * 0.85}" rx="${w * 0.45}" ry="${h * 0.1}" fill="#6b5030"/>${Array.from({ length: 4 }, (_, i) => `<circle cx="${w * (0.2 + i * 0.2)}" cy="${h * 0.45}" r="${h * 0.08}" fill="#f2e4c4"/>`).join("")}</svg>`,
  },
  "dance-tall.jpg": {
    w: 800,
    h: 1200,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#1a0f02"/><circle cx="${w / 2}" cy="${h * 0.4}" r="${w * 0.15}" fill="#f2e4c4"/></svg>`,
  },
  "moth.jpg": {
    w: 900,
    h: 600,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fbf3dc"/><ellipse cx="${w * 0.35}" cy="${h / 2}" rx="${w * 0.15}" ry="${h * 0.3}" fill="#7a5c38"/><ellipse cx="${w * 0.65}" cy="${h / 2}" rx="${w * 0.15}" ry="${h * 0.3}" fill="#7a5c38"/></svg>`,
  },
  "owl.jpg": {
    w: 600,
    h: 900,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f4ead2"/><ellipse cx="${w / 2}" cy="${h * 0.5}" rx="${w * 0.25}" ry="${h * 0.28}" fill="#5c4630"/><circle cx="${w * 0.42}" cy="${h * 0.4}" r="${w * 0.06}" fill="#e8c040"/><circle cx="${w * 0.58}" cy="${h * 0.4}" r="${w * 0.06}" fill="#e8c040"/></svg>`,
  },
  "beetle.jpg": {
    w: 700,
    h: 1000,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#efe6cc"/><ellipse cx="${w / 2}" cy="${h * 0.55}" rx="${w * 0.22}" ry="${h * 0.25}" fill="#2f6b3a"/><circle cx="${w / 2}" cy="${h * 0.26}" r="${w * 0.1}" fill="#1c2a1c"/></svg>`,
  },
  // the covers of the stand-in Bandcamp's tracks (BANDCAMP): squares, as Bandcamp's are
  "cover-con-science.jpg": {
    w: 700,
    h: 700,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1050"/><stop offset="1" stop-color="#e0559a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#s)"/><circle cx="${w / 2}" cy="${h * 0.46}" r="${w * 0.2}" fill="#ffcf5a"/>${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${h * (0.6 + i * 0.05)}" x2="${w}" y2="${h * (0.6 + i * 0.05)}" stroke="#40e0d0" stroke-width="3"/>`).join("")}</svg>`,
  },
  "cover-drum.jpg": {
    w: 700,
    h: 700,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#101a2c"/><circle cx="${w * 0.7}" cy="${h * 0.28}" r="${w * 0.1}" fill="#f2e4c4"/><ellipse cx="${w / 2}" cy="${h * 0.7}" rx="${w * 0.3}" ry="${h * 0.08}" fill="#c4520a"/><rect x="${w * 0.2}" y="${h * 0.56}" width="${w * 0.6}" height="${h * 0.14}" fill="#8b1515"/></svg>`,
  },
  "cover-night-bus.jpg": {
    w: 700,
    h: 700,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#0d2420"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${w * 0.12 + i * w * 0.13}" y="${h * 0.45}" width="${w * 0.09}" height="${h * 0.08}" fill="#e8c040"/>`).join("")}<rect x="${w * 0.08}" y="${h * 0.4}" width="${w * 0.84}" height="${h * 0.22}" rx="${w * 0.04}" fill="none" stroke="#f2e4c4" stroke-width="6"/></svg>`,
  },
  "megan.jpg": {
    w: 400,
    h: 400,
    svg: (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#3d1d5c"/><circle cx="${w / 2}" cy="${h * 0.42}" r="${w * 0.18}" fill="#f2e4c4"/><rect x="${w * 0.25}" y="${h * 0.66}" width="${w * 0.5}" height="${h * 0.4}" rx="${w * 0.2}" fill="#f2e4c4"/></svg>`,
  },
};

const made = new Map<string, Promise<{ bytes: Buffer; type: string } | null>>();

/** A file the stand-in hosts, by name: pictures drawn here, and a PDF. */
/** The note's uploaded film (Haunting the grid), as base64. */
const GRID_FILM = "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAPHEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEeTbuMU6uEHFO7a1OsggOx7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAwV0GNTGF2ZjYwLjE2LjEwMESJiECfQAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYhhJwjiOmzqPZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhAX14QDgibCBQLqBJJqBAhJUw2f8c3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2MC4xNi4xMDBzc9ZjwItjxYhhJwjiOmzqPWfIoUWjh0VOQ09ERVJEh5RMYXZjNjAuMzEuMTAyIGxpYnZweGfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDIuMDAwMDAwMDAwAB9DtnVCDOeBAKPBgQAAgJADAJ0BKkAAJAAARwiFhYiFhIgCAgJ1qgP4A/oCBzt54s8zHl4A/vOk//9ViHyMEP+qx//s8mJdEw/7NgCjloEAZADRAQABEBAAGAAYWC/0AAiMAACjloEAyADRAQABEBAAGAAYWC/0AAiMAACjloEBLADRAQABEBAAGAAYWC/0AAiMAACjloEBkADRAQABEBAAGAAYWC/0AAiMAACjloEB9ADRAQABEBAAGAAYWC/0AAiMAACjloECWADRAQABEBAAGAAYWC/0AAiMAACjlYECvACxAQABEBAUYABhYL/QACIwAKOWgQMgANEBAAEQEAAYABhYL/QACIwAAKOWgQOEANEBAAEQEAAYABhYL/QACIwAAKOWgQPoANEBAAEQEAAYABhYL/QACIwAAKOWgQRMANEBAAEQEAAYABhYL/QACIwAAKOWgQSwANEBAAEQEAAYABhYL/QACIwAAKOWgQUUANEBAAEQEAAYABhYL/QACIwAAKOWgQV4ANEBAAEQEAAYABhYL/QACIwAAKOWgQXcANEBAAEQEAAYABhYL/QACIwAAKOWgQZAANEBAAEQEAAYABhYL/QACIwAAKOWgQakANEBAAEQEAAYABhYL/QACIwAAKOVgQcIALEBAAEQEBRgAGFgv9AAIjAAo5aBB2wA0QEAARAQABgAGFgv9AAIjAAAHFO7a5G7j7OBALeK94EB8YIBn/CBAw==";

/** Its captions, as WebVTT files. */
const GRID_CAPTIONS: Record<string, string> = {
  "grid-film.vtt": "WEBVTT\n\n00:00.000 --> 00:01.000\nFirst the margins.\n\n00:01.000 --> 00:02.000\nThen the columns.\n",
  "grid-film.fr.vtt": "WEBVTT\n\n00:00.000 --> 00:01.000\nD'abord les marges.\n\n00:01.000 --> 00:02.000\nPuis les colonnes.\n",
};

export function picture(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  const key = decodeURIComponent(name.split("?")[0]);
  let pending = made.get(key);
  if (!pending) {
    pending = (async () => {
      if (key === "grid-template.pdf") return { bytes: Buffer.from("%PDF-1.4\n% stand-in\n"), type: "application/pdf" };
      // two seconds of pumpkin, a real film a browser plays (VP8, made with ffmpeg)
      if (key === "grid-film.webm") return { bytes: Buffer.from(GRID_FILM, "base64"), type: "video/webm" };
      // captions, which a file store that does not know .vtt calls a download
      if (key in GRID_CAPTIONS) return { bytes: Buffer.from(GRID_CAPTIONS[key]), type: "application/octet-stream" };
      const scene = SCENES[key];
      if (!scene) return null;
      const sharp = require("sharp") as typeof import("sharp").default;
      const bytes = await sharp(Buffer.from(scene.svg(scene.w, scene.h))).jpeg({ quality: 88 }).toBuffer();
      return { bytes, type: "image/jpeg" };
    })();
    made.set(key, pending);
  }
  return pending;
}
