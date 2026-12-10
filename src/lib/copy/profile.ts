/**
 * Her profile: the pages about Megan (About, CV, Work, Art, Links) as Site
 * Copy slots. Their data files (src/lib/site) keep each page's shape,
 * addresses and pictures; every word a reader sees comes from Notion, with
 * the data files' words as the fallback. The same arrangement as the book's
 * projects (./projects.ts). A Page row's body laid over these slots is
 * src/lib/pages.
 *
 *   profile.*    who she is: bio, roles, the four facets, the questions, her profiles
 *   cv.*         the CV
 *   portfolio.*  the Work page: its themes, and the work outside Selected Work
 *   art.*        the Art page
 *   links.*      the link-in-bio page's buttons
 *
 * Lists count from 1. Imports nothing that reaches the server alone.
 */
import { ART_PICTURE_ALT, DRAWINGS, DRAWINGS_CREDIT, SECTIONS, type ArtSection, type Picture } from "@/lib/site/art";
import { CV, type CvWords } from "@/lib/site/cv";
import { BIO_LINKS, type BioLink } from "@/lib/site/links";
import { PERSON, PROFILES, type PersonWords, type Profile } from "@/lib/site/person";
import { CV_WORK, ENTRIES, THEMES, type WorkEntry, type WorkTheme } from "@/lib/site/portfolio";
import { DEVICES, shotAlt, shotsFor, type Device, type WorkShots } from "@/lib/site/shots";
import { siteOf } from "@/lib/site/web-address";
import { given, itemKey, itemsOf, slotPath, type Reader } from "./reader";

export type PageKey = `profile.${string}` | `cv.${string}` | `portfolio.${string}` | `art.${string}` | `links.${string}`;

type Read = Reader<PageKey>;

/**
 * An entry's fields that are words, one slot each, in the order they are
 * written: every field the defaults write and the readers read, listed once.
 * `optional` are the ones only some entries have (a job's client): the
 * defaults write one only where the code's entry has it.
 */
type Fields<W extends string, O extends W = never> = { words: readonly W[]; optional: readonly O[] };
const fields = <W extends string, O extends W = never>(words: readonly W[], optional: readonly O[] = []): Fields<W, O> => ({ words, optional });

/** An entry's words, by field: an optional field only when it has some. */
type WordsOf<W extends string, O extends W> = Record<Exclude<W, O>, string> & Partial<Record<O, string>>;

/** The code's words for an entry's fields, each into its slot. */
function writeWords<W extends string, O extends W>(out: Record<PageKey, string>, spec: Fields<W, O>, key: (field: W) => PageKey, source: WordsOf<W, O>) {
  const optional: readonly W[] = spec.optional;
  for (const field of spec.words) {
    const words = (source as Partial<Record<W, string>>)[field];
    if (words === undefined) continue;
    // an optional field left empty has no slot; a required one keeps even ""
    if (optional.includes(field) && !words) continue;
    out[key(field)] = words;
  }
}

/**
 * An entry's words, each field read with `get`. An optional field is read
 * only where `has` allows (by default every one) and kept only when it has
 * words, unless `has` decided it.
 */
function readWords<W extends string, O extends W>(spec: Fields<W, O>, get: (field: W) => string, has?: (field: O) => boolean): WordsOf<W, O> {
  const optional: readonly W[] = spec.optional;
  const out: Partial<Record<W, string>> = {};
  for (const field of spec.words) {
    if (!optional.includes(field)) out[field] = get(field);
    else if (has ? has(field as O) : true) {
      const words = get(field);
      if (has || words) out[field] = words;
    }
  }
  return out as WordsOf<W, O>;
}

/** Each entry's fields that are words (the lists are written and read beside them). */
const PERSON_FIELDS = fields(["description", "tagline", "jobTitle", "knowsAbout"]);
const FACET_FIELDS = fields(["role", "heading", "more"]);
const QUESTION_FIELDS = fields(["q", "a"]);
const SOCIAL_FIELDS = fields(["label", "handle", "note"]);
const CV_FIELDS = fields(["range", "earlier"]);
const JOB_FIELDS = fields(["title", "organisation", "client", "from", "to"], ["client"]);
const SKILL_FIELDS = fields(["area", "detail"]);
const EDUCATION_FIELDS = fields(["award", "school", "place"], ["place"]);
const CLOSING_FIELDS = fields(["heading", "body"]);
const CV_WORK_FIELDS = fields(["name", "summary"]);
const THEME_FIELDS = fields(["title", "intro"]);
const ENTRY_FIELDS = fields(["name", "tagline", "kind", "role", "client", "summary", "credit"], ["client", "credit"]);
const PICTURE_FIELDS = fields(["alt", "caption"]);
const LINK_FIELDS = fields(["label", "note"]);

type FieldOf<S> = S extends { words: readonly (infer W)[] } ? W : never;

/*
 * Each entry's slot keys, spelled once: the defaults below, the readers after
 * them and a Page row's body (src/lib/pages) all build a key with these, so
 * a field's name cannot drift between writing the code's words and reading
 * Notion's. A list's key (a facet's `body`, a job's `summary`) is its items'
 * key without their number.
 */
const personKey = (field: FieldOf<typeof PERSON_FIELDS>) => slotPath("profile", field);
export const facetKey = (n: number, field: FieldOf<typeof FACET_FIELDS> | "body") => slotPath("profile", "facet", n, field);
export const questionKey = (n: number, field: FieldOf<typeof QUESTION_FIELDS>) => slotPath("profile", "question", n, field);
export const socialKey = (id: string, field: FieldOf<typeof SOCIAL_FIELDS>) => slotPath("profile", "social", id, field);
const cvKey = (field: FieldOf<typeof CV_FIELDS>) => slotPath("cv", field);
export const jobKey = (n: number, field: FieldOf<typeof JOB_FIELDS> | "summary") => slotPath("cv", "job", n, field);
export const skillKey = (n: number, field: FieldOf<typeof SKILL_FIELDS>) => slotPath("cv", "skill", n, field);
export const educationKey = (n: number, field: FieldOf<typeof EDUCATION_FIELDS>) => slotPath("cv", "education", n, field);
const closingKey = (field: FieldOf<typeof CLOSING_FIELDS>) => slotPath("cv", "closing", field);
export const cvWorkKey = (n: number, field: FieldOf<typeof CV_WORK_FIELDS>) => slotPath("cv", "work", n, field);
export const themeKey = (id: string, field: FieldOf<typeof THEME_FIELDS>) => slotPath("portfolio", "theme", id, field);
/** Where a work entry's slots are: `entryPrefix("ledger")` is `portfolio.entry.ledger`. */
export const entryPrefix = (slug: string) => slotPath("portfolio", "entry", slug);
export const entryKey = (slug: string, field: FieldOf<typeof ENTRY_FIELDS> | "url" | "site" | "did" | "outcome" | `shot.${Device}`) =>
  slotPath("portfolio", "entry", slug, field);
export const drawingKey = (n: number, field: FieldOf<typeof PICTURE_FIELDS>) => slotPath("art", "drawing", n, field);
export const artSectionKey = (id: string, field: "title" | "body" | "video") => slotPath("art", "section", id, field);
export const artPictureKey = (id: string, n: number, field: FieldOf<typeof PICTURE_FIELDS>) => slotPath("art", "section", id, "picture", n, field);
export const linkKey = (n: number, field: FieldOf<typeof LINK_FIELDS>) => slotPath("links", "item", n, field);

/** Every slot made from the pages' data files, with their words. */
export function pagesCopyDefaults(): Record<PageKey, string> {
  const out: Record<PageKey, string> = {};
  const list = (prefix: PageKey, items: readonly string[]) => items.forEach((item, i) => (out[itemKey(prefix, i + 1)] = item));

  // Who she is (src/lib/site/person.ts)
  writeWords(out, PERSON_FIELDS, personKey, PERSON);
  list(slotPath("profile", "role"), PERSON.roles);
  PERSON.facets.forEach((facet, i) => {
    writeWords(out, FACET_FIELDS, (field) => facetKey(i + 1, field), facet);
    list(facetKey(i + 1, "body"), facet.body);
  });
  PERSON.questions.forEach((question, i) => writeWords(out, QUESTION_FIELDS, (field) => questionKey(i + 1, field), question));
  for (const profile of PROFILES) writeWords(out, SOCIAL_FIELDS, (field) => socialKey(profile.id, field), profile);

  // The CV (src/lib/site/cv.ts)
  list(slotPath("cv", "intro"), CV.intro);
  list(slotPath("cv", "do"), CV.whatIDo);
  writeWords(out, CV_FIELDS, cvKey, CV);
  CV.experience.forEach((job, i) => {
    writeWords(out, JOB_FIELDS, (field) => jobKey(i + 1, field), job);
    list(jobKey(i + 1, "summary"), job.summary);
  });
  CV.skills.forEach((skill, i) => writeWords(out, SKILL_FIELDS, (field) => skillKey(i + 1, field), skill));
  CV.education.forEach((q, i) => writeWords(out, EDUCATION_FIELDS, (field) => educationKey(i + 1, field), q));
  writeWords(out, CLOSING_FIELDS, closingKey, CV.closing);
  CV_WORK.forEach((work, i) => writeWords(out, CV_WORK_FIELDS, (field) => cvWorkKey(i + 1, field), work));

  // The Work page (src/lib/site/portfolio.ts)
  for (const theme of THEMES) writeWords(out, THEME_FIELDS, (field) => themeKey(theme.id, field), theme);
  for (const entry of ENTRIES) {
    const k = (field: Parameters<typeof entryKey>[1]) => entryKey(entry.slug, field);
    writeWords(out, ENTRY_FIELDS, k, entry);
    // Each screen's picture: its alt text, and a row a picture can be
    // uploaded to (src/lib/site/shots.ts). Work with no file of its own
    // still gets both rows, so a picture added from Notion alone has words.
    for (const device of DEVICES) out[k(`shot.${device}`)] = entry.shots?.[device]?.alt ?? shotAlt(entry.name, device);
    if (entry.site) {
      out[k("url")] = entry.site.url;
      out[k("site")] = entry.site.label;
    }
    list(k("did"), entry.did);
    list(k("outcome"), entry.outcomes);
  }

  // The Art page (src/lib/site/art.ts)
  out["art.credit"] = DRAWINGS_CREDIT;
  out["art.picture.alt"] = ART_PICTURE_ALT;
  DRAWINGS.forEach((drawing, i) => writeWords(out, PICTURE_FIELDS, (field) => drawingKey(i + 1, field), drawing));
  for (const section of SECTIONS) {
    out[artSectionKey(section.id, "title")] = section.title;
    list(artSectionKey(section.id, "body"), section.body);
    section.pictures.forEach((picture, i) => writeWords(out, PICTURE_FIELDS, (field) => artPictureKey(section.id, i + 1, field), picture));
    // a film in the chapter's frame: its caption (the row's Link can change the film)
    if (section.video) out[artSectionKey(section.id, "video")] = section.video.caption;
  }

  // The link-in-bio page (src/lib/site/links.ts)
  BIO_LINKS.forEach((link, i) => writeWords(out, LINK_FIELDS, (field) => linkKey(i + 1, field), link));
  return out;
}

/** A list's words; a line a ticked row leaves blank drops out. */
const each = (t: Read, prefix: PageKey, items: readonly unknown[]) => itemsOf(t, prefix, items.length);

/** A slot's words, or "" when the reader was not given it: a field only some
 *  entries have (a job's client), or one of an entry past the code's last. */
const read = (t: Read, key: PageKey): string => (t.has && !t.has(key) ? "" : (t(key) ?? ""));

/**
 * The numbers of a list of entries (`cv.job.<n>`): the code's, then on as long
 * as the reader was given the next one's `first` field, so a Page row's body
 * can add a job (src/lib/pages/page-words.ts), as `itemsOf` reads a list on
 * (./reader.ts, `given`).
 */
function entries(t: Read, codeCount: number, first: (n: number) => PageKey): number[] {
  let count = codeCount;
  while (given(t, first(count + 1))) count++;
  return Array.from({ length: count }, (_, i) => i + 1);
}

/** Who she is, with her words from `t`. */
export function personWithWords(t: Read): PersonWords {
  return {
    ...readWords(PERSON_FIELDS, (field) => t(personKey(field))),
    roles: each(t, slotPath("profile", "role"), PERSON.roles),
    facets: PERSON.facets.map((facet, i) => ({
      ...facet,
      ...readWords(FACET_FIELDS, (field) => t(facetKey(i + 1, field))),
      body: each(t, facetKey(i + 1, "body"), facet.body),
    })),
    // a question with no words is left out: a Page row's body that has fewer blanks the rest
    questions: entries(t, PERSON.questions.length, (n) => questionKey(n, "q"))
      .map((n) => readWords(QUESTION_FIELDS, (field) => read(t, questionKey(n, field))))
      .filter((question) => question.q),
  };
}

/** Her profiles, with their words from `t`. */
export function profilesWithWords(t: Read): Profile[] {
  return PROFILES.map((profile) => ({ ...profile, ...readWords(SOCIAL_FIELDS, (field) => t(socialKey(profile.id, field))) }));
}

/**
 * The CV, with its words from `t`. Its jobs, skills and qualifications are as
 * many as the reader has (a Page row's body can add or remove them,
 * src/lib/pages/page-words.ts); one whose title, area or award is blank is
 * left out whole, and a job or a qualification shows a client or a place only
 * when it has one.
 */
export function cvWithWords(t: Read): CvWords {
  return {
    intro: each(t, slotPath("cv", "intro"), CV.intro),
    whatIDo: each(t, slotPath("cv", "do"), CV.whatIDo),
    ...readWords(CV_FIELDS, (field) => t(cvKey(field))),
    experience: entries(t, CV.experience.length, (n) => jobKey(n, "title")).flatMap((n) => {
      const job = readWords(JOB_FIELDS, (field) => read(t, jobKey(n, field)));
      if (!job.title) return [];
      return [
        {
          ...job,
          summary: itemsOf(t, jobKey(n, "summary"), CV.experience[n - 1]?.summary.length ?? 0),
          // her own venture, as the code's job at this place in the list is
          ...(CV.experience[n - 1]?.founded ? { founded: true } : {}),
        },
      ];
    }),
    skills: entries(t, CV.skills.length, (n) => skillKey(n, "area"))
      .map((n) => readWords(SKILL_FIELDS, (field) => read(t, skillKey(n, field))))
      .filter((skill) => skill.area),
    education: entries(t, CV.education.length, (n) => educationKey(n, "award"))
      .map((n) => readWords(EDUCATION_FIELDS, (field) => read(t, educationKey(n, field))))
      .filter((q) => q.award),
    closing: readWords(CLOSING_FIELDS, (field) => t(closingKey(field))),
  };
}

/** The CV's opening paragraphs as the CV and About pages show them: from the
 *  second on, as they always have; a single paragraph is shown as it is. */
export const introShown = (intro: readonly string[]): string[] => (intro.length > 1 ? intro.slice(1) : [...intro]);

/** The CV's "Selected work", with its words from `t`. */
export function cvWorkWithWords(t: Read) {
  return CV_WORK.map((work, i) => ({ ...work, ...readWords(CV_WORK_FIELDS, (field) => t(cvWorkKey(i + 1, field))) }));
}

/** Which chapter each piece of work is filed under, by its id, when a Work
 *  row in Notion moves it. src/lib/pages/work-words.ts, `filedUnder`, makes
 *  one from the Work rows; it is declared here, below it, for the readers. */
export type Filing = Record<string, string>;

/** The Work page's themes, with their words from `t`; each case study under
 *  the theme a Work row files it under (`filed`), else the code's. */
export function themesWithWords(t: Read, filed: Filing = {}): WorkTheme[] {
  const ids = THEMES.flatMap((theme) => theme.projects);
  const home = (id: string) => filed[id] ?? THEMES.find((theme) => theme.projects.includes(id))?.id;
  return THEMES.map((theme) => ({
    ...theme,
    ...readWords(THEME_FIELDS, (field) => t(themeKey(theme.id, field))),
    projects: ids.filter((id) => home(id) === theme.id),
  }));
}

/** A piece of work on the Work page with its words from `t`, its pictures
 *  (those set in Notion, `shots`, src/lib/content/work-pictures.ts, before the
 *  code's files) and its theme (a Work row's, `filed`, before the code's). */
export function entryWithWords(t: Read, entry: WorkEntry, { shots = {}, filed = {} }: { shots?: WorkShots; filed?: Filing } = {}): WorkEntry {
  const k = (field: Parameters<typeof entryKey>[1]) => entryKey(entry.slug, field);
  return {
    ...entry,
    theme: filed[entry.slug] ?? entry.theme,
    // a client or a credit only where the code's entry has one
    ...readWords(ENTRY_FIELDS, (field) => t(k(field)), (field) => Boolean(entry[field])),
    shots: shotsFor(entry.shots, shots[entry.slug], (device) => t(k(`shot.${device}`))),
    site: entry.site ? siteOf(t(k("url")), t(k("site"))) : undefined,
    did: each(t, k("did"), entry.did),
    outcomes: each(t, k("outcome"), entry.outcomes),
  };
}

/** The Work page's entries, each with its words (entryWithWords). */
export function entriesWithWords(t: Read, options: { shots?: WorkShots; filed?: Filing } = {}): WorkEntry[] {
  return ENTRIES.map((entry) => entryWithWords(t, entry, options));
}

/** The Art page's drawings and sections, with their words from `t`. */
export function drawingsWithWords(t: Read): Picture[] {
  return DRAWINGS.map((drawing, i) => ({ ...drawing, ...readWords(PICTURE_FIELDS, (field) => t(drawingKey(i + 1, field))) }));
}

export function artSectionsWithWords(t: Read): ArtSection[] {
  return SECTIONS.map((section) => ({
    ...section,
    title: t(artSectionKey(section.id, "title")),
    body: each(t, artSectionKey(section.id, "body"), section.body),
    pictures: section.pictures.map((picture, i) => ({ ...picture, ...readWords(PICTURE_FIELDS, (field) => t(artPictureKey(section.id, i + 1, field))) })),
    ...(section.video ? { video: { ...section.video, caption: t(artSectionKey(section.id, "video")) } } : {}),
  }));
}

/** The link-in-bio page's buttons, with their words from `t`. */
export function bioLinksWithWords(t: Read): BioLink[] {
  return BIO_LINKS.map((link, i) => ({ ...link, ...readWords(LINK_FIELDS, (field) => t(linkKey(i + 1, field))) }));
}
