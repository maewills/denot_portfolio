import type { ReactElement } from "react";

import { findProject } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS, STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT, type T } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { findEntry } from "@/lib/site/portfolio";
import { githubSponsorsUrl, involvedUrl, isInvolved } from "@/lib/site/support";
import { workShots } from "@/lib/content/work-pictures";
import { filedUnder } from "@/lib/pages/work-words";
import { CaseStudyContent } from "./CaseStudyContent";
import { EntryStudyContent } from "./EntryStudyContent";

type Surface = "page" | "panel";

/** A case study ready to draw, on its own page or in the panel. */
export type Study = {
  /** The work's name, for the bar above the study. */
  name: string;
  /** The study's own words: `study.all`, `study.back`. */
  t: T;
  /** Where the work is listed: the book for a Selected Work, its place on
   *  the Work page for the rest. */
  listedAt: string;
  /** The study itself; `titleId` names its title, for a dialog to be labelled by. */
  content: (surface: Surface, titleId?: string) => ReactElement;
};

/**
 * The case study at /work/<id>, with its words from Notion: a Selected
 * Work's, or another piece of work's. Undefined for any other id.
 */
export async function loadStudy(id: string): Promise<Study | undefined> {
  const project = findProject(id);
  const entry = project ? undefined : findEntry(id);
  if (!project && !entry) return undefined;
  const content = await getSiteContent();
  const { copy, workOrder, workWords } = content;

  if (entry) {
    const words = resolveCopy(copy, ENTRY_STUDY_SLOTS);
    const t = makeT(words);
    return {
      name: t(`portfolio.entry.${entry.slug}.name`),
      t,
      listedAt: `/work#${entry.slug}`,
      content: (surface, titleId) => (
        <EntryStudyContent slug={entry.slug} words={words} surface={surface} titleId={titleId} shots={workShots(content)} filed={filedUnder(workWords, copy)} />
      ),
    };
  }

  const words = resolveCopy(copy, STUDY_SLOTS);
  // the studies in the order set in Notion: this one's place, and the next
  const sequence = studyOrder(workOrder).map((study) => study.id);
  const t = makeT(words);
  return {
    name: t(`book.project.${project!.id}.name`),
    t,
    listedAt: "/#work",
    content: (surface, titleId) => (
      <CaseStudyContent id={project!.id} words={words} surface={surface} titleId={titleId} sequence={sequence} shots={workShots(content)} sponsorUrl={githubSponsorsUrl(content.links)} involvedUrl={isInvolved(project!.id) ? involvedUrl(project!.id, content.links) : undefined} />
    ),
  };
}
