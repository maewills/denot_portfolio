import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { findProject, workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { cvWithWords, cvWorkWithWords, introShown, personWithWords, profilesWithWords } from "@/lib/copy/pages";
import { resolveCopy } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { makeT } from "@/lib/copy/words";
import { portraitOf, portraitUrl } from "@/lib/site/author";
import { cvJsonLd } from "@/lib/seo/jsonld";
import { entryUrl } from "@/lib/site/portfolio";
import { ABOUT_PATH, CV_PATH, PERSON, WORK_PATH } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "cv", CV_PATH, "profile");
}

/** An address as a CV prints it: no scheme, no "www", no trailing slash. */
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Where a line of "Selected work" leads: its case study, every piece of work having one. */
const workHref = (ref: string) => {
  const project = findProject(ref);
  return project ? workUrl(project) : entryUrl({ slug: ref });
};

export default async function CvPage() {
  const { copy, people } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["cv.", "profile.", "meta.site.author"]));
  const cv = cvWithWords(t);
  const [lede, ...profile] = introShown(cv.intro);
  const person = personWithWords(t);
  const profiles = profilesWithWords(t);
  const linkedin = profiles[0];
  const github = profiles.find((profile) => profile.id === "github");
  return (
    <PageFrame location="cv">
      <article className="pg-cv">
        <header className="container pg-header">
          <p className="section-label pg-print-hide" data-fn-reveal="">
            {t("cv.ui.label")}
          </p>
          <h1 className="text-display fn-title" data-fn-reveal="">
            {t("meta.site.author")}
          </h1>
          <p className="pg-roles" data-fn-reveal="">
            <span>{person.jobTitle}</span>
            <span>{t("cv.ui.location")}</span>
          </p>
          <p className="pg-cv-contact" data-fn-reveal="">
            <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
            <a href={ABOUT_PATH}>{bare(`${SITE_URL}${ABOUT_PATH}`)}</a>
            <a href={linkedin.href} rel="me noopener" data-social={linkedin.id}>
              {bare(linkedin.href)}
            </a>
            {github ? (
              <a href={github.href} rel="me noopener" data-social={github.id}>
                {bare(github.href)}
              </a>
            ) : null}
          </p>
          <p className="pg-actions pg-print-hide" data-fn-reveal="">
            <Link href={WORK_PATH} className="btn btn-primary">
              {t("cv.ui.work")}
            </Link>
          </p>
        </header>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-profile">
          <h2 id="cv-profile" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.profile")}
          </h2>
          <div data-fn-reveal="">
            <p className="pg-lede">{lede}</p>
            {profile.map((paragraph) => (
              <p key={paragraph} className="pg-body">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-what">
          <h2 id="cv-what" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.what")}
          </h2>
          <div data-fn-reveal="">
            <ul className="pg-chips">
              {cv.whatIDo.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pg-body">{cv.range}</p>
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-work">
          <h2 id="cv-work" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.work")}
          </h2>
          <ul className="pg-cv-work">
            {cvWorkWithWords(t).map((work) => (
              <li key={work.ref} data-fn-reveal="">
                <h3>
                  <Link href={workHref(work.ref)}>{work.name}</Link>
                </h3>
                <p className="pg-body">{work.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        <span className="orn-flourish pg-print-hide" aria-hidden="true" />

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-experience">
          <h2 id="cv-experience" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.experience")}
          </h2>
          <div>
            <ol className="pg-cv-jobs">
              {cv.experience.map((job) => (
                <li key={`${job.title}-${job.organisation}`} data-fn-reveal="">
                  {/* a job a Page row's body adds may name no organisation, or one year alone */}
                  <h3>
                    {job.organisation ? `${job.title}, ` : job.title}
                    {job.organisation ? <span>{job.organisation}</span> : null}
                  </h3>
                  <p className="pg-cv-dates">
                    {[
                      job.client ? fillIn(t("cv.ui.client"), { client: job.client }) : "",
                      job.from && job.to ? fillIn(t("cv.ui.dates"), { from: job.from, to: job.to }) : job.from || job.to,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {job.summary.map((line) => (
                    <p key={line} className="pg-body">
                      {line}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
            <p className="pg-body" data-fn-reveal="">
              {cv.earlier}
            </p>
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-skills">
          <h2 id="cv-skills" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.skills")}
          </h2>
          <dl className="pg-cv-skills">
            {cv.skills.map((skill) => (
              <div key={skill.area} data-fn-reveal="">
                <dt>{skill.area}</dt>
                <dd>{skill.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-education">
          <h2 id="cv-education" className="pg-cv-label" data-fn-reveal="">
            {t("cv.ui.heading.education")}
          </h2>
          <ul className="pg-cv-education" data-fn-reveal="">
            {cv.education.map((q) => (
              <li key={q.award}>
                <strong>{q.award}</strong>
                <span>{[q.school, q.place].filter(Boolean).join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>

        <span className="orn-flourish pg-print-hide" aria-hidden="true" />

        <section className="container pg-section pg-cv-closing pg-print-hide" aria-labelledby="cv-closing" data-fn-reveal="">
          <h2 id="cv-closing" className="pg-h2">
            {cv.closing.heading}
          </h2>
          <p className="pg-body">{cv.closing.body}</p>
          <p className="pg-actions">
            <a href={`mailto:${PERSON.email}`} className="btn btn-primary">
              {fillIn(t("cv.ui.email"), { email: PERSON.email })}
            </a>
          </p>
        </section>
      </article>
      <JsonLd data={cvJsonLd(copy, portraitUrl(portraitOf(people)))} />
    </PageFrame>
  );
}
