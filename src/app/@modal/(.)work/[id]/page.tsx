import { notFound } from "next/navigation";

import { CaseStudyOverlay } from "@/components/case-study/CaseStudyOverlay";
import { loadStudy } from "@/components/case-study/study";

type Props = { params: Promise<{ id: string }> };

const TITLE_ID = "case-study-title";

/**
 * /work/<id> reached by a link inside the site: the study opens as a panel
 * over the page the visitor was on (the book, or the Work page). Loaded
 * directly, the same address is the full page in src/app/work/[id]/page.tsx.
 */
export default async function WorkPanel({ params }: Props) {
  const { id } = await params;
  const study = await loadStudy(id);
  if (!study) notFound();
  return (
    <CaseStudyOverlay name={study.name} titleId={TITLE_ID} backLabel={study.t("study.back")}>
      {study.content("panel", TITLE_ID)}
    </CaseStudyOverlay>
  );
}
