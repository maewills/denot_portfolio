import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageFrame } from "@/components/chrome/PageFrame";
import { Postscript } from "@/components/Postscript";
import { roman } from "@/components/work-parts/roman";
import { Paragraphs } from "@/components/work-parts/Paragraphs";
import { JsonLd } from "@/components/JsonLd";
import { ProductShot } from "@/components/work-parts/ProductShot";
import { workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { workWithWords } from "@/lib/copy/portfolio";
import { studyOrder } from "@/lib/site/book";
import { workChapters } from "@/lib/site/reading-order";
import { wordsFor } from "@/lib/copy/slots";
import { WORK_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { fillNodes } from "@/lib/copy/nodes";
import { workIndexJsonLd } from "@/lib/seo/jsonld";
import { ABOUT_PATH, WORK_PATH } from "@/lib/site/person";
import { entryUrl, type WorkEntry } from "@/lib/site/portfolio";
import { workShots } from "@/lib/content/work-pictures";
import type { Project } from "@/lib/site/project-types";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "portfolio", WORK_PATH);
}

type Labels = { study: string; client: string; soon: string };

/** A Selected Work case study, as a plate: the product's own screens, and the way in to its page. */
function StudyPlate({ project, plate, labels }: { project: Project; plate: string; labels: Labels }) {
  return (
    <article className="pg-folio" id={project.id} data-enter="">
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
 *  they are, and the way in to its case study (EntryStudyContent). */
function EntryPlate({ entry, plate, labels }: { entry: WorkEntry; plate: string; labels: Labels }) {
  const pictured = Boolean(entry.shots?.desktop || entry.shots?.phone);
  return (
    <article className={pictured ? "pg-folio pg-entry pg-entry-pictured" : "pg-folio pg-entry"} id={entry.slug} data-enter="">
      {pictured ? (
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
  // `filed`: the chapter a Work row in Notion files the work under, before the code's
  const { copy, workOrder, filed } = content;
  const t = wordsFor(copy, WORK_SLOTS);
  // the pictures set in Notion, before the code's files (src/lib/site/shots.ts)
  const shots = workShots(content);
  // the case studies in the order set in Notion (src/lib/site/book.ts), and
  // the rest of the work (the code's, then that in Notion alone), each in its
  // chapter (src/lib/site/reading-order.ts: a case study's "Next study" walks
  // the page in this same order)
  const sequence = studyOrder(workOrder).map((study) => study.id);
  const { themes, studies, entries } = workWithWords(t, { sequence, shots, filed, extra: content.newWork });
  const labels: Labels = {
    study: t("portfolio.ui.study"),
    client: t("portfolio.ui.client"),
    soon: t("study.shot.soon"),
  };

  // The book: each theme a chapter, and under it its Selected Work and then its
  // other work, each a plate numbered through the whole page, each leading to
  // its case study.
  let count = 0;
  const chapters = workChapters(themes, studies, entries).map(({ theme, items }, i) => ({
    theme,
    label: fillIn(t("portfolio.ui.chapter"), { n: roman(i + 1) }),
    plates: items
      .map((item) =>
        item.kind === "study"
          ? { id: item.id, name: item.name, kind: item.project.tagline, project: item.project, entry: undefined }
          : { id: item.id, name: item.name, kind: item.entry.kind, project: undefined, entry: item.entry },
      )
      .map((item) => ({ ...item, plate: fillIn(t("portfolio.ui.plate"), { n: roman(++count) }) })),
  }));

  return (
    <PageFrame location="work">
      <header className="container pg-header pg-work-header">
        <p className="section-label" data-enter="">
          {t("portfolio.ui.label")}
        </p>
        <h1 className="text-display page-title" data-enter="">
          {t("portfolio.ui.title")}
        </h1>
        <p className="page-intro" data-enter="">
          {fillNodes(t("portfolio.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
        </p>
      </header>

      {/* The contents page: every chapter and every plate, each a way to it */}
      <nav className="container pg-toc" aria-label={t("portfolio.ui.themes")} data-enter="">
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
      </nav>

      {chapters.map(({ theme, label, plates }) => (
        <section key={theme.id} className="container pg-section pg-chapter" aria-labelledby={theme.id}>
          <span className="orn-flourish" aria-hidden="true" />
          <div className="pg-chapter-head" data-enter="">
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
                <EntryPlate key={item.id} entry={item.entry} plate={item.plate} labels={labels} />
              ) : null,
            )}
          </div>
        </section>
      ))}

      {/* The postscript, as the About page ends: the book's last page, about
          its author, and the way there; the note under its line is her own
          tagline, as her About page has it. */}
      <Postscript
        id="postscript"
        mark={t("portfolio.ui.ps.mark")}
        line={t("portfolio.ui.ps.line")}
        note={t("profile.tagline")}
        href={ABOUT_PATH}
        link={t("portfolio.ui.ps.link")}
      />

      <JsonLd data={workIndexJsonLd(copy, content.newWork)} />
    </PageFrame>
  );
}
