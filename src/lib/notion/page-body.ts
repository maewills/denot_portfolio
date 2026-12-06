/**
 * A Page row's page body, read as that page's words.
 *
 * Each of the pages with words of their own can have a row of its own in the
 * database: Kind = Page, its Slug the page's (`PAGE_SLUGS`: `cv`, `about`,
 * `links`, `sponsor`, `privacy`, `terms`, `art`, `work`, `home`). The page
 * itself holds the page's words, written as a document that reads as the
 * page does: the words before the first heading, then a heading for each part
 * of the page. The site lays them over the page's Site Copy slots
 * (src/lib/site/page-words.ts), so the body wins over a slot's Site Copy row,
 * which wins over the code, as a Work row's body does for its work
 * (./work-body.ts). docs/site-copy.md, "A page's own row", says what each
 * page's body holds.
 *
 * On every page:
 *
 *  - a Heading 1 or 2 starts a part of the page, known by its name whatever
 *    its case, closing colon or apostrophes (`named`): the name the page gives
 *    that part (its `cv.ui.heading.*` or `profile.ui.*` slot, its title, as
 *    the code words it or as its Site Copy row rewords it), or one of a few
 *    other names for it. On the CV, About and the home page the heading only
 *    names the part; on the others a section's heading is its title;
 *  - a Heading 3 starts an entry in that part: a job, a question, a facet;
 *  - a line `Label: value` gives one of an entry's fields (`Dates: 2021 to 2026`);
 *  - a divider closes the page: the words after it are its closing words;
 *  - every other paragraph, list item or quote is a line.
 *
 * A part or a field the body leaves out leaves its slots as they were, so a
 * body never blanks a page by leaving something out. Words under a heading the
 * page does not know are not shown, but for the CV's closing (`cvWords`).
 * Lines are plain text with no em dashes (./dashes.ts); a line keeps the bold
 * words it opens with (`lead`), a label on the pages read by outline.
 *
 * Entries the site links somewhere (a piece of work's case study, a button's
 * address, a facet's page, a profile) are matched to the site's by name
 * (`matchByName`), so moving or removing one in Notion never sends its words
 * to another's link. Lists of words alone (what she does, a job's lines) are
 * the body's whole: the site blanks the code's items past the body's last.
 *
 * The CV, About and Links have readers of their own, below. The other pages
 * are read by outline: their parts declared as data (./page-outlines.ts),
 * with one reader and one writer for all of them (./page-outline.ts).
 *
 * `readPageBody` keeps what the body says as written, so it can be cached by
 * the row's last edit; `pageWords` reads it as slots against Site Copy as it
 * is now. `pageBodyBlocks` writes a page's words back as such a body, in
 * Notion's blocks, to start a row with.
 */
import { CV_WORK } from "@/lib/site/portfolio"
import { BIO_LINKS } from "@/lib/site/links"
import { PERSON, PROFILES } from "@/lib/site/person"
import { bioLinksWithWords, cvWithWords, cvWorkWithWords, personWithWords, profilesWithWords } from "@/lib/copy/pages"
import type { SiteCopy, SlotKey, T } from "@/lib/copy/slots"
import { calmDashes } from "./dashes"
import {
  foldRules,
  gather,
  h2,
  h3,
  li,
  linesOf,
  matchByName,
  namesOf,
  outlineSlots,
  p,
  paragraphs,
  path,
  readOutline,
  writeOutline,
  type NotionBlock,
  type Said,
} from "./page-outline"
import { OUTLINED_SLUGS, OUTLINES } from "./page-outlines"
import type { RichRun } from "./types"
import { named } from "./work-body"

export { matchByName, type NotionBlock }

/** The pages that have a row of their own, by its Slug: three with readers
 *  of their own, then those read by outline. */
export const PAGE_SLUGS = ["cv", "about", "links", ...OUTLINED_SLUGS] as const
export type PageSlug = (typeof PAGE_SLUGS)[number]
export const isPageSlug = (slug: string): slug is PageSlug => (PAGE_SLUGS as readonly string[]).includes(slug)

/** A line of a body: a paragraph's, a list item's or a quote's words; the
 *  bold words it opens with, if any (`lead`); whether it is a list item or a
 *  quote; and when its block was last edited (`edited`, as Notion gives it),
 *  which decides whether it or a Site Copy row edited since is the newer
 *  word (src/lib/site/page-words.ts). */
export type PageLine = { text: string; item: boolean; lead?: string; quote?: boolean; edited?: string }

/** An entry: a Heading 3's words, and the lines under it; `edited`, its heading's last edit. */
export type PageEntry = { name: string; lines: PageLine[]; edited?: string }

/** A part of the body: a Heading 1 or 2's words, its lines, then its entries.
 *  A divider starts a part with no name (`rule`): the page's closing words.
 *  `edited`: its heading's (or divider's) last edit. */
export type PageSection = { name: string; lines: PageLine[]; entries: PageEntry[]; rule?: boolean; edited?: string }

/** What a Page row's body says, as written: its opening (the words before
 *  the first heading, with no name) and each part after it, in order. */
export type PageBody = { opening: PageSection; sections: PageSection[] }

/** A block as the body reads it: Notion's, as ./blocks.ts fetches them, or
 *  one `pageBodyBlocks` writes. */
export type BodyBlock = { type: string; children?: readonly BodyBlock[]; [payload: string]: unknown }

const LEVELS: Record<string, 1 | 2 | 3> = { heading_1: 1, heading_2: 2, heading_3: 3 }
/** Blocks whose words are a line. */
const LINES = new Set(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout"])
/** Lines that are list items. */
const ITEMS = new Set(["bulleted_list_item", "numbered_list_item", "to_do"])

/** Runs' words: plain, spaces collapsed, no em dashes. Notion gives a
 *  run's `plain_text`; a block written to be sent has only its `text`. */
const plainOf = (runs: readonly RichRun[]) =>
  calmDashes(
    runs
      .map((run) => run.plain_text ?? run.text?.content ?? "")
      .join("")
      .replace(/\s+/g, " ")
      .trim(),
  )

const runsOf = (block: BodyBlock): RichRun[] => (block[block.type] as { rich_text?: RichRun[] } | undefined)?.rich_text ?? []

/** A block's words. */
const wordsOf = (block: BodyBlock) => plainOf(runsOf(block))

/** The bold words a block's text opens with: its leading bold runs. */
function leadOf(block: BodyBlock): string {
  const runs = runsOf(block)
  const bold = runs.findIndex((run) => !run.annotations?.bold)
  return plainOf(bold < 0 ? runs : runs.slice(0, bold))
}

/** A block's last edit, as a line, an entry or a part carries it: Notion's
 *  `last_edited_time`, kept by ./blocks.ts as `edited`. A block written by
 *  `pageBodyBlocks`, or in a test, has none. */
function editedOf(block: BodyBlock): { edited?: string } {
  const edited = block.edited ?? block.last_edited_time
  return typeof edited === "string" && edited ? { edited } : {}
}

/**
 * A Page row's body (its blocks, as ./blocks.ts fetches them) as written:
 * its parts, entries and lines. A toggle heading's own children are what it
 * holds. A divider starts a part with no name, the page's closing words
 * (`rule`), when anything follows it. Other blocks (pictures, code) are not
 * words of the page.
 */
export function readPageBody(blocks: readonly BodyBlock[]): PageBody {
  const opening: PageSection = { name: "", lines: [], entries: [] }
  const body: PageBody = { opening, sections: [] }
  let section = opening
  let entry: PageEntry | undefined
  const walk = (list: readonly BodyBlock[]) => {
    for (const block of list) {
      const level = LEVELS[block.type]
      const edited = editedOf(block)
      if (level) {
        if (level < 3) {
          section = { name: wordsOf(block), lines: [], entries: [], ...edited }
          body.sections.push(section)
          entry = undefined
        } else {
          entry = { name: wordsOf(block), lines: [], ...edited }
          section.entries.push(entry)
        }
        walk(block.children ?? [])
        continue
      }
      if (block.type === "divider") {
        section = { name: "", lines: [], entries: [], rule: true, ...edited }
        body.sections.push(section)
        entry = undefined
        continue
      }
      if (!LINES.has(block.type)) continue
      const text = wordsOf(block)
      if (!text) continue
      const lead = leadOf(block)
      ;(entry ?? section).lines.push({ text, item: ITEMS.has(block.type), ...(lead ? { lead } : {}), ...(block.type === "quote" ? { quote: true } : {}), ...edited })
    }
  }
  walk(blocks)
  // a divider with nothing after it says nothing
  body.sections = body.sections.filter((part) => !part.rule || part.lines.length > 0 || part.entries.length > 0)
  return body
}

/** Whether a body says anything a page could show: a line, an entry, or a
 *  heading with words (a closing's heading may be all there is of it). */
export const saysAnything = (body: PageBody) =>
  [body.opening, ...body.sections].some((section) => section.name !== "" || section.lines.length > 0 || section.entries.length > 0)

// ---------------------------------------------------------------- reading

/** What a body says, by slot: each slot it fills, and each list it gives
 *  whole (`cv.do`, `cv.job`) with how many items it has. The site blanks the
 *  list's items past those (src/lib/site/page-words.ts). `edited` is when
 *  each slot's words (and each list's items) were last edited in the body,
 *  by the latest of the blocks they were read from: a Site Copy row edited
 *  since is the newer word. A slot read from blocks with no time has none. */
export type PageWords = { slots: Record<string, string>; lists: Record<string, number>; edited: Record<string, string> }

/** A part of a page a body can tell: the slot the page names it by, and other names for it. */
type Part<P extends string> = { part: P; slot: SlotKey; also: string[] }

/**
 * The body's parts, sorted into the page's by name: first by the name the
 * page gives a part (as the code or Site Copy words it), then by its other
 * names. A part written twice is read as one. `closing` is the last named
 * part when the page does not know it and it comes after one the page does: a
 * divider's words are never a closing here (`pageWords` folds them into the
 * part they follow, as these pages always read them).
 */
function sortSections<P extends string>(body: PageBody, parts: Part<P>[], copy: SiteCopy) {
  const sections = body.sections.filter((section) => !section.rule)
  const which = (section: PageSection): P | undefined => {
    const name = named(section.name)
    if (!name) return undefined
    const own = parts.find(({ slot }) => namesOf(copy, slot).map(named).includes(name))
    return (own ?? parts.find(({ also }) => also.map(named).includes(name)))?.part
  }
  const at = sections.map(which)
  const known: Partial<Record<P, PageSection>> = {}
  sections.forEach((section, i) => {
    const part = at[i]
    if (!part) return
    const into = (known[part] ??= { name: section.name, lines: [], entries: [], ...(section.edited ? { edited: section.edited } : {}) })
    into.lines.push(...section.lines)
    into.entries.push(...section.entries)
  })
  const last = sections.length - 1
  const closing = last > 0 && at[last] === undefined && at.slice(0, last).some(Boolean) ? sections[last] : undefined
  return { known, closing }
}

/** A line `Label: value` as the field its label names (`labels`, keyed by
 *  `named` words) and its value; undefined for any other line. */
function fieldOf<F extends string>(text: string, labels: Readonly<Record<string, F>>): [F, string] | undefined {
  const at = text.indexOf(":")
  if (at < 1) return undefined
  const field = labels[named(text.slice(0, at))]
  return field ? [field, text.slice(at + 1).trim()] : undefined
}

/** Words before and after the first `: ` ("Area: detail"); all of them before, with no `: `. */
function splitAt(text: string): [string, string] {
  const at = text.indexOf(": ")
  return at < 0 ? [text.trim(), ""] : [text.slice(0, at).trim(), text.slice(at + 2).trim()]
}

/** A label's names, `named` as a line's label is, for `fieldOf`. */
const labels = <F extends string>(pairs: [string, F][]): Readonly<Record<string, F>> => Object.fromEntries(pairs.map(([label, field]) => [named(label), field]))

// ---------------------------------------------------------------- the CV

type CvPart = "profile" | "what" | "work" | "experience" | "skills" | "education"

const CV_PARTS: Part<CvPart>[] = [
  { part: "profile", slot: "cv.ui.heading.profile", also: ["Profile", "Intro", "Introduction", "About me"] },
  { part: "what", slot: "cv.ui.heading.what", also: ["What I do", "What I can do", "Services"] },
  { part: "work", slot: "cv.ui.heading.work", also: ["Selected work", "Work", "Projects"] },
  { part: "experience", slot: "cv.ui.heading.experience", also: ["Experience", "Work experience", "Career", "Employment"] },
  { part: "skills", slot: "cv.ui.heading.skills", also: ["Skills and tools", "Skills", "Tools", "Skills & tools"] },
  { part: "education", slot: "cv.ui.heading.education", also: ["Education", "Qualifications"] },
]

/** A job's fields, by the labels a body may give them. */
const JOB_FIELDS = labels<"organisation" | "client" | "dates">([
  ["Organisation", "organisation"],
  ["Organization", "organisation"],
  ["Company", "organisation"],
  ["Employer", "organisation"],
  ["Client", "client"],
  ["Dates", "dates"],
  ["Years", "dates"],
])

/** A qualification's fields. */
const SCHOOL_FIELDS = labels<"school" | "place">([
  ["School", "school"],
  ["University", "school"],
  ["College", "school"],
  ["Place", "place"],
  ["Where", "place"],
])

/** The names of the Experience entry that holds the line about her earlier career. */
const EARLIER = new Set(["Earlier", "Earlier in my career", "Earlier career", "Before that"].map(named))

/** How a Dates line may join its two years, tried in turn. */
const DATES = [/^(.+?)\s+(?:to|until|till)\s+(.+)$/i, /^(.+?)\s*\u2013\s*(.+)$/, /^(.+?)\s*,\s*(.+)$/, /^(.+?)\s+-\s+(.+)$/, /^(.*\d)-(\S.*)$/]

/** A Dates line's two ends: "2021 to 2026", "2021–2026", "2026 to present".
 *  One alone is when it began. (A spaced en dash or an em dash has already
 *  become a comma, ./dashes.ts.) */
export function datesOf(value: string): { from?: string; to?: string } {
  for (const pattern of DATES) {
    const at = pattern.exec(value)
    if (at) return { from: at[1].trim(), to: at[2].trim() }
  }
  return value.trim() ? { from: value.trim() } : {}
}

/**
 * A CV body's slots. It reads as the CV does:
 *
 *  - the opening words, and the lines under Profile: `cv.intro.*`;
 *  - What I do: its list items are `cv.do.*`, a paragraph is `cv.range`;
 *  - Selected work: each Heading 3 a piece of work's name, its lines its summary;
 *  - Experience: each Heading 3 a job's title, with `Organisation:`, `Client:`
 *    and `Dates:` lines, its other lines the job's; an entry called Earlier
 *    (or Earlier in my career) holds `cv.earlier`. The body's jobs are the CV's
 *    whole list, in order: more or fewer than the code's;
 *  - Skills and tools: each line `Area: detail`, the whole list;
 *  - Education: each Heading 3 an award, with `School:` and `Place:` lines, the whole list;
 *  - and the closing: a last heading the CV does not know, after its own
 *    parts, is the closing's heading (`cv.closing.heading`), its lines the
 *    closing's words.
 */
function cvWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, set, list, count } = gather()
  const { known, closing } = sortSections(body, CV_PARTS, copy)

  list(path("cv", "intro"), [...linesOf(body.opening), ...linesOf(known.profile)])

  const what = linesOf(known.what)
  const range = what.filter((line) => !line.item)
  list(path("cv", "do"), what.filter((line) => line.item))
  put("cv.range", paragraphs(range), range)

  const works = known.work?.entries ?? []
  matchByName(
    works.map((work) => work.name),
    CV_WORK.map((_, i) => namesOf(copy, `cv.work.${i + 1}.name`)),
  ).forEach((at, j) => {
    if (at === undefined) return
    put(`cv.work.${at + 1}.name`, works[j].name, works[j])
    put(`cv.work.${at + 1}.summary`, paragraphs(works[j].lines), works[j].lines)
  })

  const experience = known.experience?.entries ?? []
  const earlier = experience.filter((entry) => EARLIER.has(named(entry.name))).flatMap((entry) => entry.lines)
  put("cv.earlier", paragraphs(earlier), earlier)
  const jobs = experience.filter((entry) => entry.name && !EARLIER.has(named(entry.name)))
  jobs.forEach((job, i) => {
    const k = (field: string) => `cv.job.${i + 1}.${field}`
    put(k("title"), job.name, job)
    let client: PageLine | undefined
    const lines: Said[] = []
    for (const line of job.lines) {
      const field = fieldOf(line.text, JOB_FIELDS)
      if (!field) lines.push(line)
      else if (field[0] === "organisation") put(k("organisation"), field[1], line)
      else if (field[0] === "client") client = { ...line, text: field[1] }
      else {
        const { from, to } = datesOf(field[1])
        put(k("from"), from, line)
        put(k("to"), to, line)
      }
    }
    // a job names a client only when the body says so: the code's client for
    // this place in the list may be another job's
    set(k("client"), client?.text ?? "", client ?? [job, ...job.lines])
    list(path("cv", "job", i + 1, "summary"), lines)
  })
  if (jobs.length) count(path("cv", "job"), jobs.length, jobs.flatMap((job) => [job, ...job.lines]))

  const skills = linesOf(known.skills)
  skills.forEach((line, i) => {
    const [area, detail] = splitAt(line.text)
    put(`cv.skill.${i + 1}.area`, area, line)
    put(`cv.skill.${i + 1}.detail`, detail, line)
  })
  if (skills.length) count(path("cv", "skill"), skills.length, skills)

  const education = (known.education?.entries ?? []).filter((entry) => entry.name)
  education.forEach((entry, i) => {
    const k = (field: string) => `cv.education.${i + 1}.${field}`
    put(k("award"), entry.name, entry)
    let place: PageLine | undefined
    for (const line of entry.lines) {
      const field = fieldOf(line.text, SCHOOL_FIELDS)
      if (field?.[0] === "school") put(k("school"), field[1], line)
      else if (field?.[0] === "place") place = { ...line, text: field[1] }
    }
    // as a client: the place only this qualification names
    set(k("place"), place?.text ?? "", place ?? [entry, ...entry.lines])
  })
  if (education.length) count(path("cv", "education"), education.length, education.flatMap((entry) => [entry, ...entry.lines]))

  if (closing) {
    put("cv.closing.heading", closing.name, closing)
    put("cv.closing.body", paragraphs(closing.lines), closing.lines)
  }
  return words
}

// ---------------------------------------------------------------- About

type AboutPart = "short" | "facets" | "questions" | "elsewhere"

const ABOUT_PARTS: Part<AboutPart>[] = [
  { part: "short", slot: "profile.ui.short", also: ["In short", "Bio", "Short bio"] },
  { part: "facets", slot: "profile.ui.facets", also: ["Facets", "Four roles", "The four roles"] },
  { part: "questions", slot: "profile.ui.questions", also: ["Questions", "Questions and answers", "FAQ"] },
  { part: "elsewhere", slot: "profile.ui.elsewhere", also: ["Elsewhere", "Profiles", "Find me"] },
]

/** The title page's fields, in the opening words. */
const OPENING_FIELDS = labels<"jobTitle" | "roles">([
  ["Job title", "jobTitle"],
  ["Roles", "roles"],
])

/** A facet's fields: its heading, and the words of its link. */
const FACET_FIELDS = labels<"heading" | "more">([
  ["Heading", "heading"],
  ["Link", "more"],
  ["Link text", "more"],
])

/** A profile's line: "GitHub (maewills): Code, experiments and things built in the open". */
function profileLine(text: string) {
  const [head, note] = splitAt(text)
  const handle = /^(.*?)\s*\(([^()]*)\)$/.exec(head)
  return { name: handle ? handle[1].trim() : head, handle: handle?.[2].trim() ?? "", note }
}

/**
 * An About body's slots. It reads as the page does:
 *
 *  - the opening words: a `Job title:` line, a `Roles:` line (the roles
 *    under her name, with commas between: the whole list), and the line under
 *    them (`profile.tagline`);
 *  - In short: her one-sentence bio (`profile.description`);
 *  - the four facets, by the name the page gives them for screen readers
 *    ("Founder, builder, designer, artist"): each Heading 3 a facet's role,
 *    with a `Heading:` line and a `Link:` line (its link's words), its other
 *    lines its paragraphs (the whole list);
 *  - Questions: each Heading 3 a question, its lines the answer; the whole list;
 *  - Elsewhere: each list item a profile, "Label (handle): note".
 */
function aboutWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, list, count } = gather()
  const { known } = sortSections(body, ABOUT_PARTS, copy)

  const tagline: PageLine[] = []
  for (const line of linesOf(body.opening)) {
    const field = fieldOf(line.text, OPENING_FIELDS)
    if (!field) tagline.push(line)
    else if (field[0] === "jobTitle") put("profile.jobTitle", field[1], line)
    else
      list(
        path("profile", "role"),
        field[1].split(/\s*[,\u00b7]\s*/).map((text) => ({ text, edited: line.edited })),
      )
  }
  put("profile.tagline", paragraphs(tagline), tagline)
  const short = linesOf(known.short)
  put("profile.description", paragraphs(short), short)

  const facets = known.facets?.entries ?? []
  matchByName(
    facets.map((facet) => facet.name),
    PERSON.facets.map((_, i) => namesOf(copy, `profile.facet.${i + 1}.role`)),
  ).forEach((at, j) => {
    if (at === undefined) return
    const n = at + 1
    put(`profile.facet.${n}.role`, facets[j].name, facets[j])
    const lines: Said[] = []
    for (const line of facets[j].lines) {
      const field = fieldOf(line.text, FACET_FIELDS)
      if (!field) lines.push(line)
      else put(field[0] === "heading" ? `profile.facet.${n}.heading` : `profile.facet.${n}.more`, field[1], line)
    }
    list(path("profile", "facet", n, "body"), lines)
  })

  const questions = (known.questions?.entries ?? []).filter((entry) => entry.name)
  questions.forEach((question, i) => {
    put(`profile.question.${i + 1}.q`, question.name, question)
    put(`profile.question.${i + 1}.a`, paragraphs(question.lines), question.lines)
  })
  if (questions.length) count(path("profile", "question"), questions.length, questions.flatMap((question) => [question, ...question.lines]))

  // list items only: a paragraph there is a note to herself, never a profile
  const profiles = linesOf(known.elsewhere)
    .filter((line) => line.item)
    .map((line) => ({ ...profileLine(line.text), edited: line.edited }))
  matchByName(
    profiles.map((profile) => profile.name),
    PROFILES.map((profile) => namesOf(copy, `profile.social.${profile.id}.label`)),
  ).forEach((at, j) => {
    if (at === undefined) return
    const { id } = PROFILES[at]
    put(`profile.social.${id}.label`, profiles[j].name, profiles[j])
    put(`profile.social.${id}.handle`, profiles[j].handle, profiles[j])
    put(`profile.social.${id}.note`, profiles[j].note, profiles[j])
  })
  return words
}

// ---------------------------------------------------------------- Links

const LINKS_PARTS: Part<"links">[] = [{ part: "links", slot: "links.ui.nav", also: ["Links", "Buttons"] }]

/**
 * A Links body's slots: each list item a button, "Label: note", in the
 * opening words or under a Links heading. Paragraphs are notes to herself.
 */
function linksWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put } = gather()
  const { known } = sortSections(body, LINKS_PARTS, copy)
  const buttons = [...linesOf(body.opening), ...linesOf(known.links)].filter((line) => line.item)
  const said = buttons.map((line) => splitAt(line.text))
  matchByName(
    said.map(([name]) => name),
    BIO_LINKS.map((_, i) => namesOf(copy, `links.item.${i + 1}.label`)),
  ).forEach((at, j) => {
    if (at === undefined) return
    put(`links.item.${at + 1}.label`, said[j][0], buttons[j])
    put(`links.item.${at + 1}.note`, said[j][1], buttons[j])
  })
  return words
}

/**
 * What a Page row's body says about its page, by slot, read against Site
 * Copy as it is now (`copy`: the slots' rows, by which the body's parts and
 * entries are known as well as by the code's words).
 */
export function pageWords(slug: PageSlug, body: PageBody, copy: SiteCopy = {}): PageWords {
  // the CV, About and Links read a divider as they always have: as nothing
  if (slug === "cv") return cvWords(foldRules(body), copy)
  if (slug === "about") return aboutWords(foldRules(body), copy)
  if (slug === "links") return linksWords(foldRules(body), copy)
  return readOutline(OUTLINES[slug], body, copy)
}

// ---------------------------------------------------------------- writing

const field = (label: string, value: string) => p(`${label}: ${value}`)

function cvBlocks(t: T): NotionBlock[] {
  const cv = cvWithWords(t)
  return [
    h2(t("cv.ui.heading.profile")),
    ...cv.intro.map(p),
    h2(t("cv.ui.heading.what")),
    ...cv.whatIDo.map(li),
    p(cv.range),
    h2(t("cv.ui.heading.work")),
    ...cvWorkWithWords(t).flatMap((work) => [h3(work.name), p(work.summary)]),
    h2(t("cv.ui.heading.experience")),
    ...cv.experience.flatMap((job) => [
      h3(job.title),
      ...(job.organisation ? [field("Organisation", job.organisation)] : []),
      ...(job.client ? [field("Client", job.client)] : []),
      field("Dates", [job.from, job.to].filter(Boolean).join(" to ")),
      ...job.summary.map(p),
    ]),
    h3("Earlier"),
    p(cv.earlier),
    h2(t("cv.ui.heading.skills")),
    ...cv.skills.map((skill) => li(`${skill.area}: ${skill.detail}`)),
    h2(t("cv.ui.heading.education")),
    ...cv.education.flatMap((q) => [h3(q.award), field("School", q.school), ...(q.place ? [field("Place", q.place)] : [])]),
    h2(cv.closing.heading),
    p(cv.closing.body),
  ]
}

function aboutBlocks(t: T): NotionBlock[] {
  const person = personWithWords(t)
  return [
    field("Job title", person.jobTitle),
    field("Roles", person.roles.join(", ")),
    p(person.tagline),
    h2(t("profile.ui.short")),
    p(person.description),
    h2(t("profile.ui.facets")),
    ...person.facets.flatMap((facet) => [h3(facet.role), field("Heading", facet.heading), ...facet.body.map(p), field("Link", facet.more)]),
    h2(t("profile.ui.questions")),
    ...person.questions.flatMap(({ q, a }) => [h3(q), p(a)]),
    h2(t("profile.ui.elsewhere")),
    ...profilesWithWords(t).map((profile) => li(`${profile.label} (${profile.handle}): ${profile.note}`)),
  ]
}

const linksBlocks = (t: T): NotionBlock[] => bioLinksWithWords(t).map((link) => li(`${link.label}: ${link.note}`))

/**
 * A page's words as they are now (`t`, over the resolved slots of
 * `pageSlots(slug)`), written as the body a Page row holds: Notion's blocks,
 * ready to add to the row's page, which `readPageBody` and `pageWords` read
 * back to the same words. For starting a row whose page is empty: a body
 * already written is hers, and never written over.
 */
export function pageBodyBlocks(slug: PageSlug, t: T): NotionBlock[] {
  if (slug === "cv") return cvBlocks(t)
  if (slug === "about") return aboutBlocks(t)
  if (slug === "links") return linksBlocks(t)
  return writeOutline(OUTLINES[slug], t)
}

/** The slots a page's body is written from (a key, or a prefix), to resolve for `pageBodyBlocks`. */
export function pageSlots(slug: PageSlug): string[] {
  if (slug === "links") return ["links."]
  if (slug === "cv" || slug === "about") return ["cv.", "profile."]
  return outlineSlots(OUTLINES[slug])
}
