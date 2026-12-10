/**
 * The order the work is read in: the Work page's.
 *
 * The Work page (src/app/work/page.tsx) is a book of chapters, one a theme,
 * in the themes' order (src/lib/site/portfolio.ts THEMES). Under each come
 * its Selected Work case studies, in the reading order set in Notion
 * (src/lib/site/book.ts, `studyOrder`), then its other work, in the data
 * file's order. Every case study's "Next study" follows the same order,
 * from one chapter into the next and from a Selected Work study into other
 * work and back, so reading on from any study walks the Work page from top
 * to bottom. The last piece has no next.
 *
 * A case study filed under no chapter is not on the Work page: it comes
 * after the rest, so it still has a place and a way on.
 *
 * Pure: the words are already in what it is given.
 */
import { entryUrl, type WorkEntry, type WorkTheme } from "@/lib/site/portfolio";
import { workUrl } from "@/lib/site/projects";
import type { Project } from "@/lib/site/project-types";

/** A piece of work on the Work page: a Selected Work case study, or other work. */
export type WorkItem =
  | { kind: "study"; id: string; name: string; project: Project }
  | { kind: "entry"; id: string; name: string; entry: WorkEntry };

/** A chapter of the Work page: its theme, and its work in order. */
export type WorkChapter = { theme: WorkTheme; items: WorkItem[] };

const study = (project: Project): WorkItem => ({ kind: "study", id: project.id, name: project.name, project });
const entry = (item: WorkEntry): WorkItem => ({ kind: "entry", id: item.slug, name: item.name, entry: item });

/** The Work page's chapters: each theme with its case studies (in
 *  `studies`' order) and then its other work (in `entries`' order). */
export function workChapters(themes: readonly WorkTheme[], studies: readonly Project[], entries: readonly WorkEntry[]): WorkChapter[] {
  return themes.map((theme) => ({
    theme,
    items: [
      ...studies.filter((project) => theme.projects.includes(project.id)).map(study),
      ...entries.filter((item) => item.theme === theme.id).map(entry),
    ],
  }));
}

/** Every piece of work, in the order the Work page shows it; a case study
 *  under no chapter after the rest. */
export function readingOrder(themes: readonly WorkTheme[], studies: readonly Project[], entries: readonly WorkEntry[]): WorkItem[] {
  const shown = workChapters(themes, studies, entries).flatMap((chapter) => chapter.items);
  const unfiled = studies.filter((project) => !shown.some((item) => item.kind === "study" && item.id === project.id));
  return [...shown, ...unfiled.map(study)];
}

/** Where a piece of work's case study is. */
export const itemUrl = (item: WorkItem): string => (item.kind === "study" ? workUrl(item.project) : entryUrl(item.entry));

/** The piece of work read after the one with this id, if any. */
export function nextAfter(order: readonly WorkItem[], id: string): WorkItem | undefined {
  const at = order.findIndex((item) => item.id === id);
  return at < 0 ? undefined : order[at + 1];
}

/** The Selected Work case studies alone, in reading order: their numbers
 *  ("Case study III of VI") count through the Work page as Next walks it. */
export function studiesInOrder(order: readonly WorkItem[]): Project[] {
  return order.flatMap((item) => (item.kind === "study" ? [item.project] : []));
}
