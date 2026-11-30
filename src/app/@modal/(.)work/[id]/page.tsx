import { notFound } from "next/navigation";

import { CaseStudyContent } from "@/components/case-study/CaseStudyContent";
import { CaseStudyOverlay } from "@/components/case-study/CaseStudyOverlay";
import { findProject } from "@/data/projects";

type Props = { params: Promise<{ id: string }> };

const TITLE_ID = "case-study-title";

/**
 * /work/<id> reached by a link inside the site: the study opens as a panel
 * over the page the visitor was on. Loaded directly, the same address is the
 * full page in src/app/work/[id]/page.tsx.
 */
export default async function WorkPanel({ params }: Props) {
  const project = findProject((await params).id);
  if (!project) notFound();
  return (
    <CaseStudyOverlay name={project.name} titleId={TITLE_ID}>
      <CaseStudyContent project={project} surface="panel" titleId={TITLE_ID} />
    </CaseStudyOverlay>
  );
}
