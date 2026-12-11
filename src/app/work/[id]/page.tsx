import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import styles from "@/components/case-study/CaseStudy.module.css";
import { MAIN_ID } from "@/components/chrome/SkipLink";
import { loadStudy } from "@/components/case-study/study";
import { JsonLd } from "@/components/JsonLd";
import { projects } from "@/lib/site/projects";
import { ENTRIES } from "@/lib/site/portfolio";

type Props = { params: Promise<{ id: string }> };

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** Every piece of work the code has is built ahead of time: the Selected
 *  Work's case studies and the rest's. Work that is in Notion alone
 *  (src/lib/pages/new-rows.ts) is drawn when it is first asked for. Any
 *  other id is a 404 (see notFound below). */
export const dynamicParams = true;

export function generateStaticParams() {
  return [...projects.map((project) => ({ id: project.id })), ...ENTRIES.map((entry) => ({ id: entry.slug }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return (await loadStudy(id))?.metadata ?? {};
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
    <main id={MAIN_ID} className={styles.page}>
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
      {study.jsonLd ? <JsonLd data={study.jsonLd} /> : null}
    </main>
  );
}
