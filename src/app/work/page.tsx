import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { ProductShot } from "@/components/folio/ProductShot";
import { workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { entriesWithWords, themesWithWords } from "@/lib/copy/pages";
import { projectsWithWords } from "@/lib/copy/projects";
import { studyOrder } from "@/lib/site/book";
import { fillIn, makeT, resolveCopy, type SlotKey } from "@/lib/copy/slots";
import { fillNodes } from "@/lib/copy/nodes";
import { workIndexJsonLd } from "@/lib/site/jsonld";
import { ABOUT_PATH, CV_PATH, WORK_PATH } from "@/lib/site/person";
import type { MediaRef } from "@/lib/notion/types";
import { mediaUrl } from "@/lib/field-notes/media";
import { DEVICES, type WorkEntry } from "@/lib/site/portfolio";
import type { Project, ProjectShot } from "@/types";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "portfolio", WORK_PATH);
}

type Labels = { study: string; role: string; client: string; did: string; outcomes: string; soon: string; visit: string; visitLabel: string };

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
        <p className="pg-body">{project.description}</p>
        <Link href={workUrl(project)} className="btn btn-secondary btn-arrow">
          {labels.study}
        </Link>
      </div>
    </article>
  );
}

/** Work with no case study yet, as a plate: told in full, here. Its
 *  pictures sit in the same browser and phone frames as a case study's; work
 *  with no pictures at all keeps its drawing. */
function EntryPlate({ entry, plate, labels }: { entry: WorkEntry; plate: string; labels: Labels }) {
  const pictured = Boolean(entry.shots?.desktop || entry.shots?.phone);
  return (
    <article className={pictured ? "pg-folio pg-entry pg-entry-pictured" : "pg-folio pg-entry"} id={entry.slug} data-fn-reveal="">
      {pictured ? (
        <figure className="pg-folio-figure">
          <div className="pg-folio-shots">
            <ProductShot shots={entry.shots} soon={labels.soon} device="desktop" sizes="(min-width: 900px) 34rem, 92vw" />
            <ProductShot shots={entry.shots} soon={labels.soon} device="phone" sizes="(min-width: 900px) 10rem, 26vw" />
          </div>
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
        <h3 className="pg-card-name">{entry.name}</h3>
        <p className="pg-card-tagline">{entry.tagline}</p>
        <p className="pg-body">{entry.summary}</p>
        <dl className="pg-entry-meta">
          <div>
            <dt>{labels.role}</dt>
            <dd>{entry.role}</dd>
          </div>
          {entry.client ? (
            <div>
              <dt>{labels.client}</dt>
              <dd>{entry.client}</dd>
            </div>
          ) : null}
        </dl>
        <h4 className="pg-entry-label">{labels.did}</h4>
        <ul className="pg-chips">
          {entry.did.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h4 className="pg-entry-label">{labels.outcomes}</h4>
        <ul className="pg-outcomes">
          {entry.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
        {entry.site ? (
          <a
            href={entry.site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-arrow pg-entry-visit"
            aria-label={fillIn(labels.visitLabel, { site: entry.site.label })}
          >
            {fillIn(labels.visit, { site: entry.site.label })}
          </a>
        ) : null}
      </div>
    </article>
  );
}

/**
 * An entry's pictures: each screen's file, unless a picture has been uploaded
 * to that screen's Site Copy row in Notion, which takes its place (or fills a
 * frame the code has no file for). The row's Text is the picture's alt text.
 */
function withNotionShots(entry: WorkEntry, pictures: Record<string, MediaRef>, alt: (device: (typeof DEVICES)[number]) => string): WorkEntry {
  const shots: Partial<Record<(typeof DEVICES)[number], ProjectShot>> = { ...entry.shots };
  for (const device of DEVICES) {
    const uploaded = pictures[`portfolio.entry.${entry.slug}.shot.${device}`];
    if (uploaded) shots[device] = { src: mediaUrl(uploaded, `${entry.slug}-${device}`), alt: alt(device), width: 0, height: 0, remote: true };
  }
  return Object.keys(shots).length ? { ...entry, shots } : entry;
}

export default async function WorkPage() {
  const { copy, pictures, workOrder } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["portfolio.", "book.project.", "study.shot.", "study.visit", "study.visit.label", "meta.site.author"]));
  const entries = entriesWithWords(t).map((entry) =>
    withNotionShots(entry, pictures, (device) => t(`portfolio.entry.${entry.slug}.shot.${device}` as SlotKey)),
  );
  // the case studies in the order set in Notion (src/lib/site/book.ts)
  const studies = projectsWithWords(t, studyOrder(workOrder));
  const labels: Labels = {
    study: t("portfolio.ui.study"),
    role: t("portfolio.ui.role"),
    client: t("portfolio.ui.client"),
    did: t("portfolio.ui.did"),
    outcomes: t("portfolio.ui.outcomes"),
    soon: t("study.shot.soon"),
    visit: t("study.visit"),
    visitLabel: t("study.visit.label"),
  };

  // The book: each theme a chapter, and under it its case studies and then its
  // client work, each a plate numbered through the whole page.
  let count = 0;
  const chapters = themesWithWords(t).map((theme, i) => ({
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
                <EntryPlate key={item.id} entry={item.entry} plate={item.plate} labels={labels} />
              ) : null,
            )}
          </div>
        </section>
      ))}

      <JsonLd data={workIndexJsonLd(copy)} />
    </PageFrame>
  );
}
