import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/PageFrame";
import { WorkCard } from "@/components/WorkCard";
import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { ABOUT_PATH, CV_PATH, PERSON } from "@/lib/site/person";
import { studiesIn, THEMES, WORK_PATH, workIndexJsonLd } from "@/lib/site/work";

const TITLE = `Work — ${PERSON.name}, ${PERSON.jobTitle}`;
const DESCRIPTION = `Selected work by ${PERSON.name}: learning journeys at scale, zero-to-one products, small worlds to play in, and design for public events.`;

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: WORK_PATH });

/** Things to play with rather than read about, all on this site. */
const EXPERIMENTS = [
  { href: "/#work", name: "The book", note: "A page-turning book of case studies, on the home page." },
  { href: "/#experience-design", name: "Before / after", note: "A draggable slider between two moods of one page." },
  { href: "/field-notes", name: "Field Notes", note: "A blog written in Notion and drawn in the site's own style." },
];

export default function WorkPage() {
  return (
    <PageFrame location="work">
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          ✦ Selected Work ✦
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          Work
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          Digital experiences people can move through, by <Link href={ABOUT_PATH}>{PERSON.name}</Link>.
        </p>
        <nav className="pg-jump" aria-label="Themes" data-fn-reveal="">
          {THEMES.map((theme) => (
            <a key={theme.id} href={`#${theme.id}`}>
              {theme.title}
            </a>
          ))}
          <Link href={CV_PATH}>CV</Link>
        </nav>
      </header>

      {THEMES.map((theme) => (
        <section key={theme.id} className="container pg-section" aria-labelledby={theme.id}>
          <div className="pg-theme-head" data-fn-reveal="">
            <h2 id={theme.id} className="pg-h2">
              {theme.title}
            </h2>
            <p className="pg-body">{theme.intro}</p>
          </div>
          <div className="pg-cards">
            {studiesIn(theme.id).map((study) => (
              <WorkCard key={study.slug} study={study} />
            ))}
          </div>
        </section>
      ))}

      <section className="container pg-section" aria-labelledby="experiments">
        <div className="pg-theme-head" data-fn-reveal="">
          <h2 id="experiments" className="pg-h2">
            Interactions on this site
          </h2>
          <p className="pg-body">This site is a piece of work too. Three parts of it worth a moment:</p>
        </div>
        <ul className="pg-list" data-fn-reveal="">
          {EXPERIMENTS.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                <span className="pg-list-name">{item.name}</span>
                <span className="pg-list-note">{item.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <JsonLd data={workIndexJsonLd()} />
    </PageFrame>
  );
}
