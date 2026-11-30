import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { PrintButton } from "@/components/PrintButton";
import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import {
  CLOSING,
  cvJsonLd,
  EARLIER,
  EDUCATION,
  EXPERIENCE,
  INTRO,
  jobDates,
  RANGE,
  SKILLS,
  WHAT_I_DO,
} from "@/lib/site/cv";
import { ABOUT_PATH, CV_PATH, PERSON, PRIMARY_PROFILES } from "@/lib/site/person";
import { CASE_STUDIES, WORK_PATH, workUrl } from "@/lib/site/work";

const TITLE = `CV — ${PERSON.name}, ${PERSON.jobTitle}`;
const DESCRIPTION = `The CV of ${PERSON.name}, a London-based product, UX and web designer: selected work, experience, skills and education.`;

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: CV_PATH, type: "profile" });

export default function CvPage() {
  return (
    <PageFrame location="cv">
      <article className="pg-cv">
        <header className="container pg-header">
          <p className="section-label pg-print-hide" data-fn-reveal="">
            ✦ Curriculum Vitae ✦
          </p>
          <h1 className="text-display fn-title" data-fn-reveal="">
            {PERSON.name}
          </h1>
          <p className="pg-roles" data-fn-reveal="">
            <span>{PERSON.jobTitle}</span>
            <span>London</span>
          </p>
          <p className="pg-cv-contact" data-fn-reveal="">
            <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
            <a href={ABOUT_PATH}>denot.app/about</a>
            {PRIMARY_PROFILES.slice(0, 1).map((profile) => (
              <a key={profile.id} href={profile.href} rel="me noopener" data-social={profile.id}>
                linkedin.com/{profile.handle}
              </a>
            ))}
          </p>
          <p className="pg-actions pg-print-hide" data-fn-reveal="">
            <PrintButton>Print or save as PDF</PrintButton>
            <Link href={WORK_PATH} className="btn btn-primary">
              See the work
            </Link>
          </p>
        </header>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-profile">
          <h2 id="cv-profile" className="pg-cv-label" data-fn-reveal="">
            Profile
          </h2>
          <div data-fn-reveal="">
            <p className="pg-lede">{INTRO[1]}</p>
            <p className="pg-body">{INTRO[2]}</p>
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-what">
          <h2 id="cv-what" className="pg-cv-label" data-fn-reveal="">
            What I do
          </h2>
          <div data-fn-reveal="">
            <ul className="pg-chips">
              {WHAT_I_DO.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pg-body">{RANGE}</p>
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-work">
          <h2 id="cv-work" className="pg-cv-label" data-fn-reveal="">
            Selected work
          </h2>
          <ul className="pg-cv-work">
            {CASE_STUDIES.map((study) => (
              <li key={study.slug} data-fn-reveal="">
                <h3>
                  <Link href={workUrl(study)}>{study.name}</Link>
                </h3>
                <p className="pg-body">{study.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-experience">
          <h2 id="cv-experience" className="pg-cv-label" data-fn-reveal="">
            Experience
          </h2>
          <div>
            <ol className="pg-cv-jobs">
              {EXPERIENCE.map((job) => (
                <li key={`${job.title}-${job.organisation}`} data-fn-reveal="">
                  <h3>
                    {job.title}, <span>{job.organisation}</span>
                  </h3>
                  <p className="pg-cv-dates">
                    {job.client ? `Client: ${job.client} · ` : ""}
                    {jobDates(job)}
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
              {EARLIER}
            </p>
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-skills">
          <h2 id="cv-skills" className="pg-cv-label" data-fn-reveal="">
            Skills and tools
          </h2>
          <dl className="pg-cv-skills">
            {SKILLS.map((skill) => (
              <div key={skill.area} data-fn-reveal="">
                <dt>{skill.area}</dt>
                <dd>{skill.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-education">
          <h2 id="cv-education" className="pg-cv-label" data-fn-reveal="">
            Education
          </h2>
          <ul className="pg-cv-education" data-fn-reveal="">
            {EDUCATION.map((q) => (
              <li key={q.award}>
                <strong>{q.award}</strong>
                <span>{[q.school, q.place, q.year].filter(Boolean).join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="container pg-section pg-cv-closing pg-print-hide" aria-labelledby="cv-closing" data-fn-reveal="">
          <h2 id="cv-closing" className="pg-h2">
            {CLOSING.heading}
          </h2>
          <p className="pg-body">{CLOSING.body}</p>
          <p className="pg-actions">
            <a href={`mailto:${PERSON.email}`} className="btn btn-primary btn-arrow">
              Email {PERSON.email}
            </a>
          </p>
        </section>
      </article>
      <JsonLd data={cvJsonLd()} />
    </PageFrame>
  );
}
