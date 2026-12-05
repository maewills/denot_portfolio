import type { Metadata } from "next";
import Link from "next/link";

import { FollowBlock } from "@/components/FollowBlock";
import { PageFrame } from "@/components/PageFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { projects, workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { commaList, sitePageMetadata } from "@/lib/seo/metadata";
import { cvWithWords, introShown, personWithWords, profilesWithWords } from "@/lib/copy/pages";
import { resolveCopy } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { makeT } from "@/lib/copy/words";
import { pictureProps } from "@/lib/media/media-sizes";
import { portraitOf } from "@/lib/site/author";
import { profilePageJsonLd } from "@/lib/seo/jsonld";
import { ABOUT_PATH, CV_PATH, FACTS_UPDATED, PERSON, WORK_PATH } from "@/lib/site/person";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "about", ABOUT_PATH, "profile");
}

/** The first four case studies, the ones with the most to show. */
const FEATURED = projects.slice(0, 4);

const updated = new Date(`${FACTS_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Chapter numbers, as a book sets them. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export default async function AboutPage() {
  const { copy, people } = await getSiteContent();
  const portrait = portraitOf(people);
  const t = makeT(resolveCopy(copy, ["profile.", "cv.", "meta.site.author", "jsonld.person.alternateNames", "book.project."]));
  const name = t("meta.site.author");
  const person = personWithWords(t);
  const facts = [
    { term: t("profile.ui.facts.name"), detail: name },
    { term: t("profile.ui.facts.aka"), detail: commaList(t("jsonld.person.alternateNames")).join(", ") },
    { term: t("profile.ui.facts.handle"), detail: fillIn(t("profile.ui.facts.handleValue"), { handle: PERSON.handle }) },
    { term: t("profile.ui.facts.based"), detail: t("profile.ui.facts.basedValue") },
    { term: t("profile.ui.facts.work"), detail: person.jobTitle },
    { term: t("profile.ui.facts.founder"), detail: t("profile.ui.facts.founderValue") },
  ];
  return (
    <PageFrame location="about">
      <div className="pg-about">
      {/* The title page: the name in spaced capitals, what she is, the seal,
          and an imprint at the foot, as the first page of a book is set. */}
      <header className="container pg-title-page">
        <div className="pg-title-head">
          <p className="pg-title-label" data-fn-reveal="">
            {t("profile.ui.label")}
          </p>
          <h1 className="text-display fn-title pg-title-name" data-fn-reveal="">
            {name}
          </h1>
          <span className="orn-flourish" aria-hidden="true" data-fn-reveal="" />
          <p className="pg-title-sub" data-fn-reveal="">
            {person.jobTitle}
          </p>
          <p className="pg-roles" data-fn-reveal="">
            {person.roles.map((role) => (
              <span key={role}>{role}</span>
            ))}
          </p>
        </div>
        {/* Her portrait, from her Person row in Notion (src/lib/site/author.ts).
            Until there is one the title page goes without. */}
        {portrait ? (
          <div className="pg-title-seal" data-fn-reveal="">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="pg-portrait"
              {...pictureProps(portrait.src, 208, { eager: true })}
              alt={fillIn(t("profile.ui.portrait"), { name })}
              width={208}
              height={208}
              style={portrait.at !== undefined ? { objectPosition: `50% ${portrait.at}%` } : undefined}
            />
          </div>
        ) : null}
        <div className="pg-title-foot">
          <p className="fn-intro" data-fn-reveal="">
            {person.tagline}
          </p>
          <p className="pg-title-imprint" data-fn-reveal="">
            {t("profile.ui.facts.basedValue")}
          </p>
        </div>
      </header>

      <section className="container pg-section pg-bio" aria-labelledby="bio">
        <div>
          <h2 id="bio" className="pg-h2" data-fn-reveal="">
            {t("profile.ui.short")}
          </h2>
          <p className="pg-lede" data-fn-reveal="">
            {person.description}
          </p>
          <blockquote className="pg-quote" data-fn-reveal="">
            {introShown(cvWithWords(t).intro).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <footer>{t("profile.ui.quoteBy")}</footer>
          </blockquote>
          <p className="pg-actions" data-fn-reveal="">
            <Link href={WORK_PATH} className="btn btn-primary">
              {t("profile.ui.cta.work")}
            </Link>
            <Link href={CV_PATH} className="btn btn-secondary">
              {t("profile.ui.cta.cv")}
            </Link>
            <a href={`mailto:${PERSON.email}`} className="btn btn-secondary btn-arrow">
              {t("profile.ui.cta.hello")}
            </a>
          </p>
        </div>
        <dl className="pg-facts" data-fn-reveal="">
          {facts.map((fact) => (
            <div key={fact.term}>
              <dt>{fact.term}</dt>
              <dd>{fact.detail}</dd>
            </div>
          ))}
          <div>
            <dt>{t("profile.ui.facts.contact")}</dt>
            <dd>
              <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
            </dd>
          </div>
        </dl>
      </section>

      <div className="container pg-section">
        <FollowBlock />
      </div>

      <section className="container pg-section" aria-label={t("profile.ui.facets")}>
        <div className="pg-facets">
          {person.facets.map((facet, i) => (
            <article key={facet.role} className="pg-facet" data-fn-reveal="">
              {i > 0 ? <span className="orn-flourish" aria-hidden="true" /> : null}
              <p className="pg-facet-no" aria-hidden="true">
                {ROMAN[i]}
              </p>
              <h2 className="pg-facet-role">{facet.role}</h2>
              <h3 className="pg-facet-heading">{facet.heading}</h3>
              {facet.body.map((paragraph) => (
                <p key={paragraph} className="pg-body">
                  {paragraph}
                </p>
              ))}
              <Link href={facet.href} className="pg-more-link pencil-arrow">
                {facet.more}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="container pg-section" aria-labelledby="selected-work">
        <h2 id="selected-work" className="pg-h2" data-fn-reveal="">
          {t("profile.ui.work.heading")}
        </h2>
        <ul className="pg-list" data-fn-reveal="">
          {FEATURED.map((project) => (
            <li key={project.id}>
              <Link href={workUrl(project)}>
                <span className="pg-list-name">{t(`book.project.${project.id}.name`)}</span>
                <span className="pg-list-note">{t(`book.project.${project.id}.tagline`)}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={WORK_PATH}>
              <span className="pg-list-name pencil-arrow">{t("profile.ui.work.all")}</span>
              <span className="pg-list-note">{t("profile.ui.work.allNote")}</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="container pg-section" aria-labelledby="questions">
        <h2 id="questions" className="pg-h2" data-fn-reveal="">
          {t("profile.ui.questions")}
        </h2>
        <dl className="pg-questions">
          {person.questions.map(({ q, a }) => (
            <div key={q} data-fn-reveal="">
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container pg-section" aria-labelledby="elsewhere">
        <h2 id="elsewhere" className="pg-h2" data-fn-reveal="">
          {t("profile.ui.elsewhere")}
        </h2>
        <ul className="pg-list" data-fn-reveal="">
          {profilesWithWords(t).map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} rel="me noopener" target="_blank" data-social={profile.id}>
                <span className="pg-list-name">{profile.label}</span>
                <span className="pg-list-note">{`${profile.handle} · ${profile.note}`}</span>
              </a>
            </li>
          ))}
          <li>
            <Link href="/field-notes">
              <span className="pg-list-name">{t("profile.ui.notes")}</span>
              <span className="pg-list-note">{t("profile.ui.notesNote")}</span>
            </Link>
          </li>
        </ul>
        <p className="pg-updated" data-fn-reveal="">
          <time dateTime={FACTS_UPDATED}>{fillIn(t("profile.ui.updated"), { date: updated })}</time>
        </p>
      </section>
      </div>
      <JsonLd data={profilePageJsonLd(copy)} />
    </PageFrame>
  );
}
