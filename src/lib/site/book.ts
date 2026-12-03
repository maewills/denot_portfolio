/**
 * The order of the work, set in Notion.
 *
 * Each piece of work has a row in Notion's database with Kind = Work, its
 * Slug the work's id here (src/data/projects.ts). Its **Order** decides two
 * things:
 *
 *  - **The book.** The Selected Work book on the home page shows the case
 *    studies with a number in Order, in that order. A case study with no
 *    number is left out of the book, and keeps its own page (/work/<id>) and
 *    its plate on the Work page.
 *  - **The reading order.** "Next study" at the foot of a case study, and the
 *    case studies within each chapter of the Work page, follow the same
 *    numbers; those with none come after, in the data file's order.
 *
 * A number on work that has no case study (Google Retail Training, The
 * Sailor's Oracle) changes nothing: it has no page in the book to take.
 * An unticked (Published) or Hidden row is read as having no number. Equal
 * numbers keep the data file's order between them.
 *
 * With no numbers at all (Notion not read, or every Order empty) the book is
 * every case study in the data file's order, as it was before, so it is never
 * empty.
 *
 * Imports nothing that reaches the server alone: the book is a client
 * component.
 */
import { projects } from "@/data/projects"
import type { Project } from "@/types"

/** A Work row's Order, by the work's id: what `readContent` reads from Notion. */
export type WorkOrder = Record<string, number>

const numbered = (order: WorkOrder, list: readonly Project[]): Project[] =>
  list
    .map((project, at) => ({ project, at, n: order[project.id] }))
    .filter((item): item is { project: Project; at: number; n: number } => typeof item.n === "number" && Number.isFinite(item.n))
    .sort((a, b) => a.n - b.n || a.at - b.at)
    .map((item) => item.project)

/** Every case study, in reading order: the numbered ones by their number,
 *  then the rest as the data file has them. */
export function studyOrder(order: WorkOrder, list: readonly Project[] = projects): Project[] {
  const first = numbered(order, list)
  return [...first, ...list.filter((project) => !first.includes(project))]
}

/** The case studies in the book: the numbered ones, by their number; every
 *  one, in the data file's order, when none is numbered. */
export function bookOrder(order: WorkOrder, list: readonly Project[] = projects): Project[] {
  const book = numbered(order, list)
  return book.length ? book : [...list]
}

/** The case studies with these ids, in this order; an id with no case study
 *  is passed over. With no ids, every case study as the data file has them. */
export function projectsById(ids: readonly string[] | undefined, list: readonly Project[] = projects): Project[] {
  if (!ids) return [...list]
  return ids.map((id) => list.find((project) => project.id === id)).filter((project): project is Project => Boolean(project))
}
