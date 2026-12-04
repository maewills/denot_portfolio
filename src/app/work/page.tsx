import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { Paragraphs } from "@/components/case-study/Paragraphs";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { ProductShot } from "@/components/folio/ProductShot";
import { workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { entriesWithWords, themesWithWords } from "@/lib/copy/pages";
import { projectsWithWords } from "@/lib/copy/projects";
import { studyOrder } from "@/lib/site/book";
import { fillIn, makeT, resolveCopy } from "@/lib/copy/slots";
import { fillNodes } from "@/lib/copy/nodes";
import { workIndexJsonLd } from "@/lib/site/jsonld";
import { ABOUT_PATH, CV_PATH, WORK_PATH } from "@/lib/site/person";
import { caseStudyUrl, entryUrl, type WorkEntry } from "@/lib/site/portfolio";
import { workShots } from "@/lib/site/work-pictures";
import { filedUnder } from "@/lib/site/work-words";
import type { Project } from "@/types";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "portfolio", WORK_PATH);
}

type Labels = { study: string; note: string; client: string; soon: string };

/** Plate and chapter numbers, as a book sets them. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
const roman = (n: number) => ROMAN[n - 1] ?? String(n);

/** A Selected Work case study, as a plate: the product's own screens, and the way in to its page. */
function StudyPlate({ project, plate, labels }: { project: Project; plate: string; labels: Labels }) {
  return (
    <article className="pg-folio" id={project.id} data-fn-reveal="">
      <figure className="pg-folio-figure">
        <Link href={workUrl(project)} className="pg-folio-shots" tabIndex={-1} aria-hidden="true">
          <ProductShot shots={project.shots} soon={labels.soon} device="desktop" sizes="(min-width: 900px) 34rem, 92vw" />
          <ProductShot shots={project.shots} soon={labels.soon} device="phone" sizes="(min-width: 900px) 10rem, 26vw" />
        </Link>
        <figcaption>{plate}</figcaption>
      </figure>
      <div className="pg-folio-text">
        <p className="pg-card-kind">{`${project.tagline} · ${project.year}`}</p>
        <h3 className="pg-card-name">{project.name}</h3>
        <p className="pg-card-tagline">{project.hook}</p>
        <Paragraphs className="pg-body" text={project.description} />
        <Link href={workUrl(project)} className="btn btn-secondary btn-arrow">
          {labels.study}
        </Link>
      </div>
    </article>
  );
}

/** Another piece of work, as a plate: its pictures in the same browser and
 *  phone frames as a case study's (work with none keeps its drawing), whose
 *  they are, and the way in to its case study (EntryStudyContent). Work also
 *  written up in Field Notes (`note`, its live note's address) links to that
 *  longer story under its pictures. */
function EntryPlate({ entry, plate, labels, note }: { entry: WorkEntry; plate: string; labels: Labels; note?: string }) {
  const pictured = Boolean(entry.shots?.desktop || entry.shots?.phone);
  const figure = (
    <figure className="pg-folio-figure">
      <Link href={entryUrl(entry)} className="pg-folio-shots" tabIndex={-1} aria-hidden="true">
        <ProductShot shots={entry.shots} soon={labels.soon} device="desktop" sizes="(min-width: 900px) 34rem, 92vw" />
        <ProductShot shots={entry.shots} soon={labels.soon} device="phone" sizes="(min-width: 900px) 10rem, 26vw" />
      </Link>
      <figcaption>
        {plate}
        {entry.credit ? <span className="pg-folio-credit">{entry.credit}</span> : null}
      </figcaption>
    </figure>
  );
  return (
    <article className={pictured ? "pg-folio pg-entry pg-entry-pictured" : "pg-folio pg-entry"} id={entry.slug} data-fn-reveal="">
      {pictured && note ? (
        <div className="pg-folio-side">
          {figure}
          <Link href={note} className="pg-more-link pencil-arrow pg-entry-note" aria-describedby={`${entry.slug}-name`}>
            {labels.note}
          </Link>
        </div>
      ) : pictured ? (
        figure
      ) : (
        <figure className="pg-folio-figure pg-folio-drawing">
          <Image src={entry.image} alt="" width={220} height={220} sizes="176px" />
          <figcaption>{plate}</figcaption>
        </figure>
      )}
      <div className="pg-folio-text">
        <p className="pg-card-kind">{entry.kind}</p>
        <h3 className="pg-card-name" id={`${entry.slug}-name`}>
          {entry.name}
        </h3>
        <p className="pg-card-tagline">{entry.tagline}</p>
        <Paragraphs className="pg-body" text={entry.summary} />
        {entry.client ? (
          <dl className="pg-entry-meta">
            <div>
              <dt>{labels.client}</dt>
              <dd>{entry.client}</dd>
            </div>
          </dl>
        ) : null}
        <Link href={entryUrl(entry)} className="btn btn-secondary btn-arrow">
          {labels.study}
        </Link>
      </div>
    </article>
  );
}

export default async function WorkPage() {
  const content = await getSiteContent();
  const { copy, workOrder, workWords } = content;
  const t = makeT(resolveCopy(copy, ["portfolio.", "book.project.", "study.shot.", "meta.site.author"]));
  // the pictures set in Notion, before the code's files (src/lib/site/shots.ts)
  const shots = workShots(content);
  // the chapter a Work row in Notion files the work under, before the code's
  const filed = filedUnder(workWords, copy);
  const entries = entriesWithWords(t, shots, filed);
  // the case studies in the order set in Notion (src/lib/site/book.ts)
  const studies = projectsWithWords(t, studyOrder(workOrder), shots);
  const labels: Labels = {
    study: t("portfolio.ui.study"),
    note: t("portfolio.ui.note"),
    client: t("portfolio.ui.client"),
    soon: t("study.shot.soon"),
  };

  // The book: each theme a chapter, and under it its Selected Work and then its
  // other work, each a plate numbered through the whole page, each leading to
  // its case study.
  let count = 0;
  const chapters = themesWithWords(t, filed).map((theme, i) => ({
    theme,
    label: fillIn(t("portfolio.ui.chapter"), { n: roman(i + 1) }),
    plates: [
      ...studies
        .filter((study) => theme.projects.includes(study.id))
        .map((project) => ({ id: project.id, name: project.name, kind: project.tagline, project, entry: undefined })),
      ...entries.filter((entry) => entry.theme === theme.id).map((entry) => ({ id: entry.slug, name: entry.name, kind: entry.kind, project: undefined, entry })),
    ].map((item) => ({ ...item, plate: fillIn(t("portfolio.ui.plate"), { n: roman(++count) }) })),
  }));

  return (
    <PageFrame location="work">
      <header className="container pg-header pg-work-header">
        <p className="section-label" data-fn-reveal="">
          {t("portfolio.ui.label")}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {t("portfolio.ui.title")}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {fillNodes(t("portfolio.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
        </p>
      </header>

      {/* The contents page: every chapter and every plate, each a way to it */}
      <nav className="container pg-toc" aria-label={t("portfolio.ui.themes")} data-fn-reveal="">
        <h2 className="pg-toc-title">{t("portfolio.ui.contents")}</h2>
        {chapters.map(({ theme, label, plates }) => (
          <div key={theme.id} className="pg-toc-chapter">
            <a href={`#${theme.id}`} className="pg-toc-ch">
              <span>{label}</span>
              {theme.title}
            </a>
            <ol className="pg-toc-list">
              {plates.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>
                    <span className="pg-toc-name">{item.name}</span>
                    <span className="pg-toc-kind">{item.kind}</span>
                    <span className="pg-toc-no">{item.plate}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <Link href={CV_PATH} className="pg-more-link pencil-arrow">
          {t("portfolio.ui.cv")}
        </Link>
      </nav>

      {chapters.map(({ theme, label, plates }) => (
        <section key={theme.id} className="container pg-section pg-chapter" aria-labelledby={theme.id}>
          <span className="orn-flourish" aria-hidden="true" />
          <div className="pg-chapter-head" data-fn-reveal="">
            <p className="pg-chapter-no">{label}</p>
            <h2 id={theme.id} className="pg-h2">
              {theme.title}
            </h2>
            <p className="pg-body">{theme.intro}</p>
          </div>
          <div className="pg-folios">
            {plates.map((item) =>
              item.project ? (
                <StudyPlate key={item.id} project={item.project} plate={item.plate} labels={labels} />
              ) : item.entry ? (
                <EntryPlate key={item.id} entry={item.entry} plate={item.plate} labels={labels} note={caseStudyUrl(item.entry, content.notes)} />
              ) : null,
            )}
          </div>
        </section>
      ))}

      <JsonLd data={workIndexJsonLd(copy)} />
    </PageFrame>
  );
}
