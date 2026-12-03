/**
 * The Notion database's rows as Field Notes' content.
 *
 * The database is REPO THEM's (github.com/maewills/repo-them-cms,
 * docs/notion.md): one table where each row's Kind says what it is. Field
 * Notes reads three kinds:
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
 *   Link property, an address a slot's words point to (`support.way.<id>`).
 * - **Work**: a piece of work, by its Slug. Only its Order is read: the
 *   place of its case study in the Selected Work book (src/lib/site/book.ts).
 *
 * A database with no Kind property holds notes only: every ticked row is one.
 * docs/field-notes.md says what each property does.
 *
 * Nothing here talks to Notion or to Next, so tests load it as it is.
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
  textOf,
  urlOf,
} from "./properties"
import { calmDashes } from "./dashes"
import type { Icon, MediaRef, NotionRow, Tag } from "./types"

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
} as const

/** The Kinds Field Notes reads. */
export const KINDS = { post: "Post", person: "Person", copy: "Site Copy", work: "Work" } as const

/** Where a cover is cut, from the top (0) to the bottom (100), by Cover Position. */
export const COVER_POSITIONS = { Top: 0, Upper: 25, Middle: 50, Lower: 75, Bottom: 100 } as const

export type Font = "default" | "serif" | "mono"

/** One note, as plain data: no Notion address that expires is kept. */
export type FieldNote = {
  /** the Notion page's ID, dashed */
  id: string
  title: string
  /** its address under /field-notes/ */
  slug: string
  /** one or two sentences for the card, search results and share previews */
  description: string
  /** Published Date: a date ("2026-11-28") or a moment with its offset */
  date?: string
  created: string
  lastEdited: string
  category?: Tag
  tags: Tag[]
  featured: boolean
  /** order among the featured, 1 first */
  featureBlock?: number
  /** the page's own Notion cover, else the Image property's first file */
  cover?: MediaRef
  /** where the cover is cut, 0 (top) to 100 (bottom) */
  coverAt?: number
  icon?: Icon
  /** the Author property: a Person row's name */
  author?: string
  /** Notion's page style */
  font: Font
  fullWidth: boolean
}

/** An author, from a Person row. */
export type Person = {
  name: string
  /** their job title: the Description */
  role: string
  /** the line under their notes: Author Bio, else Text */
  bio: string
  /** their portrait: the Image property, else the page's cover */
  image?: MediaRef
  /** where the portrait is cut, 0 (top) to 100 (bottom): Cover Position */
  imageAt?: number
  /** their page, from Link: a path on this site ("/about") or an https address */
  link?: string
}

/** A Link worth printing: a path on this site, or an https address. */
const safeLink = (raw: string): string | undefined => (/^\/(?!\/)/.test(raw) || /^https:\/\/[^\s]+$/i.test(raw) ? raw : undefined)

/** Everything the site reads from the database. */
export type FieldNotesContent = {
  notes: FieldNote[]
  people: Person[]
  /** Site Copy: slot → a ticked row's words ("" when its Text is blank);
   *  an unticked row is left out, so the code's words show */
  copy: Record<string, string>
  /** Site Copy rows' Image: slot → the picture (share pictures) */
  pictures: Record<string, MediaRef>
  /** Site Copy rows' Link: slot → the address its words point to */
  links: Record<string, string>
  /** Work rows' Order: the work's Slug → its place in the book
   *  (src/lib/site/book.ts); a row with no number is left out */
  workOrder: Record<string, number>
}

/** The row's Kind, or undefined in a database without one. */
const kindOf = (row: NotionRow): string | undefined =>
  row.properties?.[PROPS.kind] === undefined ? undefined : (selectOf(row, PROPS.kind)?.name ?? "")

const usable = (row: NotionRow) => Boolean(row.id) && !row.in_trash && !row.archived

const coverAtOf = (row: NotionRow): number | undefined => {
  const name = selectOf(row, PROPS.coverPosition)?.name
  return name !== undefined && Object.hasOwn(COVER_POSITIONS, name) ? COVER_POSITIONS[name as keyof typeof COVER_POSITIONS] : undefined
}

const FONTS: Record<string, Font> = { default: "default", serif: "serif", mono: "mono" }

/**
 * A row as a note, or null when it is not one the site shows: trashed,
 * unticked, of another Kind, or with no title to show or address to give it.
 * A Published Date still to come is kept: whether a note is live is decided
 * at each render (`isLive` in src/lib/field-notes/select.ts), so a scheduled
 * note goes live on its own, with nothing changed in Notion.
 */
export function readPost(row: NotionRow): FieldNote | null {
  if (!usable(row) || !checkboxOf(row, PROPS.published)) return null
  const kind = kindOf(row)
  if (kind !== undefined && kind !== KINDS.post) return null
  const title = rowTitle(row)
  if (!title) return null
  const slug = noteSlug(textOf(row, PROPS.slug), title)
  if (!slug) return null
  const cover = pageCoverOf(row) ?? filesOf(row, PROPS.image)[0]
  const coverAt = coverAtOf(row)
  const icon = pageIconOf(row)
  const date = dateOf(row, PROPS.date)
  const category = selectOf(row, PROPS.category)
  const featureBlock = numberOf(row, PROPS.featureBlock)
  const author = textOf(row, PROPS.author)
  return {
    id: row.id as string,
    title,
    slug,
    description: textOf(row, PROPS.description),
    ...(date ? { date } : {}),
    created: row.created_time ?? "",
    lastEdited: row.last_edited_time ?? row.created_time ?? "",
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
  }
}

/** A Person row as an author, or null. */
export function readPerson(row: NotionRow): Person | null {
  if (!usable(row) || !checkboxOf(row, PROPS.published) || kindOf(row) !== KINDS.person) return null
  const name = rowTitle(row)
  if (!name) return null
  const image = filesOf(row, PROPS.image)[0] ?? pageCoverOf(row)
  const imageAt = coverAtOf(row)
  const link = safeLink(urlOf(row, PROPS.link))
  return {
    name,
    role: textOf(row, PROPS.description),
    bio: textOf(row, PROPS.authorBio) || textOf(row, PROPS.text),
    ...(image ? { image } : {}),
    ...(imageAt !== undefined ? { imageAt } : {}),
    ...(link ? { link } : {}),
  }
}

/** Every row a query returned, as Field Notes' content. */
export function readContent(rows: NotionRow[]): FieldNotesContent {
  const notes: FieldNote[] = []
  const people: Person[] = []
  const copy: Record<string, string> = {}
  const pictures: Record<string, MediaRef> = {}
  const links: Record<string, string> = {}
  const workOrder: Record<string, number> = {}
  for (const row of rows) {
    const note = readPost(row)
    if (note) {
      notes.push(note)
      continue
    }
    const person = readPerson(row)
    if (person) {
      people.push(person)
      continue
    }
    if (usable(row) && checkboxOf(row, PROPS.published) && kindOf(row) === KINDS.copy) {
      const key = rowTitle(row)
      // the first ticked row for a slot wins, as in REPO THEM
      if (!key || key in copy) continue
      // the site's own words: no em dashes (./dashes.ts)
      copy[key] = calmDashes(plainText(rowProperty(row, PROPS.text)?.rich_text).trim())
      const picture = filesOf(row, PROPS.image)[0]
      if (picture) pictures[key] = picture
      const link = urlOf(row, PROPS.link)
      if (link) links[key] = link
      continue
    }
    if (usable(row) && checkboxOf(row, PROPS.published) && !checkboxOf(row, PROPS.hidden) && kindOf(row) === KINDS.work) {
      const slug = textOf(row, PROPS.slug).trim()
      const order = numberOf(row, PROPS.order)
      // the first ticked row for a piece of work wins, as for Site Copy
      if (slug && order !== undefined && Number.isFinite(order) && !(slug in workOrder)) workOrder[slug] = order
    }
  }
  return { notes, people, copy, pictures, links, workOrder }
}

/** A name as it is compared: its case and spacing set aside. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase()

/** The Person row with one of these names, whatever their case and spacing. */
export function personNamed(people: Person[], ...names: string[]): Person | undefined {
  const keys = names.filter(Boolean).map(nameKey)
  return people.find((p) => keys.includes(nameKey(p.name)))
}

/** The author a note names, matched by name whatever its case and spacing. */
export function authorOf(note: Pick<FieldNote, "author">, people: Person[]): Person | undefined {
  return note.author ? personNamed(people, note.author) : undefined
}

/** What the query needs to know about the database: whether it has a Kind,
 *  and what its title property is called. */
export type Schema = { hasKind: boolean; titleProperty: string }

/** The schema from a data source's properties, as Notion returns them. */
export function schemaOf(properties: Record<string, { type?: string } | undefined> | undefined): Schema {
  const entries = Object.entries(properties ?? {})
  const title = entries.find(([, p]) => p?.type === "title")?.[0] ?? "Title"
  return { hasKind: properties?.[PROPS.kind]?.type === "select", titleProperty: title }
}

/**
 * The body of a data-source query for what the site reads, a page at a time.
 * In a REPO THEM database: ticked posts, people, Site Copy and Work rows;
 * anything else in the database (pages, products, plans) is never fetched. An unticked
 * Site Copy row isn't either: its slot shows the code's words. In a
 * notes-only database: every ticked row.
 */
export function contentQuery(schema: Schema) {
  const published = { property: PROPS.published, checkbox: { equals: true } }
  const kind = (name: string) => ({ property: PROPS.kind, select: { equals: name } })
  const filter = schema.hasKind
    ? {
        or: [
          { and: [published, kind(KINDS.post)] },
          { and: [published, kind(KINDS.person)] },
          { and: [published, kind(KINDS.copy)] },
          { and: [published, kind(KINDS.work)] },
        ],
      }
    : published
  return (cursor?: string) => ({
    filter,
    ...(cursor ? { start_cursor: cursor } : {}),
    page_size: 100,
  })
}
