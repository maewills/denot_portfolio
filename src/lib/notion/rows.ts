/**
 * The Notion database's rows as the site's content: notes, people, every
 * word, work, art and pages.
 *
 * The database is REPO THEM's (github.com/maewills/repo-them-cms,
 * docs/notion.md): one table where each row's Kind says what it is. The site
 * reads six kinds:
 *
 * - **Post**: a note. Ticked Published, it is on the site (from its Published
 *   Date when that is still to come).
 * - **Person**: an author. A note's Author names a Person row; its picture
 *   (Image), Description (job title), Author Bio and Link show under the note.
 *   The site's own author's row (Megan's, src/lib/site/author.ts) also gives
 *   the About page and /links their portrait, and signs notes with no Author.
 * - **Site Copy**: every word on the site, by slot (its Title is the slot's
 *   key, its Text the words, em dashes taken out; src/lib/copy/site-copy.ts
 *   lists them all); in
 *   its Image property, the share pictures (`meta.<page>.image`); in its
 *   Link property, an address a slot's words point to (`support.way.<id>`,
 *   `art.link.<id>`).
 * - **Work**: a piece of work, by its Slug: its Order, the place of its case
 *   study in the Selected Work book (src/lib/site/book.ts), and its Desktop
 *   Image and Mobile Image, the pictures in its computer and phone frames
 *   wherever it is shown (src/lib/content/work-pictures.ts).
 * - **Art**: a chapter of the Art page, by its Slug: its Desktop Image and
 *   Mobile Image are the chapter's pictures, the second the first as a phone
 *   shows it, and its Text their words (src/lib/content/art-pictures.ts);
 *   its Title, Description and page are the chapter's words, its Link where
 *   its button goes and its Text's `Link:` line what the button says
 *   (src/lib/pages/art-words.ts). Unticked (and not Hidden), it takes its
 *   chapter off the Art page.
 * - **Page**: one of the site's pages, by its Slug (`cv`, `about`, `links`,
 *   `sponsor`, `privacy`, `terms`, `art`, `work`, `home`): the row's page
 *   body is that page's words, laid over its Site Copy slots
 *   (src/lib/pages/page-body.ts, src/lib/pages/page-words.ts).
 *
 * A database with no Kind property holds notes only: every ticked row is one.
 * docs/field-notes.md says what each property does.
 *
 * Nothing here talks to Notion or to Next.
 */
import {
  checkboxOf,
  dateOf,
  filesOf,
  multiSelectOf,
  noteSlug,
  numberOf,
  pageCoverOf,
  pageIconOf,
  plainText,
  rowProperty,
  rowTitle,
  selectOf,
  propertyText,
  urlOf,
} from "./properties";
import type { DataSourceProperties } from "./client";
import { calmDashes } from "./dashes";
import type { Icon, MediaRef, NotionRow, Tag } from "./types";
import { nameKey } from "@/lib/text-key";

/** The database's properties by name, as REPO THEM names them. The title
 *  property may be called anything. */
export const PROPS = {
  kind: "Kind",
  slug: "Slug",
  published: "Published",
  date: "Published Date",
  description: "Description",
  category: "Category",
  tags: "Tags",
  featured: "Featured",
  featureBlock: "Feature Block",
  image: "Image",
  coverPosition: "Cover Position",
  author: "Author",
  authorBio: "Author Bio",
  text: "Text",
  link: "Link",
  font: "Font",
  fullWidth: "Full width",
  order: "Order",
  hidden: "Hidden",
  desktopImage: "Desktop Image",
  mobileImage: "Mobile Image",
  workType: "Work Type",
  theme: "Theme",
  year: "Year",
  role: "Role",
  client: "Client",
} as const;

/** The Kinds Field Notes reads. */
export const KINDS = { post: "Post", person: "Person", copy: "Site Copy", work: "Work", art: "Art", page: "Page" } as const;

/** Where a cover is cut, from the top (0) to the bottom (100), by Cover Position. */
export const COVER_POSITIONS = { Top: 0, Upper: 25, Middle: 50, Lower: 75, Bottom: 100 } as const;

export type Font = "default" | "serif" | "mono";

/** One note, as plain data: no Notion address that expires is kept. */
export type FieldNote = {
  /** the Notion page's ID, dashed */
  id: string;
  title: string;
  /** its address under /field-notes/ */
  slug: string;
  /** one or two sentences for the card, search results and share previews */
  description: string;
  /** Published Date: a date ("2026-11-28") or a moment with its offset */
  date?: string;
  created: string;
  lastEdited: string;
  category?: Tag;
  tags: Tag[];
  featured: boolean;
  /** order among the featured, 1 first */
  featureBlock?: number;
  /** the page's own Notion cover, else the Image property's first file */
  cover?: MediaRef;
  /** where the cover is cut, 0 (top) to 100 (bottom) */
  coverAt?: number;
  icon?: Icon;
  /** the Author property: a Person row's name */
  author?: string;
  /** Notion's page style */
  font: Font;
  fullWidth: boolean;
};

/** An author, from a Person row. */
export type Person = {
  name: string;
  /** their job title: the Description */
  role: string;
  /** the line under their notes: Author Bio, else Text */
  bio: string;
  /** their portrait: the Image property, else the page's cover */
  image?: MediaRef;
  /** where the portrait is cut, 0 (top) to 100 (bottom): Cover Position */
  imageAt?: number;
  /** their page, from Link: a path on this site ("/about") or an https address */
  link?: string;
};

/** A Work row's pictures: the first file of its Desktop Image, for the
 *  computer frame, and of its Mobile Image, for the phone's. */
export type WorkPictures = { desktop?: MediaRef; phone?: MediaRef };

/** A Work row's words, each left out when its field is empty
 *  (src/lib/pages/work-words.ts says where each shows). */
export type WorkWords = {
  /** the Title: the work's name */
  name?: string;
  /** Work Type: what kind of thing it is */
  workType?: string;
  /** Description: its line */
  description?: string;
  year?: string;
  role?: string;
  client?: string;
  /** Link: the live work's address, as typed (checked where it is used) */
  link?: string;
  /** Theme: the name of the Work page's chapter it is filed under */
  theme?: string;
  /** from Text (`workText`): the words under the case study's pictures */
  shotCaption?: string;
  /** from Text: what the computer's picture shows */
  desktopAlt?: string;
  /** from Text: what the phone's picture shows */
  phoneAlt?: string;
  /** from Text, its `Credit:` line: whose pictures they are */
  credit?: string;
  /** from Text, its `Link:` line: what the link to the live work says */
  siteLabel?: string;
};

/** What an Art row says about its chapter of the Art page, each field as
 *  Notion has it; an empty one is left out (src/lib/pages/art-words.ts). */
export type ArtWords = {
  /** the Title: the chapter's title */
  title?: string;
  /** Description: the chapter's opening paragraph */
  description?: string;
  /** Link: where the chapter's button goes, as typed (checked where it is
   *  used: src/lib/site/art.ts, placeUrl) */
  link?: string;
  /** from Text, its `Link:` line: the words on the chapter's button */
  linkLabel?: string;
};

/** A row's own page: where its body is, and when it last changed. */
export type RowPage = { id: string; lastEdited: string };

/** One of an Art row's pictures: a Desktop Image, the Mobile Image at the
 *  same place as a phone's version of it, and its words from the row's Text. */
export type ArtPicture = {
  desktop: MediaRef;
  mobile?: MediaRef;
  /** shown under it ("" for none) */
  caption: string;
  /** what it shows, for people who can't see it: "" marks it as decoration,
   *  null is no Alt line (the page then says what it can) */
  alt: string | null;
};

/** A Link worth printing: a path on this site, or an https address. */
const safeLink = (raw: string): string | undefined => (/^\/(?!\/)/.test(raw) || /^https:\/\/[^\s]+$/i.test(raw) ? raw : undefined);

/** Everything the site reads from the database. */
export type DatabaseContent = {
  notes: FieldNote[];
  people: Person[];
  /** Site Copy: slot → a ticked row's words ("" when its Text is blank).
   *  A slot whose only rows are unticked (and not Hidden) is "" when it is a
   *  line that can go (`hideable`, src/lib/copy/site-copy.ts HIDEABLE), so it
   *  is taken off its page; any other unticked row is left out, so the code's words show */
  copy: Record<string, string>;
  /** When each slot in `copy` was last edited in Notion: its ticked row's
   *  last edit, or its unticked row's. A Page row's line edited before that
   *  gives way to the row (src/lib/pages/page-words.ts) */
  copyEdited: Record<string, string>;
  /** Site Copy rows' Image: slot → the picture (share pictures) */
  pictures: Record<string, MediaRef>;
  /** Site Copy rows' Link: slot → the address its words point to */
  links: Record<string, string>;
  /** Work rows' Order: the work's Slug → its place in the book
   *  (src/lib/site/book.ts); a row with no number is left out */
  workOrder: Record<string, number>;
  /** Work rows' Desktop Image and Mobile Image: the work's Slug → its
   *  pictures; a row with neither is left out */
  workPictures: Record<string, WorkPictures>;
  /** Work rows' words (Title, Work Type, Description, Year, Role, Client,
   *  Link, Theme): the work's Slug → them; a row with none is left out */
  workWords: Record<string, WorkWords>;
  /** Work rows themselves: the work's Slug → the row's page and its last
   *  edit, to read its body by (src/lib/pages/work-body.ts) */
  workPages: Record<string, RowPage>;
  /** Page rows themselves: the page's Slug (`cv`) → the row's page and its
   *  last edit, to read its body by (src/lib/pages/page-body.ts) */
  pageRows: Record<string, RowPage>;
  /** Art rows' pictures: the chapter's Slug → its pictures, in order; a row
   *  with none is left out */
  artPictures: Record<string, ArtPicture[]>;
  /** The Art page's chapters taken off it, by Slug: each has an unticked Art
   *  row that is not Hidden, and no ticked one (src/lib/site/art.ts, chaptersOn) */
  artOff: string[];
  /** Art rows' words (Title, Description): the chapter's Slug → them; a row
   *  with neither is left out */
  artWords: Record<string, ArtWords>;
  /** Art rows themselves: the chapter's Slug → the row's page and its last
   *  edit, to read its body by (src/lib/pages/art-body.ts) */
  artPages: Record<string, RowPage>;
  /** Art rows' Order: the chapter's Slug → its number, which places a
   *  chapter the code does not have among the new ones (src/lib/pages/new-rows.ts) */
  artOrder: Record<string, number>;
};

/** The row's Kind, or undefined in a database without one. */
const kindOf = (row: NotionRow): string | undefined =>
  row.properties?.[PROPS.kind] === undefined ? undefined : (selectOf(row, PROPS.kind)?.name ?? "");

/** A row still in the database: not in the bin, not archived. (Every row
 *  has its id: `isPageRow` drops one without where the rows are read.) */
const usable = (row: NotionRow) => !row.in_trash && !row.archived;

/** When a row last changed: its last edit, else when it was made. */
const lastEditedOf = (row: NotionRow): string => row.last_edited_time ?? row.created_time ?? "";

/** Keeps `value` under `key` unless an earlier row's is there already: the
 *  first row for a slot or a Slug wins, as in REPO THEM. Nothing to keep
 *  (undefined) leaves the key free for a later row. */
function firstWins<V>(map: Record<string, V>, key: string, value: V | undefined): void {
  if (value !== undefined && !Object.hasOwn(map, key)) map[key] = value;
}

const coverAtOf = (row: NotionRow): number | undefined => {
  const name = selectOf(row, PROPS.coverPosition)?.name;
  return name !== undefined && Object.hasOwn(COVER_POSITIONS, name) ? COVER_POSITIONS[name as keyof typeof COVER_POSITIONS] : undefined;
};

const FONTS: Partial<Record<string, Font>> = { default: "default", serif: "serif", mono: "mono" };

/**
 * A row as a note, or null when it is not one the site shows: trashed,
 * unticked, of another Kind, or with no title to show or address to give it.
 * A Published Date still to come is kept: whether a note is live is decided
 * at each render (`isLive` in src/lib/field-notes/select.ts), so a scheduled
 * note goes live on its own, with nothing changed in Notion.
 */
export function readNote(row: NotionRow): FieldNote | null {
  if (!usable(row) || !checkboxOf(row, PROPS.published)) return null;
  const kind = kindOf(row);
  if (kind !== undefined && kind !== KINDS.post) return null;
  const title = rowTitle(row);
  if (!title) return null;
  const slug = noteSlug(propertyText(row, PROPS.slug), title);
  if (!slug) return null;
  const cover = pageCoverOf(row) ?? filesOf(row, PROPS.image)[0];
  const coverAt = coverAtOf(row);
  const icon = pageIconOf(row);
  const date = dateOf(row, PROPS.date);
  const category = selectOf(row, PROPS.category);
  const featureBlock = numberOf(row, PROPS.featureBlock);
  const author = propertyText(row, PROPS.author);
  return {
    id: row.id,
    title,
    slug,
    description: propertyText(row, PROPS.description),
    ...(date ? { date } : {}),
    created: row.created_time ?? "",
    lastEdited: lastEditedOf(row),
    ...(category ? { category } : {}),
    tags: multiSelectOf(row, PROPS.tags),
    featured: checkboxOf(row, PROPS.featured),
    ...(featureBlock !== undefined ? { featureBlock } : {}),
    ...(cover ? { cover } : {}),
    ...(coverAt !== undefined ? { coverAt } : {}),
    ...(icon ? { icon } : {}),
    ...(author ? { author } : {}),
    font: FONTS[(selectOf(row, PROPS.font)?.name ?? "").toLowerCase()] ?? "default",
    fullWidth: checkboxOf(row, PROPS.fullWidth),
  };
}

/** A Person row as an author, or null. */
export function readPerson(row: NotionRow): Person | null {
  if (!usable(row) || !checkboxOf(row, PROPS.published) || kindOf(row) !== KINDS.person) return null;
  const name = rowTitle(row);
  if (!name) return null;
  const image = filesOf(row, PROPS.image)[0] ?? pageCoverOf(row);
  const imageAt = coverAtOf(row);
  const link = safeLink(urlOf(row, PROPS.link));
  return {
    name,
    role: propertyText(row, PROPS.description),
    bio: propertyText(row, PROPS.authorBio) || propertyText(row, PROPS.text),
    ...(image ? { image } : {}),
    ...(imageAt !== undefined ? { imageAt } : {}),
    ...(link ? { link } : {}),
  };
}

/** What one Kind's rows come to, gathered a row at a time. */
type Collector<T> = { add: (row: NotionRow, ticked: boolean) => void; result: () => T };

/**
 * Site Copy rows: a ticked row's words, picture and link for its slot (the
 * first such row wins); a line that can go (`hideable`) whose rows are all
 * unticked, and none Hidden, comes off its page as "". The site's own words
 * have no em dashes (./dashes.ts).
 */
function copyCollector(hideable: (key: string) => boolean): Collector<Pick<DatabaseContent, "copy" | "copyEdited" | "pictures" | "links">> {
  const copy: Record<string, string> = {};
  const copyEdited: Record<string, string> = {};
  const pictures: Record<string, MediaRef> = {};
  const links: Record<string, string> = {};
  // lines that can go whose rows are unticked: slot → the latest such row's edit
  const off: Record<string, string> = {};
  return {
    add(row, ticked) {
      const key = rowTitle(row);
      if (!key) return;
      const edited = lastEditedOf(row);
      if (!ticked) {
        // unticked: a line that can go comes off its page, unless a ticked
        // row says otherwise (below); a Hidden row is put away, and says nothing;
        // any other unticked row leaves its slot to the code's words
        if (hideable(key) && !checkboxOf(row, PROPS.hidden) && edited >= (off[key] ?? "")) off[key] = edited;
        return;
      }
      if (Object.hasOwn(copy, key)) return;
      copy[key] = calmDashes(plainText(rowProperty(row, PROPS.text)?.rich_text).trim());
      if (edited) copyEdited[key] = edited;
      firstWins(pictures, key, filesOf(row, PROPS.image)[0]);
      firstWins(links, key, urlOf(row, PROPS.link) || undefined);
    },
    result() {
      for (const [key, edited] of Object.entries(off)) {
        if (Object.hasOwn(copy, key)) continue;
        copy[key] = "";
        if (edited) copyEdited[key] = edited;
      }
      return { copy, copyEdited, pictures, links };
    },
  };
}

/** Work rows, by Slug: each work's place, pictures, words and row (for its story). */
function workCollector(): Collector<Pick<DatabaseContent, "workOrder" | "workPictures" | "workWords" | "workPages">> {
  const workOrder: Record<string, number> = {};
  const workPictures: Record<string, WorkPictures> = {};
  const workWords: Record<string, WorkWords> = {};
  const workPages: Record<string, RowPage> = {};
  return {
    add(row, ticked) {
      const slug = slugOrTitle(row);
      if (!slug || !ticked) return;
      firstWins(workOrder, slug, numberOf(row, PROPS.order));
      const desktop = filesOf(row, PROPS.desktopImage)[0];
      const phone = filesOf(row, PROPS.mobileImage)[0];
      firstWins(workPictures, slug, desktop || phone ? { ...(desktop ? { desktop } : {}), ...(phone ? { phone } : {}) } : undefined);
      const words = readWorkWords(row);
      firstWins(workWords, slug, Object.keys(words).length ? words : undefined);
      firstWins(workPages, slug, { id: row.id, lastEdited: lastEditedOf(row) });
    },
    result: () => ({ workOrder, workPictures, workWords, workPages }),
  };
}

/**
 * Art rows, by chapter (Slug): a ticked row's pictures, words and row (for
 * the rest of its words); a chapter whose rows are all unticked is off the
 * Art page (`artOff`).
 */
function artCollector(): Collector<Pick<DatabaseContent, "artPictures" | "artOff" | "artWords" | "artPages" | "artOrder">> {
  const artPictures: Record<string, ArtPicture[]> = {};
  const artWords: Record<string, ArtWords> = {};
  const artPages: Record<string, RowPage> = {};
  const artOrder: Record<string, number> = {};
  const on = new Set<string>();
  const unticked = new Set<string>();
  return {
    add(row, ticked) {
      const slug = slugOrTitle(row);
      if (!slug) return;
      if (!ticked) {
        unticked.add(slug);
        return;
      }
      // the first ticked row is the chapter's: a later one adds nothing
      if (on.has(slug)) return;
      on.add(slug);
      const art = readArtPictures(row);
      firstWins(artPictures, slug, art.length ? art : undefined);
      const words = readArtWords(row);
      firstWins(artWords, slug, Object.keys(words).length ? words : undefined);
      firstWins(artPages, slug, { id: row.id, lastEdited: lastEditedOf(row) });
      firstWins(artOrder, slug, numberOf(row, PROPS.order));
    },
    result: () => ({ artPictures, artOff: [...unticked].filter((slug) => !on.has(slug)), artWords, artPages, artOrder }),
  };
}

/** Page rows, by Slug: the row whose body is that page's words. */
function pageCollector(): Collector<Pick<DatabaseContent, "pageRows">> {
  const pageRows: Record<string, RowPage> = {};
  return {
    add(row, ticked) {
      const slug = slugOf(row);
      if (slug && ticked) firstWins(pageRows, slug, { id: row.id, lastEdited: lastEditedOf(row) });
    },
    result: () => ({ pageRows }),
  };
}

/** A Work, Art or Page row's Slug, trimmed. */
const slugOf = (row: NotionRow): string => propertyText(row, PROPS.slug).trim();

/** A Title as a Slug: lower case, its accents off, a hyphen between words
 *  ("Hiraesu Caf\u00e9" is `hiraesu-cafe`). */
export const slugFrom = (title: string): string =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A Work or Art row's Slug, or one made from its Title when it has none:
 *  a new row is on the site with a Title alone. */
const slugOrTitle = (row: NotionRow): string => slugOf(row) || slugFrom(rowTitle(row));

/**
 * Every row a query returned, read by its Kind as the database says (see
 * above). `database` is the data source itself: a notes-only database has
 * no Site Copy, so its own description is Field Notes' intro, and site copy,
 * so it loses its em dashes as a Site Copy row's words do. `hideable` says
 * which slots are lines that can go (src/lib/copy/slots.ts isHideable): the
 * copy layer's to say, above this one.
 *
 * Work, Art and Page rows are tied to their work, chapter or page by their
 * Slug, and a Hidden row of theirs, ticked or not, is passed over (so a
 * chapter shows the code's pictures); for each, the first ticked row wins,
 * as for Site Copy.
 */
export function readContent(
  rows: NotionRow[],
  database?: Pick<Schema, "hasKind"> & { description?: string; hideable?: (key: string) => boolean },
): DatabaseContent {
  const notes: FieldNote[] = [];
  const people: Person[] = [];
  const copy = copyCollector(database?.hideable ?? (() => false));
  const work = workCollector();
  const art = artCollector();
  const page = pageCollector();
  const bySlug: Partial<Record<string, Collector<unknown>>> = { [KINDS.work]: work, [KINDS.art]: art, [KINDS.page]: page };
  for (const row of rows) {
    if (!usable(row)) continue;
    // what the row is, and whether it is ticked, asked once
    const kind = kindOf(row);
    const ticked = checkboxOf(row, PROPS.published);
    if (kind === undefined || kind === KINDS.post) {
      const note = readNote(row);
      if (note) notes.push(note);
    } else if (kind === KINDS.person) {
      const person = readPerson(row);
      if (person) people.push(person);
    } else if (kind === KINDS.copy) {
      copy.add(row, ticked);
    } else if (!checkboxOf(row, PROPS.hidden)) {
      bySlug[kind]?.add(row, ticked);
    }
  }
  const words = copy.result();
  const intro = database && !database.hasKind ? calmDashes(database.description ?? "") : "";
  if (intro && words.copy["field-notes.intro"] === undefined) words.copy["field-notes.intro"] = intro;
  return { notes, people, ...words, ...work.result(), ...page.result(), ...art.result() };
}

/** A Work row's words, trimmed and with no em dashes (./dashes.ts), as
 *  Site Copy's are; an empty field is left out, so the site's own shows. */
export function readWorkWords(row: NotionRow): WorkWords {
  const words: WorkWords = {};
  const put = (field: keyof WorkWords, value: string | undefined) => {
    const calm = calmDashes((value ?? "").trim());
    if (calm) words[field] = calm;
  };
  put("name", rowTitle(row));
  put("workType", propertyText(row, PROPS.workType));
  put("description", propertyText(row, PROPS.description));
  put("year", propertyText(row, PROPS.year));
  put("role", propertyText(row, PROPS.role));
  put("client", propertyText(row, PROPS.client));
  const link = urlOf(row, PROPS.link);
  if (link) words.link = link;
  put("theme", selectOf(row, PROPS.theme)?.name);
  for (const [field, value] of Object.entries(workText(propertyText(row, PROPS.text)))) put(field as keyof WorkWords, value);
  return words;
}

/** A line that starts "Credit:", and one that starts "Link:", in any case. */
const CREDIT_LINE = /^credit\s*:/i;
const LINK_LINE = /^link\s*:/i;

/**
 * A Work row's Text: the words of its pictures and its link, written as an
 * Art row's pictures are (`pictureWords`). The first paragraph is the
 * computer's picture and the second the phone's: an "Alt:" line says what
 * the picture shows, and any other line of the first is the caption under
 * a case study's pictures. A line starting "Credit:" says whose pictures
 * they are, and one starting "Link:" what the link to the live work says,
 * wherever they stand:
 *
 *   the home screen on web and phone
 *   Alt: Starboard Manifest: the home page
 *
 *   Alt: Starboard Manifest: the home page on a phone
 *
 *   Credit: Images: Google
 *   Link: starboardmanifest.com
 *
 * To describe the phone's picture alone, open with a bare "Alt:". What is
 * left out, or left empty, is not returned, so the site's own shows.
 */
export function workText(text: string): Pick<WorkWords, "shotCaption" | "desktopAlt" | "phoneAlt" | "credit" | "siteLabel"> {
  const labelled = (line: string, label: RegExp) => (label.test(line.trim()) ? line.trim().replace(label, "").trim() : undefined);
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const rest = lines.filter((line) => labelled(line, CREDIT_LINE) === undefined && labelled(line, LINK_LINE) === undefined);
  const [desktop, phone] = pictureWords(rest.join("\n"));
  const first = (label: RegExp) => lines.map((line) => labelled(line, label)).find((value) => value !== undefined);
  return {
    shotCaption: desktop?.caption,
    desktopAlt: desktop?.alt ?? undefined,
    phoneAlt: phone?.alt ?? undefined,
    credit: first(CREDIT_LINE),
    siteLabel: first(LINK_LINE),
  };
}

/** An Art row's words, trimmed and with no em dashes (./dashes.ts), as a
 *  Work row's are; an empty field is left out, so the site's own shows. Its
 *  Link is kept as typed, and its Text gives the button's words (`artText`). */
export function readArtWords(row: NotionRow): ArtWords {
  const words: ArtWords = {};
  const put = (field: "title" | "description" | "linkLabel", value: string | undefined) => {
    const calm = calmDashes((value ?? "").trim());
    if (calm) words[field] = calm;
  };
  put("title", rowTitle(row));
  put("description", propertyText(row, PROPS.description));
  const link = urlOf(row, PROPS.link).trim();
  if (link) words.link = link;
  put("linkLabel", artText(plainText(rowProperty(row, PROPS.text)?.rich_text)).linkLabel);
  return words;
}

/**
 * An Art row's Text: its pictures' words (`pictureWords`), and, on a line
 * starting "Link:" wherever it stands, the words on its chapter's button,
 * as a Work row's `Link:` line names its link (`workText`):
 *
 *   Serendipity Stream, in the meadow
 *   Alt: A deer under a green moon
 *
 *   Link: Watch the films
 */
export function artText(text: string): { pictures: string; linkLabel?: string } {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const label = lines.find((line) => LINK_LINE.test(line.trim()));
  return {
    pictures: lines.filter((line) => !LINK_LINE.test(line.trim())).join("\n"),
    ...(label === undefined ? {} : { linkLabel: label.trim().replace(LINK_LINE, "").trim() }),
  };
}

/**
 * An Art row's pictures. Each file in Desktop Image is one picture; the file
 * at the same place in Mobile Image is that picture as a phone shows it (a
 * Mobile Image with nothing above it is shown on every screen). The row's
 * Text gives their words, a paragraph each, in the same order: its lines are
 * the caption, but for one starting "Alt:" (or "Alt text:"), which says what
 * the picture shows, as an image's caption in a note does (./alt-text.ts); a
 * bare "Alt:" marks a picture as decoration. A "Link:" line is the button's
 * words, never a picture's (`artText`).
 */
export function readArtPictures(row: NotionRow): ArtPicture[] {
  const desktop = filesOf(row, PROPS.desktopImage);
  const mobile = filesOf(row, PROPS.mobileImage);
  const words = pictureWords(artText(plainText(rowProperty(row, PROPS.text)?.rich_text)).pictures);
  return Array.from({ length: Math.max(desktop.length, mobile.length) }, (_, i) => {
    const wide = desktop[i];
    const narrow = mobile[i];
    return {
      desktop: (wide ?? narrow) as MediaRef,
      ...(wide && narrow ? { mobile: narrow } : {}),
      caption: words[i]?.caption ?? "",
      alt: words[i]?.alt ?? null,
    };
  });
}

/** A line that starts with "Alt:" or "Alt text:", in any case. */
const ALT_LINE = /^alt(?:\s+text)?\s*:/i;

/** A Text's paragraphs (split by a blank line) as pictures' words: each
 *  line its caption, but an "Alt:" line, its alt text. No em dashes: these
 *  are the site's own words (./dashes.ts). */
export function pictureWords(text: string): { caption: string; alt: string | null }[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .map((lines) => {
      const altLine = lines.find((line) => ALT_LINE.test(line));
      return {
        caption: calmDashes(lines.filter((line) => line !== altLine).join(" ")),
        alt: altLine === undefined ? null : calmDashes(altLine.replace(ALT_LINE, "").trim()),
      };
    });
}

/** The Person row with one of these names, whatever their case and spacing. */
export function personNamed(people: Person[], ...names: string[]): Person | undefined {
  const keys = names.filter(Boolean).map(nameKey);
  return people.find((p) => keys.includes(nameKey(p.name)));
}

/** The author a note names, matched by name whatever its case and spacing. */
export function authorOf(note: Pick<FieldNote, "author">, people: Person[]): Person | undefined {
  return note.author ? personNamed(people, note.author) : undefined;
}

/** What the query needs to know about the database: whether it has a Kind,
 *  and what its title property is called. */
export type Schema = { hasKind: boolean; titleProperty: string };

/** The schema from a data source's properties, as Notion returns them. */
export function schemaOf(properties: DataSourceProperties | undefined): Schema {
  const entries = Object.entries(properties ?? {});
  const title = entries.find(([, p]) => p?.type === "title")?.[0] ?? "Title";
  return { hasKind: properties?.[PROPS.kind]?.type === "select", titleProperty: title };
}

/**
 * The body of a data-source query for what the site reads, a page at a time.
 * In a REPO THEM database: ticked posts, people, Site Copy, Work and Page rows, and
 * every Art row and Site Copy row, ticked or not, since an unticked one takes its
 * chapter, or its line, off the page; anything else in the database (pages,
 * products, plans) is never fetched. In a notes-only database: every ticked row.
 */
export function contentQuery(schema: Schema) {
  const published = { property: PROPS.published, checkbox: { equals: true } };
  const kind = (name: string) => ({ property: PROPS.kind, select: { equals: name } });
  const filter = schema.hasKind
    ? {
        or: [
          { and: [published, kind(KINDS.post)] },
          { and: [published, kind(KINDS.person)] },
          // unticked too: an unticked row takes a line that can go off its page
          kind(KINDS.copy),
          { and: [published, kind(KINDS.work)] },
          // unticked too: an unticked Art row takes its chapter off the page
          kind(KINDS.art),
          { and: [published, kind(KINDS.page)] },
        ],
      }
    : published;
  return (cursor?: string) => ({
    filter,
    ...(cursor ? { start_cursor: cursor } : {}),
    page_size: 100,
  });
}
