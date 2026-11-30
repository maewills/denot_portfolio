/**
 * The Selected Work book's projects (src/data/projects.ts) as Site Copy
 * slots: `book.project.<id>.<field>`. The data file keeps each project's
 * shape, id and picture; the words a reader sees (its name, tagline, year,
 * role, problem, outcomes and the first three of its stack) come from
 * Notion, with the data file's words as the fallback.
 *
 * Imports nothing that reaches the server alone, so the book (a client
 * component) and the registry share it.
 */
import { projects } from "@/data/projects"
import type { Project } from "@/types"

/** How many of a project's stack the book shows. */
export const STACK_SHOWN = 3

type ProjectKey = `book.project.${string}`

/** Every project slot with the data file's words. */
export function projectCopyDefaults(list: readonly Project[] = projects): Record<ProjectKey, string> {
  const out: Record<ProjectKey, string> = {}
  for (const p of list) {
    const k = (field: string) => `book.project.${p.id}.${field}` as ProjectKey
    out[k("name")] = p.name
    out[k("tagline")] = p.tagline
    out[k("year")] = p.year
    out[k("role")] = p.role
    out[k("problem")] = p.problem
    p.outcomes.forEach((o, i) => (out[k(`outcome.${i + 1}`)] = o))
    p.stack.slice(0, STACK_SHOWN).forEach((s, i) => (out[k(`stack.${i + 1}`)] = s))
  }
  return out
}

/** The projects with their words from `t`; everything else as the data file has it. */
export function projectsWithWords(t: (key: ProjectKey) => string, list: readonly Project[] = projects): Project[] {
  return list.map((p) => {
    const k = (field: string) => `book.project.${p.id}.${field}` as ProjectKey
    return {
      ...p,
      name: t(k("name")),
      tagline: t(k("tagline")),
      year: t(k("year")),
      role: t(k("role")),
      problem: t(k("problem")),
      outcomes: p.outcomes.map((_, i) => t(k(`outcome.${i + 1}`))).filter(Boolean),
      stack: [...p.stack.slice(0, STACK_SHOWN).map((_, i) => t(k(`stack.${i + 1}`))).filter(Boolean), ...p.stack.slice(STACK_SHOWN)],
    }
  })
}
