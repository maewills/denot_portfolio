import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { illustrationFor } from "@/data/illustrations";
import { workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { entriesWithWords, onThisSiteWithWords, themesWithWords } from "@/lib/copy/pages";
import { projectsWithWords } from "@/lib/copy/projects";
import { makeT, resolveCopy } from "@/lib/copy/slots";
import { fillNodes } from "@/lib/copy/nodes";
import { workIndexJsonLd } from "@/lib/site/jsonld";
import { ABOUT_PATH, CV_PATH, WORK_PATH } from "@/lib/site/person";
import type { WorkEntry } from "@/lib/site/portfolio";
import type { Project } from "@/types";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "portfolio", WORK_PATH);
}

type Labels = { study: string; role: string; client: string; did: string; outcomes: string };

/** A Selected Work case study: its screenshot (or its drawing), and the way in to its page. */
function StudyCard({ project, labels }: { project: Project; labels: Labels }) {
  const shot = project.shots?.desktop;
  const drawing = illustrationFor(project);
  return (
    <article className="pg-card" id={project.id} data-fn-reveal="">
      <Link href={workUrl(project)} className={shot ? "pg-card-link pg-card-link-shot" : "pg-card-link"}>
        {shot ? (
          <div className="pg-card-art pg-card-shot">
            <Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes="(min-width: 900px) 34rem, 92vw" />
          </div>
        ) : drawing ? (
          <div className="pg-card-art">
            <Image src={drawing.src} alt="" width={drawing.width} height={drawing.height} sizes="136px" />
          </div>
        ) : null}
        <div className="pg-card-text">
          <p className="pg-card-kind">{`${project.tagline} · ${project.year}`}</p>
          <h3 className="pg-card-name">{project.name}</h3>
          <p className="pg-card-tagline">{project.hook}</p>
          <p className="pg-body">{project.description}</p>
          <p className="pg-card-more">{labels.study}</p>
        </div>
      </Link>
    </article>
  );
}

/** Work with no case study yet: told in full, here. */
function EntryCard({ entry, labels }: { entry: WorkEntry; labels: Labels }) {
  return (
    <article className="pg-card pg-entry" id={entry.slug} data-fn-reveal="">
      <div className="pg-card-link">
        <div className="pg-card-art">
          <Image src={entry.image} alt="" width={220} height={220} sizes="136px" />
        </div>
        <div className="pg-card-text">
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
        </div>
      </div>
    </article>
  );
}

export default async function WorkPage() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["portfolio.", "book.project.", "meta.site.author"]));
  const themes = themesWithWords(t);
  const entries = entriesWithWords(t);
  const studies = projectsWithWords(t);
  const labels: Labels = {
    study: t("portfolio.ui.study"),
    role: t("portfolio.ui.role"),
    client: t("portfolio.ui.client"),
    did: t("portfolio.ui.did"),
    outcomes: t("portfolio.ui.outcomes"),
  };
  return (
    <PageFrame location="work">
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          {`✦ ${t("portfolio.ui.label")} ✦`}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {t("portfolio.ui.title")}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {fillNodes(t("portfolio.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
        </p>
        <nav className="pg-jump" aria-label={t("portfolio.ui.themes")} data-fn-reveal="">
          {themes.map((theme) => (
            <a key={theme.id} href={`#${theme.id}`}>
              {theme.title}
            </a>
          ))}
          <Link href={CV_PATH}>{t("portfolio.ui.cv")}</Link>
        </nav>
      </header>

      {themes.map((theme) => (
        <section key={theme.id} className="container pg-section" aria-labelledby={theme.id}>
          <div className="pg-theme-head" data-fn-reveal="">
            <h2 id={theme.id} className="pg-h2">
              {theme.title}
            </h2>
            <p className="pg-body">{theme.intro}</p>
          </div>
          <div className="pg-cards">
            {theme.projects
              .map((id) => studies.find((study) => study.id === id))
              .filter((study): study is Project => Boolean(study))
              .map((study) => (
                <StudyCard key={study.id} project={study} labels={labels} />
              ))}
            {entries
              .filter((entry) => entry.theme === theme.id)
              .map((entry) => (
                <EntryCard key={entry.slug} entry={entry} labels={labels} />
              ))}
          </div>
        </section>
      ))}

      <section className="container pg-section" aria-labelledby="on-this-site">
        <div className="pg-theme-head" data-fn-reveal="">
          <h2 id="on-this-site" className="pg-h2">
            {t("portfolio.ui.site.heading")}
          </h2>
          <p className="pg-body">{t("portfolio.ui.site.intro")}</p>
        </div>
        <ul className="pg-list" data-fn-reveal="">
          {onThisSiteWithWords(t).map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                <span className="pg-list-name">{item.name}</span>
                <span className="pg-list-note">{item.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <JsonLd data={workIndexJsonLd(copy)} />
    </PageFrame>
  );
}
