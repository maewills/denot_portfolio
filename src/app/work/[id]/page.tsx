import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CaseStudyContent } from "@/components/case-study/CaseStudyContent";
import { EntryStudyContent } from "@/components/case-study/EntryStudyContent";
import styles from "@/components/case-study/CaseStudy.module.css";
import { findProject, projects, workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { entryMetadata, workMetadata } from "@/lib/copy/metadata";
import { entriesWithWords } from "@/lib/copy/pages";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS, STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { ENTRIES, entryUrl, findEntry } from "@/lib/site/portfolio";
import { workShots } from "@/lib/site/work-pictures";
import { githubSponsorsUrl, involvedUrl, isInvolved } from "@/lib/site/support";
import { filedUnder } from "@/lib/site/work-words";

type Props = { params: Promise<{ id: string }> };

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** Every piece of work's case study is built ahead of time: the Selected
 *  Work's and the rest's. Any other id is a 404 (see notFound below). */
export function generateStaticParams() {
  return [...projects.map((project) => ({ id: project.id })), ...ENTRIES.map((entry) => ({ id: entry.slug }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = findProject(id);
  if (project) return workMetadata(await getSiteContent(), project, workUrl(project));
  if (!findEntry(id)) return {};
  const content = await getSiteContent();
  const entry = entriesWithWords(makeT(resolveCopy(content.copy, ENTRY_STUDY_SLOTS))).find((e) => e.slug === id)!;
  return entryMetadata(content, entry, entryUrl(entry));
}

/**
 * A case study at its own address, for shared links and search. Opened from
 * the book or the Work page it appears as a panel instead (src/app/@modal).
 */
export default async function WorkPage({ params }: Props) {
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
      <main className={styles.page}>
        <div className={styles.pageInner}>
          <div className={styles.bar}>
            <Link className={styles.back} href={`/work#${entry.slug}`}>
              <span aria-hidden="true">&larr;</span>
              {t("study.all")}
            </Link>
            <span className={styles.barName} aria-hidden="true">
              {t(`portfolio.entry.${entry.slug}.name`)}
            </span>
          </div>
          <EntryStudyContent slug={entry.slug} words={words} surface="page" shots={workShots(content)} filed={filedUnder(workWords, copy)} />
        </div>
      </main>
    );
  }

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
            {t(`book.project.${project!.id}.name`)}
          </span>
        </div>
        <CaseStudyContent id={project!.id} words={words} surface="page" sequence={sequence} shots={workShots(content)} sponsorUrl={githubSponsorsUrl(content.links)} involvedUrl={isInvolved(project!.id) ? involvedUrl(project!.id, content.links) : undefined} />
      </div>
    </main>
  );
}
