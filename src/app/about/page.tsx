import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { FollowBlock } from "@/components/FollowBlock";
import { PageFrame } from "@/components/PageFrame";
import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { INTRO } from "@/lib/site/cv";
import {
  ABOUT_PATH,
  ART_PATH,
  CV_PATH,
  FACTS_UPDATED,
  PERSON,
  PROFILES,
  profilePageJsonLd,
  QUESTIONS,
} from "@/lib/site/person";
import { BOOK_STUDIES, WORK_PATH, workUrl } from "@/lib/site/work";

const TITLE = `${PERSON.name} — Founder, Builder, Designer & Artist`;

export const metadata: Metadata = pageMeta({ title: TITLE, description: PERSON.description, path: ABOUT_PATH, type: "profile" });

/** The four words, each with what stands behind it. */
const FACETS: { role: string; heading: string; body: React.ReactNode[] }[] = [
  {
    role: "Founder",
    heading: "Denot, Starboard and The Dead Good Club",
    body: [
      <>
        Megan founded <strong>Denot</strong>, her one-person London studio, under the motto “AppCraft for the Strange”.
      </>,
      <>
        She is founder and product designer of <Link href="/work/starboard">Starboard</Link>, a vision-board and ritual
        app, and founder and director of <Link href="/work/the-dead-good-club">The Dead Good Club CIC</Link>, which
        explores AI ethics, media literacy and attention health.
      </>,
    ],
  },
  {
    role: "Builder",
    heading: "From first framing to shipped product",
    body: [
      <>
        She designs, builds and ships her own work in Next.js, React and TypeScript, for iOS, Android and the web.
        Starboard went from idea to launch in six months, made by her alone.
      </>,
      <>
        She builds with AI as part of the process, through agentic workflows with a human in the loop, and cares most
        about what happens after the demo: adoption, quality and maintenance.
      </>,
    ],
  },
  {
    role: "Designer",
    heading: "Product, UX and web design",
    body: [
      <>
        From 2021 to 2026 she was Digital Experience Designer and Enablement Lead at Quadmark, working for Google
        across Waymo, Chromebook, Made by Google and Google Retail Training.
      </>,
      <>
        Before that she spent ten years as a digital product designer and transformation lead, with organisations
        including Mastercard, Unilever, Coca-Cola, Diageo and PwC. Her full history is on her <Link href={CV_PATH}>CV</Link>.
      </>,
    ],
  },
  {
    role: "Artist",
    heading: "Dance, image-making and world-building",
    body: [
      <>
        Megan trained as a dancer, with a BFA in Dance from Cornish College of the Arts in Seattle, and worked as a
        ballet dancer, dance teacher and assistant director of a modern dance company.
      </>,
      <>
        Today her art is in the worlds she makes: the drawings on this site, a work of historical nautical fiction, and
        World Zombie Day: London. See <Link href={ART_PATH}>her art</Link>.
      </>,
    ],
  },
];

const FACTS: { term: string; detail: React.ReactNode }[] = [
  { term: "Full name", detail: PERSON.name },
  { term: "Also known as", detail: PERSON.alternateNames.join(", ") },
  { term: "Handle", detail: `${PERSON.handle} on LinkedIn, Threads and Bluesky` },
  { term: "Based in", detail: "London, United Kingdom" },
  { term: "Work", detail: PERSON.jobTitle },
  { term: "Founder of", detail: "Denot, Starboard, The Dead Good Club CIC" },
  { term: "Contact", detail: <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a> },
];

const updated = new Date(`${FACTS_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function AboutPage() {
  return (
    <PageFrame location="about">
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          ✦ About ✦
        </p>
        <div className={PERSON.image ? "pg-hero pg-hero-portrait" : "pg-hero"}>
          <div>
            <h1 className="text-display fn-title" data-fn-reveal="">
              {PERSON.name}
            </h1>
            <p className="pg-roles" data-fn-reveal="">
              {PERSON.roles.map((role) => (
                <span key={role}>{role}</span>
              ))}
            </p>
            <p className="fn-intro" data-fn-reveal="">
              {PERSON.tagline}
            </p>
          </div>
          {PERSON.image ? (
            <Image
              className="pg-portrait"
              src={PERSON.image}
              alt={`${PERSON.name}, product designer and founder of Denot`}
              width={480}
              height={480}
              priority
              data-fn-reveal=""
            />
          ) : null}
        </div>
      </header>

      <section className="container pg-section pg-bio" aria-labelledby="bio">
        <div>
          <h2 id="bio" className="pg-h2" data-fn-reveal="">
            In short
          </h2>
          <p className="pg-lede" data-fn-reveal="">
            {PERSON.description}
          </p>
          <blockquote className="pg-quote" data-fn-reveal="">
            {INTRO.slice(1).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <footer>In her words</footer>
          </blockquote>
          <p className="pg-actions" data-fn-reveal="">
            <Link href={WORK_PATH} className="btn btn-primary">
              See the work
            </Link>
            <Link href={CV_PATH} className="btn btn-secondary">
              Read the CV
            </Link>
            <a href={`mailto:${PERSON.email}`} className="btn btn-secondary btn-arrow">
              Say hello
            </a>
          </p>
        </div>
        <dl className="pg-facts" data-fn-reveal="">
          {FACTS.map((fact) => (
            <div key={fact.term}>
              <dt>{fact.term}</dt>
              <dd>{fact.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="container pg-section">
        <FollowBlock />
      </div>

      <section className="container pg-section" aria-label="Founder, builder, designer, artist">
        <div className="pg-facets">
          {FACETS.map((facet, i) => (
            <article key={facet.role} className="pg-facet" data-fn-reveal="">
              <p className="pg-facet-no" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h2 className="pg-facet-role">{facet.role}</h2>
              <h3 className="pg-facet-heading">{facet.heading}</h3>
              {facet.body.map((paragraph, n) => (
                <p key={n} className="pg-body">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section className="container pg-section" aria-labelledby="selected-work">
        <h2 id="selected-work" className="pg-h2" data-fn-reveal="">
          Selected work
        </h2>
        <ul className="pg-list" data-fn-reveal="">
          {BOOK_STUDIES.map((study) => (
            <li key={study.slug}>
              <Link href={workUrl(study)}>
                <span className="pg-list-name">{study.name}</span>
                <span className="pg-list-note">{study.tagline}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={WORK_PATH}>
              <span className="pg-list-name">All work →</span>
              <span className="pg-list-note">Nine projects, by theme</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="container pg-section" aria-labelledby="questions">
        <h2 id="questions" className="pg-h2" data-fn-reveal="">
          Questions
        </h2>
        <dl className="pg-questions">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q} data-fn-reveal="">
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container pg-section" aria-labelledby="elsewhere">
        <h2 id="elsewhere" className="pg-h2" data-fn-reveal="">
          Elsewhere
        </h2>
        <ul className="pg-list" data-fn-reveal="">
          {PROFILES.map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} rel="me noopener" target="_blank" data-social={profile.id}>
                <span className="pg-list-name">{profile.label}</span>
                <span className="pg-list-note">
                  {profile.handle} · {profile.note}
                </span>
              </a>
            </li>
          ))}
          <li>
            <Link href="/field-notes">
              <span className="pg-list-name">Field Notes</span>
              <span className="pg-list-note">Her writing, on this site</span>
            </Link>
          </li>
        </ul>
        <p className="pg-updated" data-fn-reveal="">
          Last updated <time dateTime={FACTS_UPDATED}>{updated}</time>
        </p>
      </section>
      <JsonLd data={profilePageJsonLd()} />
    </PageFrame>
  );
}
