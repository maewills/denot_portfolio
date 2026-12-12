/**
 * The Selected Work book's projects (src/lib/site/projects.ts) as Site Copy
 * slots: `book.project.<id>.<field>`. The data file keeps each project's
 * shape, id, picture and screenshots; every word a reader sees, in the book
 * and in its case study, comes from Notion, with the data file's words as the
 * fallback, and so can its screenshots (src/lib/site/shots.ts). Its Work
 * row in Notion fills its name, tagline, hook, year, role and link over
 * both (src/lib/pages/work-words.ts).
 *
 * Imports nothing that reaches the server alone, so the book (a client
 * component) and the registry share it.
 */
import { projects } from "@/lib/site/projects";
import { DEVICES, shotAlt, shotsFor, type Device, type WorkShots } from "@/lib/site/shots";
import { siteOf } from "@/lib/site/web-address";
import { itemsOf, type Reader } from "./reader";
import type { Project, ProjectSite } from "@/lib/site/project-types";

export type ProjectKey = `book.project.${string}`;

/**
 * The site's own id for the work (ProjectSite.graphId) belongs to the code's
 * address: kept while Notion's link still goes to that site, dropped when it
 * goes elsewhere, whose structured data would not know the id.
 */
function withGraphId(site: ProjectSite | undefined, own: ProjectSite): ProjectSite | undefined {
  if (!site || !own.graphId) return site;
  return new URL(site.url).host === new URL(own.url).host ? { ...site, graphId: own.graphId } : site;
}

/** A project's lists: each item is `<list>.<n>`, from 1. */
export type ProjectList = "decision" | "outcome" | "note" | "stack";

/** Every field a project has a slot for: its words, a list (as the prefix
 *  `itemsOf` reads it from) or one of a list's items, and each screen's
 *  picture's words. */
export type ProjectField =
  | "name"
  | "tagline"
  | "hook"
  | "description"
  | "year"
  | "role"
  | "problem"
  | "approach"
  | "proof.figure"
  | "proof.caption"
  | "next"
  | "shotCaption"
  | "url"
  | "site"
  | ProjectList
  | `${ProjectList}.${number}`
  | `shot.${Device}`;

/** Where a project's slots are: `projectPrefix("starboard")` is `book.project.starboard`. */
export const projectPrefix = (id: string): ProjectKey => `book.project.${id}`;

/** A project's slot key, spelled once for its defaults, its reader and every
 *  page that names it: `projectKey("starboard", "decision.2")` is
 *  `book.project.starboard.decision.2`. */
export const projectKey = <F extends ProjectField>(id: string, field: F): `book.project.${string}.${F}` => `${projectPrefix(id)}.${field}`;

/** Every project slot with the data file's words. */
export function projectCopyDefaults(list: readonly Project[] = projects): Record<ProjectKey, string> {
  const out: Record<ProjectKey, string> = {};
  for (const p of list) {
    const k = (field: ProjectField) => projectKey(p.id, field);
    out[k("name")] = p.name;
    out[k("tagline")] = p.tagline;
    out[k("hook")] = p.hook;
    out[k("description")] = p.description;
    out[k("year")] = p.year;
    out[k("role")] = p.role;
    out[k("problem")] = p.problem;
    out[k("approach")] = p.approach;
    p.decisions.forEach((d, i) => (out[k(`decision.${i + 1}`)] = d));
    out[k("proof.figure")] = p.proof.figure;
    out[k("proof.caption")] = p.proof.caption;
    p.outcomes.forEach((o, i) => (out[k(`outcome.${i + 1}`)] = o));
    p.fieldNotes.forEach((n, i) => (out[k(`note.${i + 1}`)] = n));
    out[k("next")] = p.next;
    out[k("shotCaption")] = p.shotCaption;
    p.stack.forEach((s, i) => (out[k(`stack.${i + 1}`)] = s));
    // The live work's address and how the link names it, for a project
    // that has one: a Work row's Link can move it (src/lib/pages/work-words.ts).
    if (p.site) {
      out[k("url")] = p.site.url;
      out[k("site")] = p.site.label;
    }
    // What each screen's picture shows: the file's, or, for a screen the
    // code has no file for, words to stand until a picture uploaded in
    // Notion is described (src/lib/site/shots.ts).
    for (const device of DEVICES) out[k(`shot.${device}`)] = p.shots?.[device]?.alt ?? shotAlt(p.name, device);
  }
  return out;
}

/** The projects with their words from `t` and their pictures: those set in
 *  Notion (`shots`, src/lib/content/work-pictures.ts) before the data file's;
 *  everything else as the data file has it. */
export function projectsWithWords(t: Reader<ProjectKey>, { list = projects, shots = {} }: { list?: readonly Project[]; shots?: WorkShots } = {}): Project[] {
  return list.map((p) => {
    const k = (field: ProjectField) => projectKey(p.id, field);
    const each = (items: readonly string[], list: ProjectList) => itemsOf(t, k(list), items.length);
    return {
      ...p,
      name: t(k("name")),
      tagline: t(k("tagline")),
      hook: t(k("hook")),
      description: t(k("description")),
      year: t(k("year")),
      role: t(k("role")),
      problem: t(k("problem")),
      approach: t(k("approach")),
      decisions: each(p.decisions, "decision"),
      proof: { figure: t(k("proof.figure")), caption: t(k("proof.caption")) },
      outcomes: each(p.outcomes, "outcome"),
      fieldNotes: each(p.fieldNotes, "note"),
      next: t(k("next")),
      shotCaption: t(k("shotCaption")),
      stack: each(p.stack, "stack"),
      site: p.site ? withGraphId(siteOf(t(k("url")), t(k("site"))), p.site) : undefined,
      shots: shotsFor(p.shots, shots[p.id], (device) => t(k(`shot.${device}`))),
    };
  });
}
