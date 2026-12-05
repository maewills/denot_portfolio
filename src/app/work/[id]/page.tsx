import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import styles from "@/components/case-study/CaseStudy.module.css";
import { loadStudy } from "@/components/case-study/study";
import { findProject, projects, workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { entryMetadata, workMetadata } from "@/lib/seo/metadata";
import { entriesWithWords } from "@/lib/copy/pages";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { ENTRIES, entryUrl, findEntry } from "@/lib/site/portfolio";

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
  const study = await loadStudy(id);
  if (!study) notFound();
  return (
    <main className={styles.page}>
      <div className={styles.pageInner}>
        <div className={styles.bar}>
          <Link className={styles.back} href={study.listedAt}>
            <span aria-hidden="true">&larr;</span>
            {study.t("study.all")}
          </Link>
          <span className={styles.barName} aria-hidden="true">
            {study.name}
          </span>
        </div>
        {study.content("page")}
      </div>
    </main>
  );
}
