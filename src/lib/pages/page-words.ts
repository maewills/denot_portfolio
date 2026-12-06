/**
 * What a Page row in Notion says on its page.
 *
 * Each page with words of its own (the CV, About, Links, Sponsor, Privacy,
 * Terms, Art, Work and the home page) can have a row in Notion: Kind = Page,
 * its Slug the page's (`cv`, `about`, `links`, `sponsor`, `privacy`, `terms`,
 * `art`, `work`, `home`). The row's page body is the page's words, written as
 * the page reads (src/lib/pages/page-body.ts says how), and they fill the
 * page's Site Copy slots: `cv.*` for the CV; `profile.*` for About, which the
 * CV's header, the Links page and every page's structured data read too;
 * `links.item.*` for Links; and for the others the slots their outline names
 * (src/lib/pages/outlined-pages.ts). The pages' own buttons, labels and
 * decorations (`*.ui.*` but a section's title, `legal.*`) stay their Site Copy
 * rows.
 *
 * The body wins over a slot's own Site Copy row, which wins over the code's
 * words, as a Work row's body does for its work (./work-words.ts). A part of
 * the page the body leaves out stays as the rows and the code have it.
 *
 * A list of words alone (the CV's opening paragraphs, what she does, a job's
 * lines, her roles, a facet's paragraphs, the privacy and terms pages' lists,
 * an Art chapter's paragraphs, the home page's "Denot builds:" and "If..."
 * lines) and the CV's jobs, skills and qualifications and About's questions
 * are the body's whole: the code's items past the body's last are left blank,
 * so hidden (src/lib/copy/site-copy.ts, HIDEABLE), and the body may have more
 * than the code (src/lib/copy/slots.ts, `extendsList`) where the page has room
 * for more. A list whose entries link somewhere (the CV's selected work,
 * About's facets and profiles, the Links buttons) is matched to the code's by
 * name and never blanked: an entry the body leaves out keeps its words.
 */
import { isPageSlug, pageWords } from "./page-body";
import type { PageBody } from "./page-outline";
import type { SiteCopy } from "@/lib/copy/slots";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

/** Every slot of a list past its `count`th item (`cv.job.4.title` and on,
 *  past three jobs): the code's, and any a Site Copy row adds. */
function itemsPast(list: string, count: number, copy: SiteCopy): string[] {
  const head = `${list}.`;
  const keys = new Set([...Object.keys(DEFAULT_COPY), ...Object.keys(copy)]);
  return [...keys].filter((key) => {
    if (!key.startsWith(head)) return false;
    const n = Number(key.slice(head.length).split(".")[0]);
    return Number.isInteger(n) && n > count;
  });
}

/**
 * The Site Copy slots the Page rows' bodies fill, by the page's Slug, read
 * against Site Copy as it is now (`copy`). A list the body gives whole blanks
 * the code's items past its last. A row for a page the site does not have is
 * passed over.
 */
export function pageCopy(bodies: Record<string, PageBody>, copy: SiteCopy = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [slug, body] of Object.entries(bodies)) {
    if (!isPageSlug(slug)) continue;
    const { slots, lists } = pageWords(slug, body, copy);
    for (const [list, count] of Object.entries(lists)) for (const key of itemsPast(list, count, copy)) out[key] = "";
    Object.assign(out, slots);
  }
  return out;
}

/**
 * Site Copy with the Page rows' bodies laid over it: what the pages read. A
 * body wins over the slots' own Site Copy rows, which win over the code.
 */
export function withPageWords(copy: SiteCopy, bodies: Record<string, PageBody> = {}): SiteCopy {
  return { ...copy, ...pageCopy(bodies, copy) };
}
