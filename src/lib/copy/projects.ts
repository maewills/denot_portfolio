/**
 * The Selected Work book's projects (src/data/projects.ts) as Site Copy
 * slots: `book.project.<id>.<field>`. The data file keeps each project's
 * shape, id, picture and screenshots; every word a reader sees, in the book
 * and in its case study, comes from Notion, with the data file's words as the
 * fallback.
 *
 * Imports nothing that reaches the server alone, so the book (a client
 * component) and the registry share it.
 */
import { projects } from "@/data/projects"
import type { Project, ProjectShot } from "@/types"

type ProjectKey = `book.project.${string}`

const DEVICES = ["desktop", "phone"] as const

/** Every project slot with the data file's words. */
export function projectCopyDefaults(list: readonly Project[] = projects): Record<ProjectKey, string> {
  const out: Record<ProjectKey, string> = {}
  for (const p of list) {
    const k = (field: string) => `book.project.${p.id}.${field}` as ProjectKey
    out[k("name")] = p.name
    out[k("tagline")] = p.tagline
    out[k("hook")] = p.hook
    out[k("description")] = p.description
    out[k("year")] = p.year
    out[k("role")] = p.role
    out[k("problem")] = p.problem
    out[k("approach")] = p.approach
    p.decisions.forEach((d, i) => (out[k(`decision.${i + 1}`)] = d))
    out[k("proof.figure")] = p.proof.figure
    out[k("proof.caption")] = p.proof.caption
    p.outcomes.forEach((o, i) => (out[k(`outcome.${i + 1}`)] = o))
    p.fieldNotes.forEach((n, i) => (out[k(`note.${i + 1}`)] = n))
    out[k("next")] = p.next
    out[k("shotCaption")] = p.shotCaption
    p.stack.forEach((s, i) => (out[k(`stack.${i + 1}`)] = s))
    // How the link to the live work names it, for a project that has one.
    if (p.site) out[k("site")] = p.site.label
    // A screenshot's description, for a project that has screenshots.
    for (const device of DEVICES) {
      const shot = p.shots?.[device]
      if (shot) out[k(`shot.${device}`)] = shot.alt
    }
  }
  return out
}

/** The projects with their words from `t`; everything else as the data file has it. */
export function projectsWithWords(t: (key: ProjectKey) => string, list: readonly Project[] = projects): Project[] {
  return list.map((p) => {
    const k = (field: string) => `book.project.${p.id}.${field}` as ProjectKey
    const each = (items: readonly string[], field: string) => items.map((_, i) => t(k(`${field}.${i + 1}`))).filter(Boolean)
    const shot = (device: (typeof DEVICES)[number]): ProjectShot | undefined => {
      const from = p.shots?.[device]
      return from && { ...from, alt: t(k(`shot.${device}`)) }
    }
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
      ...(p.site ? { site: { ...p.site, label: t(k("site")) } } : {}),
      ...(p.shots ? { shots: { ...(p.shots.desktop ? { desktop: shot("desktop") } : {}), ...(p.shots.phone ? { phone: shot("phone") } : {}) } } : {}),
    }
  })
}
