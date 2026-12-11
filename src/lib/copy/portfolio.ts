/**
 * The Work page as Site Copy slots (`portfolio.*`): its themes, and the
 * work outside Selected Work. The data file is src/lib/site/portfolio.ts.
 */
import { ENTRIES, THEMES, type WorkEntry, type WorkTheme } from "@/lib/site/portfolio";
import { projectsById } from "@/lib/site/book";
import { readingOrder, type WorkItem } from "@/lib/site/reading-order";
import type { Project } from "@/lib/site/project-types";
import { DEVICES, shotAlt, shotsFor, type Device, type WorkShots } from "@/lib/site/shots";
import { siteOf } from "@/lib/site/web-address";
import { slotPath, type Reader } from "./reader";
import { projectsWithWords, type ProjectKey } from "./projects";
import { each, fields, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const THEME_FIELDS = fields(["title", "intro"]);
const ENTRY_FIELDS = fields(["name", "tagline", "kind", "role", "client", "summary", "credit"], ["client", "credit"]);

/* Each entry's slot keys, spelled once (./entry-words.ts). */
export const themeKey = (id: string, field: FieldOf<typeof THEME_FIELDS>) => slotPath("portfolio", "theme", id, field);
/** Where a work entry's slots are: `entryPrefix("ledger")` is `portfolio.entry.ledger`. */
export const entryPrefix = (slug: string) => slotPath("portfolio", "entry", slug);
export const entryKey = (slug: string, field: FieldOf<typeof ENTRY_FIELDS> | "url" | "site" | "did" | "outcome" | `shot.${Device}`) =>
  slotPath("portfolio", "entry", slug, field);

/** The Work page (src/lib/site/portfolio.ts), the code's words, into `out`. */
export function writePortfolioDefaults(out: PageWordsOut): void {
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
    writeList(out, k("did"), entry.did);
    writeList(out, k("outcome"), entry.outcomes);
  }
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
  // work that is in Notion alone has no slots: its words are its row's (src/lib/pages/new-rows.ts)
  if (entry.fromNotion) return { ...entry, shots: shotsFor(undefined, shots[entry.slug], (device) => entry.alts?.[device] ?? shotAlt(entry.name, device)) };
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

/** The Work page's entries, each with its words (entryWithWords): the
 *  code's, then those in Notion alone (`extra`). */
export function entriesWithWords(t: Read, { extra = [], ...options }: { shots?: WorkShots; filed?: Filing; extra?: readonly WorkEntry[] } = {}): WorkEntry[] {
  return [...ENTRIES, ...extra].map((entry) => entryWithWords(t, entry, options));
}

/** Every piece of work with its words: the Work page's themes (a Work row's
 *  `filed` moves work between them), its case studies in `sequence` (the
 *  order set in Notion, src/lib/site/book.ts `studyOrder`), its other work
 *  (the code's, then that in Notion alone, `extra`), and all of it in the
 *  order the Work page reads it (src/lib/site/reading-order.ts), which
 *  "Next study" follows. */
export function workWithWords(
  t: Read & Reader<ProjectKey>,
  { sequence, shots, filed, extra }: { sequence?: readonly string[]; shots?: WorkShots; filed?: Filing; extra?: readonly WorkEntry[] } = {},
): { themes: WorkTheme[]; studies: Project[]; entries: WorkEntry[]; order: WorkItem[] } {
  const themes = themesWithWords(t, filed);
  const studies = projectsWithWords(t, { list: projectsById(sequence), shots });
  const entries = entriesWithWords(t, { shots, filed, extra });
  return { themes, studies, entries, order: readingOrder(themes, studies, entries) };
}
