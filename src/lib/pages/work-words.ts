/**
 * What a Work row in Notion says about its work, on the site.
 *
 * Each piece of work (a case study in src/lib/site/projects.ts, or an entry on
 * the Work page in ./portfolio.ts) can have a row in Notion: Kind = Work, its
 * Slug the work's id. Besides its pictures (./work-pictures.ts) and its place
 * in the book (./book.ts), the row's fields fill the work's Site Copy slots:
 *
 *   Field        a case study's slot           other work's slot
 *   Title        book.project.<id>.name        portfolio.entry.<slug>.name
 *   Work Type    book.project.<id>.tagline     portfolio.entry.<slug>.kind
 *   Description  book.project.<id>.hook        portfolio.entry.<slug>.tagline
 *   Year         book.project.<id>.year        (not shown)
 *   Role         book.project.<id>.role        portfolio.entry.<slug>.role
 *   Client       (not shown)                   portfolio.entry.<slug>.client, for client work
 *   Link         book.project.<id>.url         portfolio.entry.<slug>.url, for work that links out
 *
 * A filled field wins over the slot's own Site Copy row, which wins over the
 * code's words: the same order as the pictures. An empty field leaves the slot
 * as it was. A Link (http or https only) moves the "Visit" link of work that
 * has one; somewhere new, it brings its own words, the address's host
 * ("example.com"), unless the slot's `.site` row has been reworded in Notion.
 *
 * The row's page body tells the work's story, part by part, and wins over
 * the slots it fills (`bodyCopy`, src/lib/pages/work-body.ts).
 *
 * The row's Theme files the work under that chapter of the Work page, by the
 * chapter's name: as the code has it, or as its `portfolio.theme.<id>.title`
 * row renames it.
 */
import { projects } from "@/lib/site/projects";
import type { WorkWords } from "@/lib/notion/rows";
import type { BodyPart, WorkBody } from "@/lib/pages/work-body";
import { copyText, type SiteCopy } from "@/lib/copy/slots";
import { DEFAULT_COPY, defaultWords } from "@/lib/copy/site-copy";
import { ENTRIES, THEMES } from "@/lib/site/portfolio";
import { hostOf, webAddress } from "@/lib/site/web-address";

/** Each field of a Work row and the slot it fills, by the kind of work
 *  (pairs, so no field's name reads as words to the every-word scan). */
const SLOTS: Record<"project" | "entry", [keyof WorkWords, string][]> = {
  project: [["name", "name"], ["workType", "tagline"], ["description", "hook"], ["year", "year"], ["role", "role"], ["link", "url"]],
  entry: [["name", "name"], ["workType", "kind"], ["description", "tagline"], ["role", "role"], ["client", "client"], ["link", "url"]],
};

/** The work an id names, and where its slots are. */
function workAt(id: string): { prefix: string; kind: "project" | "entry"; url?: string } | undefined {
  const project = projects.find((p) => p.id === id);
  if (project) return { prefix: `book.project.${id}`, kind: "project", url: project.site?.url };
  const entry = ENTRIES.find((e) => e.slug === id);
  if (entry) return { prefix: `portfolio.entry.${id}`, kind: "entry", url: entry.site?.url };
  return undefined;
}

/** Whether an id names a piece of work the site has: a Work row with any
 *  other Slug fills nothing, so its body need not be read (src/lib/content/store.ts). */
export const isWorkId = (id: string): boolean => workAt(id) !== undefined;

/**
 * The Site Copy slots the Work rows fill (see above), ready to lay over the
 * Site Copy rows' words (`copy`). A row for work the site doesn't have, or a
 * field with no slot for its kind of work, is passed over.
 */
export function workCopy(words: Record<string, WorkWords>, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, row] of Object.entries(words)) {
    const work = workAt(id);
    if (!work) continue;
    for (const [field, slot] of SLOTS[work.kind]) {
      const key = `${work.prefix}.${slot}`;
      const value = row[field];
      if (!value || defaultWords(key) === undefined) continue;
      if (field !== "link") {
        out[key] = value;
        continue;
      }
      const href = webAddress(value);
      if (!href) continue;
      out[key] = href;
      // a link somewhere new is named by where it goes, unless its words were written in Notion
      const label = `${work.prefix}.site`;
      const written = copy[label];
      const reworded = written !== undefined && written.trim() !== "" && written !== defaultWords(label);
      if (work.url && hostOf(work.url) !== hostOf(href) && !reworded) out[label] = hostOf(href);
    }
  }
  return out;
}

/**
 * Where each part of a Work row's body (src/lib/pages/work-body.ts) shows,
 * by the kind of work: a paragraph slot takes the part's lines as paragraphs,
 * a list slot takes them as its items. Parts with no place in other work's
 * shorter case study are not shown there.
 */
const BODY_SLOTS: Record<"project" | "entry", { intro: string; parts: Partial<Record<BodyPart, { slot: string; list?: true }>> }> = {
  project: {
    intro: "description",
    parts: {
      problem: { slot: "problem" },
      did: { slot: "approach" },
      decisions: { slot: "decision", list: true },
      outcomes: { slot: "outcome", list: true },
      notes: { slot: "note", list: true },
      next: { slot: "next" },
      stack: { slot: "stack", list: true },
    },
  },
  entry: {
    intro: "summary",
    parts: {
      did: { slot: "did", list: true },
      outcomes: { slot: "outcome", list: true },
    },
  },
};

/** How many items the code gives a list slot (`book.project.starboard.decision`). */
const codeItems = (list: string) => Object.keys(DEFAULT_COPY).filter((key) => key.startsWith(`${list}.`) && /^\d+$/.test(key.slice(list.length + 1))).length;

/**
 * The Site Copy slots the Work rows' bodies fill, by the work's id. A part's
 * lines are the whole of its list: more items than the code has are added
 * (src/lib/copy/slots.ts, `resolveCopy`), and the code's items past the last
 * are left blank, so hidden. A paragraph slot takes the part's paragraphs,
 * a blank line between each. The Proof's bold opening words are its figure.
 */
export function bodyCopy(bodies: Record<string, WorkBody>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, body] of Object.entries(bodies)) {
    const work = workAt(id);
    if (!work) continue;
    const { intro, parts } = BODY_SLOTS[work.kind];
    if (body.intro.length) out[`${work.prefix}.${intro}`] = body.intro.join("\n\n");
    for (const [part, lines] of Object.entries(body.parts) as [BodyPart, string[]][]) {
      const place = parts[part];
      if (!place || !lines.length) continue;
      const key = `${work.prefix}.${place.slot}`;
      if (!place.list) {
        out[key] = lines.join("\n\n");
        continue;
      }
      lines.forEach((line, i) => (out[`${key}.${i + 1}`] = line));
      for (let i = lines.length + 1; i <= codeItems(key); i++) out[`${key}.${i}`] = "";
    }
    // the Proof is one thing: a body's figure never sits beside the code's caption
    if (work.kind === "project" && body.proof) {
      out[`${work.prefix}.proof.figure`] = body.proof.figure ?? "";
      out[`${work.prefix}.proof.caption`] = body.proof.caption;
    }
  }
  return out;
}

/**
 * Site Copy with the Work rows laid over it: what every page reads. A row's
 * body wins over its fields where both speak, and both win over the slots'
 * own Site Copy rows, which win over the code.
 */
export function withWorkWords(copy: SiteCopy, words: Record<string, WorkWords>, bodies: Record<string, WorkBody> = {}): SiteCopy {
  return { ...copy, ...workCopy(words, copy), ...bodyCopy(bodies) };
}

/** A chapter's name, to match a Theme by: no case, no outer spaces. */
const themeKey = (name: string) => name.trim().toLocaleLowerCase("en-GB");

/**
 * Which chapter of the Work page each Work row files its work under, by the
 * work's id: the chapter whose name in the code, or in Notion, is the row's
 * Theme. A Theme that names no chapter is passed over, so the work stays
 * where the code files it.
 */
export function filedUnder(words: Record<string, WorkWords>, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, row] of Object.entries(words)) {
    if (!row.theme || !workAt(id)) continue;
    const theme = THEMES.find(
      (theme) => themeKey(theme.title) === themeKey(row.theme!) || themeKey(copyText(copy, `portfolio.theme.${theme.id}.title`)) === themeKey(row.theme!),
    );
    if (theme) out[id] = theme.id;
  }
  return out;
}
