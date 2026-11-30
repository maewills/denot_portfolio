import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FollowBlock } from "@/components/FollowBlock";
import { PageFrame } from "@/components/PageFrame";
import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { ABOUT_PATH, PERSON } from "@/lib/site/person";
import {
  CASE_STUDIES,
  caseStudy,
  caseStudyJsonLd,
  neighbours,
  pageTitle,
  summaryLine,
  themeOf,
  WORK_PATH,
  workUrl,
} from "@/lib/site/work";

type Props = { params: Promise<{ slug: string }> };

/** Only the case studies there are: any other address is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return CASE_STUDIES.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = caseStudy((await params).slug);
  if (!study) return {};
  const title = pageTitle(study);
  const description = summaryLine(study);
  return pageMeta({ title, description, path: workUrl(study), type: "article" });
}

export default async function CaseStudyPage({ params }: Props) {
  const study = caseStudy((await params).slug);
  if (!study) notFound();
  const { previous, next } = neighbours(study.slug)!;
  const theme = themeOf(study);
  return (
    <PageFrame location="case_study">
      <article>
        <header className="container pg-header">
          <Link href={`${WORK_PATH}#${theme.id}`} className="fn-back" data-fn-reveal="">
            ← {theme.title}
          </Link>
          <div className="pg-hero pg-hero-portrait">
            <div>
              <p className="section-label" data-fn-reveal="">
                {study.kind}
              </p>
              <h1 className="text-display fn-title" data-fn-reveal="">
                {study.name}
              </h1>
              <p className="fn-intro" data-fn-reveal="">
                {study.tagline}
              </p>
            </div>
            <Image className="pg-study-art" src={study.image} alt="" width={320} height={320} priority data-fn-reveal="" />
          </div>
          <dl className="pg-meta" data-fn-reveal="">
            <div>
              <dt>Role</dt>
              <dd>{study.role}</dd>
            </div>
            {study.client ? (
              <div>
                <dt>Client</dt>
                <dd>{study.client}</dd>
              </div>
            ) : null}
            {study.year ? (
              <div>
                <dt>Year</dt>
                <dd>{study.year}</dd>
              </div>
            ) : null}
            <div>
              <dt>By</dt>
              <dd>
                <Link href={ABOUT_PATH}>{PERSON.name}</Link>
              </dd>
            </div>
          </dl>
        </header>

        <div className="container pg-section pg-study">
          <p className="pg-lede" data-fn-reveal="">
            {study.summary}
          </p>

          {study.media?.length ? (
            <div className="pg-media">
              {study.media.map((item) => (
                <figure key={item.src} data-fn-reveal="">
                  <Image src={item.src} alt={item.alt} width={item.width} height={item.height} sizes="(min-width: 900px) 46rem, 92vw" />
                  <figcaption>{item.caption}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          {study.brief ? (
            <section data-fn-reveal="">
              <h2 className="pg-h2">The brief</h2>
              <p className="pg-body">{study.brief}</p>
            </section>
          ) : null}

          <section data-fn-reveal="">
            <h2 className="pg-h2">What I did</h2>
            <ul className="pg-chips">
              {study.did.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          {study.story?.map((part) => (
            <section key={part.heading} data-fn-reveal="">
              <h2 className="pg-h2">{part.heading}</h2>
              {part.body.map((paragraph) => (
                <p key={paragraph} className="pg-body">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <section data-fn-reveal="">
            <h2 className="pg-h2">What came of it</h2>
            <ul className="pg-outcomes">
              {study.outcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </section>

          <p className="pg-actions" data-fn-reveal="">
            {study.link ? (
              <a href={study.link.href} className="btn btn-primary btn-arrow" target="_blank" rel="noopener">
                {study.link.label}
              </a>
            ) : null}
            <a href={`mailto:${PERSON.email}`} className="btn btn-secondary btn-arrow">
              Talk about a project
            </a>
          </p>
        </div>
      </article>

      <nav className="container pg-pager" aria-label="More work">
        <Link href={workUrl(previous)} rel="prev">
          <span className="pg-list-note">Previous</span>
          <span className="pg-list-name">← {previous.name}</span>
        </Link>
        <Link href={workUrl(next)} rel="next">
          <span className="pg-list-note">Next</span>
          <span className="pg-list-name">{next.name} →</span>
        </Link>
      </nav>

      <div className="container pg-section">
        <FollowBlock />
      </div>
      <JsonLd data={caseStudyJsonLd(study)} />
    </PageFrame>
  );
}
