import Link from "next/link";

import { ProductShot } from "@/components/folio/ProductShot";
import { roman } from "@/components/folio/flip-math";
import { projects, workUrl } from "@/data/projects";
import type { Project } from "@/types";
import { CaseStudyTracker } from "./CaseStudyTracker";
import styles from "./CaseStudy.module.css";

interface CaseStudyContentProps {
  project: Project;
  /** "panel" over the book, or a "page" of its own. */
  surface: "panel" | "page";
  /** The id the title carries, for the dialog that labels itself with it. */
  titleId?: string;
}

/** The body of a case study. The same content serves the panel and the page. */
export function CaseStudyContent({ project, surface, titleId }: CaseStudyContentProps) {
  const index = projects.findIndex((p) => p.id === project.id);
  const next = projects[index + 1];
  const [lead, ...notes] = project.fieldNotes;
  const Title = surface === "page" ? "h1" : "h2";
  const Heading = surface === "page" ? "h2" : "h3";

  return (
    <article className={styles.content}>
      <CaseStudyTracker project={project.name} index={index} surface={surface} />
      <p className={styles.kicker}>
        Case study {roman(index + 1)} of {roman(projects.length)}
      </p>
      <Title id={titleId} className={styles.title}>
        {project.name}
      </Title>
      <p className={styles.hook}>{project.hook}</p>
      <dl className={styles.ledger}>
        <div>
          <dt>Kind</dt>
          <dd>{project.tagline}</dd>
        </div>
        <div>
          <dt>Year</dt>
          <dd>{project.year}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{project.role}</dd>
        </div>
        <div>
          <dt>Built with</dt>
          <dd>{project.stack.join(" · ")}</dd>
        </div>
      </dl>

      <div className={styles.shots}>
        <ProductShot project={project} device="desktop" sizes="(min-width: 920px) 760px, 90vw" />
        <ProductShot project={project} device="phone" sizes="(min-width: 920px) 220px, 28vw" />
      </div>

      <p>{project.description}</p>

      <div className={styles.columns}>
        <div>
          <Heading className={styles.label}>The problem</Heading>
          <p>{project.problem}</p>
        </div>
        <div>
          <Heading className={styles.label}>What I did</Heading>
          <p>{project.approach}</p>
          <ol>
            {project.decisions.map((decision) => (
              <li key={decision}>{decision}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className={styles.proof}>
        <b>{project.proof.figure}</b>
        <p>{project.proof.caption}</p>
      </div>

      <div className={styles.block}>
        <Heading className={styles.label}>What came of it</Heading>
        <ul>
          {project.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
      </div>

      {lead && (
        <div className={styles.block}>
          <Heading className={styles.label}>Field notes</Heading>
          <blockquote className={styles.quote}>{lead}</blockquote>
          {notes.length > 0 && (
            <ul>
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={styles.block}>
        <Heading className={styles.label}>What I&rsquo;d do next</Heading>
        <p>{project.next}</p>
      </div>

      {next && surface === "panel" && (
        // The next study replaces this one, so Back still closes the panel.
        <Link className={styles.next} href={workUrl(next)} replace scroll={false}>
          Next study: {next.name} &rarr;
        </Link>
      )}
      {next && surface === "page" && (
        // A full page load on purpose: a link within the site would open the
        // next study as a panel over this page (src/app/@modal).
        <a className={styles.next} href={workUrl(next)}>
          Next study: {next.name} &rarr;
        </a>
      )}
      {!next && (
        surface === "page" && (
          <Link className={styles.next} href="/#work">
            Back to all work
          </Link>
        )
      )}
    </article>
  );
}
