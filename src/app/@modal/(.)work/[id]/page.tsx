import { notFound } from "next/navigation";

import { CaseStudyContent } from "@/components/case-study/CaseStudyContent";
import { CaseStudyOverlay } from "@/components/case-study/CaseStudyOverlay";
import { EntryStudyContent } from "@/components/case-study/EntryStudyContent";
import { findProject } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS, STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { findEntry } from "@/lib/site/portfolio";
import { workShots } from "@/lib/site/work-pictures";
import { githubSponsorsUrl, involvedUrl, isInvolved } from "@/lib/site/support";
import { filedUnder } from "@/lib/site/work-words";

type Props = { params: Promise<{ id: string }> };

const TITLE_ID = "case-study-title";

/**
 * /work/<id> reached by a link inside the site: the study opens as a panel
 * over the page the visitor was on (the book, or the Work page). Loaded
 * directly, the same address is the full page in src/app/work/[id]/page.tsx.
 */
export default async function WorkPanel({ params }: Props) {
  const { id } = await params;
  const project = findProject(id);
  const entry = project ? undefined : findEntry(id);
  if (!project && !entry) notFound();
  const content = await getSiteContent();
  const { copy, workOrder, workWords } = content;

  if (entry) {
    const words = resolveCopy(copy, ENTRY_STUDY_SLOTS);
    const t = makeT(words);
    return (
      <CaseStudyOverlay name={t(`portfolio.entry.${entry.slug}.name`)} titleId={TITLE_ID} backLabel={t("study.back")}>
        <EntryStudyContent slug={entry.slug} words={words} surface="panel" titleId={TITLE_ID} shots={workShots(content)} filed={filedUnder(workWords, copy)} />
      </CaseStudyOverlay>
    );
  }

  const words = resolveCopy(copy, STUDY_SLOTS);
  // the studies in the order set in Notion: this one's place, and the next
  const sequence = studyOrder(workOrder).map((study) => study.id);
  const t = makeT(words);
  return (
    <CaseStudyOverlay name={t(`book.project.${project!.id}.name`)} titleId={TITLE_ID} backLabel={t("study.back")}>
      <CaseStudyContent id={project!.id} words={words} surface="panel" titleId={TITLE_ID} sequence={sequence} shots={workShots(content)} sponsorUrl={githubSponsorsUrl(content.links)} involvedUrl={isInvolved(project!.id) ? involvedUrl(project!.id, content.links) : undefined} />
    </CaseStudyOverlay>
  );
}
