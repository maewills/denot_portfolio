import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CaseStudyContent } from "@/components/case-study/CaseStudyContent";
import styles from "@/components/case-study/CaseStudy.module.css";
import { findProject, projects, workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { workMetadata } from "@/lib/copy/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { workShots } from "@/lib/site/work-pictures";
import { githubSponsorsUrl, involvedUrl, isInvolved } from "@/lib/site/support";

type Props = { params: Promise<{ id: string }> };

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** Every case study is built ahead of time; any other id is a 404 (see notFound below). */
export function generateStaticParams() {
  return projects.map((project) => ({ id: project.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).id);
  if (!project) return {};
  return workMetadata(await getSiteContent(), project, workUrl(project));
}

/**
 * A case study at its own address, for shared links and search. Opened from
 * the book it appears as a panel instead (src/app/@modal).
 */
export default async function WorkPage({ params }: Props) {
  const project = findProject((await params).id);
  if (!project) notFound();
  const content = await getSiteContent();
  const { copy, workOrder } = content;
  const words = resolveCopy(copy, STUDY_SLOTS);
  // the studies in the order set in Notion: this one's place, and the next
  const sequence = studyOrder(workOrder).map((study) => study.id);
  const t = makeT(words);
  return (
    <main className={styles.page}>
      <div className={styles.pageInner}>
        <div className={styles.bar}>
          <Link className={styles.back} href="/#work">
            <span aria-hidden="true">&larr;</span>
            {t("study.all")}
          </Link>
          <span className={styles.barName} aria-hidden="true">
            {t(`book.project.${project.id}.name`)}
          </span>
        </div>
        <CaseStudyContent id={project.id} words={words} surface="page" sequence={sequence} shots={workShots(content)} sponsorUrl={githubSponsorsUrl(content.links)} involvedUrl={isInvolved(project.id) ? involvedUrl(project.id, content.links) : undefined} />
      </div>
    </main>
  );
}
