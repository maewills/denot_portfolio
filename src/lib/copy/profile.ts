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
import { CV_WORK, DEVICES, ENTRIES, THEMES, type Device, type WorkEntry, type WorkTheme } from "@/lib/site/portfolio";
import { shotAlt, shotsFor, type WorkShots } from "@/lib/site/shots";
import { siteOf } from "@/lib/site/web-address";
import { given, itemKey, itemsOf, slotPath, type Reader } from "./reader";

export type PageKey = `profile.${string}` | `cv.${string}` | `portfolio.${string}` | `art.${string}` | `links.${string}`

type Read = Reader<PageKey>

/*
 * Each entry's slot keys, spelled once: the defaults below, the readers after
 * them and a Page row's body (src/lib/pages) all build a key with these, so
 * a field's name cannot drift between writing the code's words and reading
 * Notion's. A list's key (a facet's `body`, a job's `summary`) is its items'
 * key without their number.
 */
export const facetKey = (n: number, field: "role" | "heading" | "more" | "body") => slotPath("profile", "facet", n, field);
export const questionKey = (n: number, field: "q" | "a") => slotPath("profile", "question", n, field);
export const socialKey = (id: string, field: "label" | "handle" | "note") => slotPath("profile", "social", id, field);
export const jobKey = (n: number, field: "title" | "organisation" | "client" | "from" | "to" | "summary") => slotPath("cv", "job", n, field);
export const skillKey = (n: number, field: "area" | "detail") => slotPath("cv", "skill", n, field);
export const educationKey = (n: number, field: "award" | "school" | "place") => slotPath("cv", "education", n, field);
export const cvWorkKey = (n: number, field: "name" | "summary") => slotPath("cv", "work", n, field);
export const themeKey = (id: string, field: "title" | "intro") => slotPath("portfolio", "theme", id, field);
export const entryKey = (slug: string, field: "name" | "tagline" | "kind" | "role" | "client" | "summary" | "credit" | "url" | "site" | "did" | "outcome" | `shot.${Device}`) =>
  slotPath("portfolio", "entry", slug, field);
export const drawingKey = (n: number, field: "alt" | "caption") => slotPath("art", "drawing", n, field);
export const artSectionKey = (id: string, field: "title" | "body" | "video") => slotPath("art", "section", id, field);
export const artPictureKey = (id: string, n: number, field: "alt" | "caption") => slotPath("art", "section", id, "picture", n, field);
export const linkKey = (n: number, field: "label" | "note") => slotPath("links", "item", n, field);

/** Every slot made from the pages' data files, with their words. */
export function pagesCopyDefaults(): Record<PageKey, string> {
  const out: Record<PageKey, string> = {};
  const list = (prefix: PageKey, items: readonly string[]) => items.forEach((item, i) => (out[itemKey(prefix, i + 1)] = item));

  // Who she is (src/lib/site/person.ts)
  out["profile.description"] = PERSON.description;
  out["profile.tagline"] = PERSON.tagline;
  out["profile.jobTitle"] = PERSON.jobTitle;
  out["profile.knowsAbout"] = PERSON.knowsAbout;
  list(slotPath("profile", "role"), PERSON.roles);
  PERSON.facets.forEach((facet, i) => {
    out[facetKey(i + 1, "role")] = facet.role;
    out[facetKey(i + 1, "heading")] = facet.heading;
    out[facetKey(i + 1, "more")] = facet.more;
    list(facetKey(i + 1, "body"), facet.body);
  });
  PERSON.questions.forEach((question, i) => {
    out[questionKey(i + 1, "q")] = question.q;
    out[questionKey(i + 1, "a")] = question.a;
  });
  for (const profile of PROFILES) {
    out[socialKey(profile.id, "label")] = profile.label;
    out[socialKey(profile.id, "handle")] = profile.handle;
    out[socialKey(profile.id, "note")] = profile.note;
  }

  // The CV (src/lib/site/cv.ts)
  list(slotPath("cv", "intro"), CV.intro);
  list(slotPath("cv", "do"), CV.whatIDo);
  out["cv.range"] = CV.range;
  CV.experience.forEach((job, i) => {
    const k = (field: Parameters<typeof jobKey>[1]) => jobKey(i + 1, field);
    out[k("title")] = job.title;
    out[k("organisation")] = job.organisation;
    if (job.client) out[k("client")] = job.client;
    out[k("from")] = job.from;
    out[k("to")] = job.to;
    list(k("summary"), job.summary);
  });
  out["cv.earlier"] = CV.earlier;
  CV.skills.forEach((skill, i) => {
    out[skillKey(i + 1, "area")] = skill.area;
    out[skillKey(i + 1, "detail")] = skill.detail;
  });
  CV.education.forEach((q, i) => {
    out[educationKey(i + 1, "award")] = q.award;
    out[educationKey(i + 1, "school")] = q.school;
    if (q.place) out[educationKey(i + 1, "place")] = q.place;
  });
  out["cv.closing.heading"] = CV.closing.heading;
  out["cv.closing.body"] = CV.closing.body;
  CV_WORK.forEach((work, i) => {
    out[cvWorkKey(i + 1, "name")] = work.name;
    out[cvWorkKey(i + 1, "summary")] = work.summary;
  });

  // The Work page (src/lib/site/portfolio.ts)
  for (const theme of THEMES) {
    out[themeKey(theme.id, "title")] = theme.title;
    out[themeKey(theme.id, "intro")] = theme.intro;
  }
  for (const entry of ENTRIES) {
    const k = (field: Parameters<typeof entryKey>[1]) => entryKey(entry.slug, field);
    out[k("name")] = entry.name;
    out[k("tagline")] = entry.tagline;
    out[k("kind")] = entry.kind;
    out[k("role")] = entry.role;
    if (entry.client) out[k("client")] = entry.client;
    out[k("summary")] = entry.summary;
    // Each screen's picture: its alt text, and a row a picture can be
    // uploaded to (src/lib/site/shots.ts). Work with no file of its own
    // still gets both rows, so a picture added from Notion alone has words.
    for (const device of DEVICES) out[k(`shot.${device}`)] = entry.shots?.[device]?.alt ?? shotAlt(entry.name, device);
    if (entry.credit) out[k("credit")] = entry.credit;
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
  DRAWINGS.forEach((drawing, i) => {
    out[drawingKey(i + 1, "alt")] = drawing.alt;
    out[drawingKey(i + 1, "caption")] = drawing.caption;
  });
  for (const section of SECTIONS) {
    out[artSectionKey(section.id, "title")] = section.title;
    list(artSectionKey(section.id, "body"), section.body);
    section.pictures.forEach((picture, i) => {
      out[artPictureKey(section.id, i + 1, "alt")] = picture.alt;
      out[artPictureKey(section.id, i + 1, "caption")] = picture.caption;
    });
    // a film in the chapter's frame: its caption (the row's Link can change the film)
    if (section.video) out[artSectionKey(section.id, "video")] = section.video.caption;
  }

  // The link-in-bio page (src/lib/site/links.ts)
  BIO_LINKS.forEach((link, i) => {
    out[linkKey(i + 1, "label")] = link.label;
    out[linkKey(i + 1, "note")] = link.note;
  });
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
    description: t("profile.description"),
    tagline: t("profile.tagline"),
    jobTitle: t("profile.jobTitle"),
    knowsAbout: t("profile.knowsAbout"),
    roles: each(t, slotPath("profile", "role"), PERSON.roles),
    facets: PERSON.facets.map((facet, i) => ({
      ...facet,
      role: t(facetKey(i + 1, "role")),
      heading: t(facetKey(i + 1, "heading")),
      more: t(facetKey(i + 1, "more")),
      body: each(t, facetKey(i + 1, "body"), facet.body),
    })),
    // a question with no words is left out: a Page row's body that has fewer blanks the rest
    questions: entries(t, PERSON.questions.length, (n) => questionKey(n, "q"))
      .map((n) => ({ q: read(t, questionKey(n, "q")), a: read(t, questionKey(n, "a")) }))
      .filter((question) => question.q),
  };
}

/** Her profiles, with their words from `t`. */
export function profilesWithWords(t: Read): Profile[] {
  return PROFILES.map((profile) => ({
    ...profile,
    label: t(socialKey(profile.id, "label")),
    handle: t(socialKey(profile.id, "handle")),
    note: t(socialKey(profile.id, "note")),
  }));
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
    range: t("cv.range"),
    experience: entries(t, CV.experience.length, (n) => jobKey(n, "title")).flatMap((n) => {
      const k = (field: Parameters<typeof jobKey>[1]) => jobKey(n, field);
      const title = read(t, k("title"));
      if (!title) return [];
      const client = read(t, k("client"));
      return [
        {
          title,
          organisation: read(t, k("organisation")),
          ...(client ? { client } : {}),
          from: read(t, k("from")),
          to: read(t, k("to")),
          summary: itemsOf(t, k("summary"), CV.experience[n - 1]?.summary.length ?? 0),
          // her own venture, as the code's job at this place in the list is
          ...(CV.experience[n - 1]?.founded ? { founded: true } : {}),
        },
      ];
    }),
    earlier: t("cv.earlier"),
    skills: entries(t, CV.skills.length, (n) => skillKey(n, "area"))
      .map((n) => ({ area: read(t, skillKey(n, "area")), detail: read(t, skillKey(n, "detail")) }))
      .filter((skill) => skill.area),
    education: entries(t, CV.education.length, (n) => educationKey(n, "award")).flatMap((n) => {
      const award = read(t, educationKey(n, "award"));
      const place = read(t, educationKey(n, "place"));
      return award ? [{ award, school: read(t, educationKey(n, "school")), ...(place ? { place } : {}) }] : [];
    }),
    closing: { heading: t("cv.closing.heading"), body: t("cv.closing.body") },
  };
}

/** The CV's opening paragraphs as the CV and About pages show them: from the
 *  second on, as they always have; a single paragraph is shown as it is. */
export const introShown = (intro: readonly string[]): string[] => (intro.length > 1 ? intro.slice(1) : [...intro]);

/** The CV's "Selected work", with its words from `t`. */
export function cvWorkWithWords(t: Read) {
  return CV_WORK.map((work, i) => ({ ...work, name: t(cvWorkKey(i + 1, "name")), summary: t(cvWorkKey(i + 1, "summary")) }));
}

export { shotAlt };

/** Which chapter each piece of work is filed under, by its id, when a Work
 *  row in Notion moves it. src/lib/pages/work-words.ts, `filedUnder`, makes
 *  one from the Work rows; it is declared here, below it, for the readers. */
export type Filing = Record<string, string>

/** The Work page's themes, with their words from `t`; each case study under
 *  the theme a Work row files it under (`filed`), else the code's. */
export function themesWithWords(t: Read, filed: Filing = {}): WorkTheme[] {
  const ids = THEMES.flatMap((theme) => theme.projects);
  const home = (id: string) => filed[id] ?? THEMES.find((theme) => theme.projects.includes(id))?.id;
  return THEMES.map((theme) => ({
    ...theme,
    title: t(themeKey(theme.id, "title")),
    intro: t(themeKey(theme.id, "intro")),
    projects: ids.filter((id) => home(id) === theme.id),
  }));
}

/** A piece of work on the Work page with its words from `t`, its pictures
 *  (those set in Notion, `shots`, src/lib/content/work-pictures.ts, before the
 *  code's files) and its theme (a Work row's, `filed`, before the code's). */
export function entryWithWords(entry: WorkEntry, t: Read, shots: WorkShots = {}, filed: Filing = {}): WorkEntry {
  const k = (field: Parameters<typeof entryKey>[1]) => entryKey(entry.slug, field);
  return {
    ...entry,
    theme: filed[entry.slug] ?? entry.theme,
    name: t(k("name")),
    tagline: t(k("tagline")),
    kind: t(k("kind")),
    role: t(k("role")),
    ...(entry.client ? { client: t(k("client")) } : {}),
    summary: t(k("summary")),
    shots: shotsFor(entry.shots, shots[entry.slug], (device) => t(k(`shot.${device}`))),
    ...(entry.credit ? { credit: t(k("credit")) } : {}),
    site: entry.site ? siteOf(t(k("url")), t(k("site"))) : undefined,
    did: each(t, k("did"), entry.did),
    outcomes: each(t, k("outcome"), entry.outcomes),
  };
}

/** The Work page's entries, each with its words (entryWithWords). */
export function entriesWithWords(t: Read, shots: WorkShots = {}, filed: Filing = {}): WorkEntry[] {
  return ENTRIES.map((entry) => entryWithWords(entry, t, shots, filed));
}

/** The Art page's drawings and sections, with their words from `t`. */
export function drawingsWithWords(t: Read): Picture[] {
  return DRAWINGS.map((drawing, i) => ({ ...drawing, alt: t(drawingKey(i + 1, "alt")), caption: t(drawingKey(i + 1, "caption")) }));
}

export function artSectionsWithWords(t: Read): ArtSection[] {
  return SECTIONS.map((section) => ({
    ...section,
    title: t(artSectionKey(section.id, "title")),
    body: each(t, artSectionKey(section.id, "body"), section.body),
    pictures: section.pictures.map((picture, i) => ({
      ...picture,
      alt: t(artPictureKey(section.id, i + 1, "alt")),
      caption: t(artPictureKey(section.id, i + 1, "caption")),
    })),
    ...(section.video ? { video: { ...section.video, caption: t(artSectionKey(section.id, "video")) } } : {}),
  }));
}

/** The link-in-bio page's buttons, with their words from `t`. */
export function bioLinksWithWords(t: Read): BioLink[] {
  return BIO_LINKS.map((link, i) => ({ ...link, label: t(linkKey(i + 1, "label")), note: t(linkKey(i + 1, "note")) }));
}
