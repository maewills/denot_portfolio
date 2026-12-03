import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { projectsWithWords } from "@/lib/copy/projects";
import { fillIn, makeT, resolveCopy, type SlotKey } from "@/lib/copy/slots";
import { breadcrumbJsonLd } from "@/lib/site/jsonld";
import { SPONSORED, SUPPORT_PATH, WAYS, sponsorMail, wayUrl } from "@/lib/site/support";

/** The words, and the tipping pages' addresses, come from Notion, read at most once a minute. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "support", SUPPORT_PATH);
}

/**
 * Support the work: a coffee through whichever tipping pages are set up in
 * Notion, and a letter to sponsor one of the free and open projects
 * (src/lib/site/support.ts). Clicks are counted as support_clicked.
 */
export default async function SupportPage() {
  const { copy, links } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["support.", "book.project.", "jsonld.crumb.support"]));
  // each tipping page whose Site Copy row has its address in Link
  const ways = WAYS.flatMap((way) => {
    const url = wayUrl(way, links?.[`support.way.${way}`] ?? "");
    return url ? [{ way, url, label: t(`support.way.${way}` as SlotKey) }] : [];
  });
  const projects = projectsWithWords(t);
  const sponsored = SPONSORED.flatMap((id) => projects.filter((project) => project.id === id));

  return (
    <PageFrame location="support">
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          {t("support.ui.label")}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {t("support.ui.title")}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {t("support.ui.intro")}
        </p>
      </header>

      {ways.length ? (
        <section className="container pg-section" aria-labelledby="coffee">
          <h2 id="coffee" className="pg-h2" data-fn-reveal="">
            {t("support.ui.coffee.heading")}
          </h2>
          <p className="pg-body" data-fn-reveal="">
            {t("support.ui.coffee.intro")}
          </p>
          <ul className="pg-support-ways" aria-label={t("support.ui.ways")} data-fn-reveal="">
            {ways.map(({ way, url, label }, i) => (
              <li key={way}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener"
                  data-support={way}
                  className={i === 0 ? "btn btn-primary pg-support-way" : "btn btn-secondary pg-support-way"}
                  aria-label={fillIn(t("support.ui.newTab"), { label })}
                >
                  <SocialIcon name={way} />
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="container pg-section" aria-labelledby="sponsor">
        <h2 id="sponsor" className="pg-h2" data-fn-reveal="">
          {t("support.ui.sponsor.heading")}
        </h2>
        <p className="pg-body" data-fn-reveal="">
          {t("support.ui.sponsor.intro")}
        </p>
        <ul className="pg-sponsors">
          {sponsored.map((project) => (
            <li key={project.id} id={project.id} className="pg-sponsor" data-fn-reveal="">
              <p className="pg-card-kind">{project.tagline}</p>
              <h3 className="pg-card-name">{project.name}</h3>
              <p className="pg-body">{project.hook}</p>
              <p className="pg-sponsor-actions">
                <a
                  href={sponsorMail(fillIn(t("support.ui.sponsor.subject"), { name: project.name }), fillIn(t("support.ui.sponsor.body"), { name: project.name }))}
                  className="btn btn-secondary btn-arrow"
                  data-support="sponsor"
                  data-support-project={project.id}
                >
                  {fillIn(t("support.ui.sponsor.button"), { name: project.name })}
                </a>
                <Link href={workUrl(project)} className="pg-more-link pencil-arrow">
                  {fillIn(t("support.ui.sponsor.more"), { name: project.name })}
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container pg-section">
        <span className="orn-flourish" aria-hidden="true" />
        <p className="pg-support-thanks" data-fn-reveal="">
          {t("support.ui.thanks")}
        </p>
      </section>

      <JsonLd data={breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.support"), path: SUPPORT_PATH }])} />
    </PageFrame>
  );
}
