import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CaseStudyContent } from "@/components/case-study/CaseStudyContent";
import styles from "@/components/case-study/CaseStudy.module.css";
import { findProject, projects, workUrl } from "@/data/projects";

type Props = { params: Promise<{ id: string }> };

/** Every case study is built ahead of time; any other id is a 404 (see notFound below). */
export function generateStaticParams() {
  return projects.map((project) => ({ id: project.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).id);
  if (!project) return {};
  const title = `${project.name}: case study - Denot`;
  return {
    title,
    description: project.hook,
    alternates: { canonical: workUrl(project) },
    openGraph: { title, description: project.hook, type: "article" },
  };
}

/**
 * A case study at its own address, for shared links and search. Opened from
 * the book it appears as a panel instead (src/app/@modal).
 */
export default async function WorkPage({ params }: Props) {
  const project = findProject((await params).id);
  if (!project) notFound();
  return (
    <main className={styles.page}>
      <div className={styles.pageInner}>
        <div className={styles.bar}>
          <Link className={styles.back} href="/#work">
            <span aria-hidden="true">&larr;</span> All work
          </Link>
          <span className={styles.barName} aria-hidden="true">
            Denot
          </span>
        </div>
        <CaseStudyContent project={project} surface="page" />
      </div>
    </main>
  );
}
