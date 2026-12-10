import type { Metadata } from "next";
import Link from "next/link";

import { roman } from "@/components/work-parts/roman";
import { PageFrame } from "@/components/chrome/PageFrame";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/JsonLd";
import { findProject, projects, workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { cvWithWords, introShown } from "@/lib/copy/cv";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { ABOUT_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { projectKey, projectsWithWords } from "@/lib/copy/projects";
import { pictureProps } from "@/lib/media/display-widths";
import { portraitOf } from "@/lib/site/author";
import { profilePageJsonLd } from "@/lib/seo/jsonld";
import { ABOUT_PATH, ELSEWHERE_WORK, FACTS_UPDATED, PERSON, WORK_PATH } from "@/lib/site/person";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "about", ABOUT_PATH, "profile");
}

/** The first four case studies, the ones with the most to show. */
const FEATURED = projects.slice(0, 4);

/** Her ventures with homes of their own, for Elsewhere. */
const ELSEWHERE = ELSEWHERE_WORK.flatMap((id) => findProject(id) ?? []);

const updated = new Date(`${FACTS_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default async function AboutPage() {
  const { copy, people } = await getSiteContent();
  const portrait = portraitOf(people);
  const t = wordsFor(copy, ABOUT_SLOTS);
  const name = t("meta.site.author");
  const person = personWithWords(t);
  // Where to find her, between the two botanical corners: her address, then
  // the profiles she posts on (the `primary` ones), each with what is there.
  const contacts = profilesWithWords(t).filter((profile) => profile.primary);
  // Elsewhere: her writing here, then each venture on its own site
  const ventures = projectsWithWords(t, { list: ELSEWHERE }).flatMap(({ id, name, tagline, site }) =>
    site ? [{ id, name, href: site.url, note: `${site.label} · ${tagline}` }] : [],
  );
  return (
    <PageFrame location="about">
      <div className="pg-about">
      {/* The title page: the name in spaced capitals, what she is, the seal,
          and an imprint at the foot, as the first page of a book is set. */}
      <header className="container pg-title-page">
        <div className="pg-title-head">
          <p className="pg-title-label" data-enter="">
            {t("profile.ui.label")}
          </p>
          <h1 className="text-display page-title pg-title-name" data-enter="">
            {name}
          </h1>
          <span className="orn-flourish" aria-hidden="true" data-enter="" />
          <p className="pg-title-sub" data-enter="">
            {person.jobTitle}
          </p>
          <p className="pg-roles" data-enter="">
            {person.roles.map((role) => (
              <span key={role}>{role}</span>
            ))}
          </p>
        </div>
        {/* Her portrait, from her Person row in Notion (src/lib/site/author.ts).
            Until there is one the title page goes without. */}
        {portrait ? (
          <div className="pg-title-seal" data-enter="">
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
          <p className="page-intro" data-enter="">
            {person.tagline}
          </p>
          <p className="pg-title-imprint" data-enter="">
            {t("profile.ui.facts.basedValue")}
          </p>
        </div>
      </header>

      <section className="container pg-section pg-bio" aria-labelledby="bio">
        <div>
          <h2 id="bio" className="pg-h2" data-enter="">
            {t("profile.ui.short")}
          </h2>
          <p className="pg-lede" data-enter="">
            {person.description}
          </p>
          <blockquote className="pg-quote sprig-quote" data-enter="">
            {introShown(cvWithWords(t).intro).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <footer>{t("profile.ui.quoteBy")}</footer>
          </blockquote>
          <p className="pg-actions" data-enter="">
            <Link href={WORK_PATH} className="btn btn-primary">
              {t("profile.ui.cta.work")}
            </Link>
            <a href={`mailto:${PERSON.email}`} className="btn btn-secondary btn-arrow">
              {t("profile.ui.cta.hello")}
            </a>
          </p>
        </div>
        <dl className="pg-facts" data-enter="">
          <div>
            <dt>{t("profile.ui.facts.contact")}</dt>
            <dd>
              <a href={`mailto:${PERSON.email}`}>
                <SocialIcon name="mail" className="pg-facts-icon" />
                {PERSON.email}
              </a>
            </dd>
          </div>
          {contacts.map((profile) => (
            <div key={profile.id}>
              <dt>{profile.label}</dt>
              <dd>
                <a href={profile.href} rel="me noopener" target="_blank" data-social={profile.id}>
                  <SocialIcon name={profile.id} className="pg-facts-icon" />
                  {profile.handle}
                </a>
                <span className="pg-facts-note">{profile.note}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container pg-section" aria-label={t("profile.ui.facets")}>
        <div className="pg-facets">
          {person.facets.map((facet, i) => (
            <article key={facet.role} className="pg-facet" data-enter="">
              {i > 0 ? <span className="orn-flourish" aria-hidden="true" /> : null}
              <p className="pg-facet-no" aria-hidden="true">
                {roman(i + 1)}
              </p>
              <h2 className="pg-facet-role">{facet.role}</h2>
              <h3 className="pg-facet-heading">{facet.heading}</h3>
              {facet.body.map((paragraph) => (
                <p key={paragraph} className="pg-body">
                  {paragraph}
                </p>
              ))}
              {facet.href ? (
                <Link href={facet.href} className="pg-more-link pencil-arrow">
                  <span className="pencil-underline">{facet.more}</span>
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="container pg-section" aria-labelledby="selected-work">
        <h2 id="selected-work" className="pg-h2" data-enter="">
          {t("profile.ui.work.heading")}
        </h2>
        <ul className="pg-list" data-enter="">
          {FEATURED.map((project) => (
            <li key={project.id}>
              <Link href={workUrl(project)}>
                <span className="pg-list-name">{t(projectKey(project.id, "name"))}</span>
                <span className="pg-list-note">{t(projectKey(project.id, "tagline"))}</span>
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
        <h2 id="questions" className="pg-h2" data-enter="">
          {t("profile.ui.questions")}
        </h2>
        <dl className="pg-questions">
          {person.questions.map(({ q, a }) => (
            <div key={q} data-enter="">
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container pg-section" aria-labelledby="elsewhere">
        <h2 id="elsewhere" className="pg-h2" data-enter="">
          {t("profile.ui.elsewhere")}
        </h2>
        <ul className="pg-list" data-enter="">
          <li>
            <Link href="/field-notes">
              <span className="pg-list-name">{t("profile.ui.notes")}</span>
              <span className="pg-list-note">{t("profile.ui.notesNote")}</span>
            </Link>
          </li>
          {ventures.map((venture) => (
            <li key={venture.id}>
              <a href={venture.href} rel="noopener" target="_blank">
                <span className="pg-list-name">{venture.name}</span>
                <span className="pg-list-note">{venture.note}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="pg-updated" data-enter="">
          <time dateTime={FACTS_UPDATED}>{fillIn(t("profile.ui.updated"), { date: updated })}</time>
        </p>
      </section>
      </div>
      <JsonLd data={profilePageJsonLd(copy)} />
    </PageFrame>
  );
}
