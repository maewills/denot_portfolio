import Link from "next/link";

import { ProductShot } from "@/components/folio/ProductShot";
import { roman } from "@/components/folio/flip-math";
import { workUrl } from "@/data/projects";
import { SocialIcon } from "@/components/SocialIcon";
import { projectsWithWords } from "@/lib/copy/projects";
import { GITHUB_SPONSORS, isInvolved, isSponsored } from "@/lib/site/support";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { projectsById } from "@/lib/site/book";
import type { WorkShots } from "@/lib/site/shots";
import { CaseStudyTracker } from "./CaseStudyTracker";
import { Paragraphs } from "./Paragraphs";
import styles from "./CaseStudy.module.css";

interface CaseStudyContentProps {
  /** Which project, by its id in src/data/projects.ts. */
  id: string;
  /** The study's words: Site Copy slots under `study.` and `book.project.`. */
  words: Words;
  /** "panel" over the book, or a "page" of its own. */
  surface: "panel" | "page";
  /** The id the title carries, for the dialog that labels itself with it. */
  titleId?: string;
  /** Every case study's id in reading order, set in Notion
   *  (src/lib/site/book.ts): its place ("II of VI") and its next study. */
  sequence?: readonly string[];
  /** The pictures of the work set in Notion (src/lib/site/shots.ts). */
  shots?: WorkShots;
  /** The GitHub Sponsors page (githubSponsorsUrl): where "Sponsor this
   *  project" goes. GITHUB_SPONSORS when not given. */
  sponsorUrl?: string;
  /** Where to get involved with this project (involvedUrl), for the ones
   *  that run on people joining in. */
  involvedUrl?: string;
}

/** The body of a case study. The same content serves the panel and the page. */
export function CaseStudyContent({
  id,
  words,
  surface,
  titleId,
  sequence,
  shots,
  sponsorUrl = GITHUB_SPONSORS,
  involvedUrl,
}: CaseStudyContentProps) {
  const t = makeT(words);
  const projects = projectsWithWords(t, projectsById(sequence), shots);
  const index = projects.findIndex((p) => p.id === id);
  const project = projects[index];
  if (!project) return null;
  const next = projects[index + 1];
  const [lead, ...notes] = project.fieldNotes;
  const Title = surface === "page" ? "h1" : "h2";
  const Heading = surface === "page" ? "h2" : "h3";
  const soon = t("study.shot.soon");
  const site = project.site;
  const visit = site && {
    href: site.url,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": fillIn(t("study.visit.label"), { site: site.label }),
  };
  const visitWords = site
    ? `${fillIn(t("study.visit"), { site: site.label })} ↗`
    : "";
  const nextStudy = next
    ? `${fillIn(t("study.nextStudy"), { name: next.name })} →`
    : "";

  return (
    <article className={styles.content}>
      <CaseStudyTracker
        project={project.name}
        index={index}
        surface={surface}
      />
      <p className={styles.kicker}>
        {fillIn(t("study.kicker"), {
          n: roman(index + 1),
          count: roman(projects.length),
        })}
      </p>
      <Title id={titleId} className={styles.title}>
        {project.name}
      </Title>
      <p className={styles.hook}>{project.hook}</p>
      {visit && (
        <a className={styles.visit} {...visit}>
          {visitWords}
        </a>
      )}
      {/* The facts as a library card: a date-due slip in its pocket (globals.css, "Ex Libris ornaments") */}
      <div className={`pocket ${styles.card}`}>
        <dl className={`slip ${styles.ledger}`}>
          <div className="slip-row">
            <dt>{t("study.kind")}</dt>
            <dd>{project.tagline}</dd>
          </div>
          <div className="slip-row">
            <dt>{t("study.year")}</dt>
            <dd>
              <span className="stamp stamp-date stamp-tilt">{project.year}</span>
            </dd>
          </div>
          <div className="slip-row">
            <dt>{t("study.role")}</dt>
            <dd>{project.role}</dd>
          </div>
          <div className="slip-row">
            <dt>{t("study.stack")}</dt>
            <dd>{project.stack.join(" · ")}</dd>
          </div>
        </dl>
        <div className="pocket-front" aria-hidden="true">
          <div className="pocket-label">
            <p>{project.name}</p>
          </div>
        </div>
      </div>

      {visit ? (
        <a className={styles.shots} {...visit}>
          <ProductShot shots={project.shots} soon={soon}
            device="desktop"
            sizes="(min-width: 920px) 760px, 90vw"
          />
          <ProductShot shots={project.shots} soon={soon}
            device="phone"
            sizes="(min-width: 920px) 220px, 28vw"
          />
        </a>
      ) : (
        <div className={styles.shots}>
          <ProductShot shots={project.shots} soon={soon}
            device="desktop"
            sizes="(min-width: 920px) 760px, 90vw"
          />
          <ProductShot shots={project.shots} soon={soon}
            device="phone"
            sizes="(min-width: 920px) 220px, 28vw"
          />
        </div>
      )}

      <Paragraphs text={project.description} />

      <div className={styles.columns}>
        <div>
          <Heading className={styles.label}>{t("study.problem")}</Heading>
          <Paragraphs text={project.problem} />
        </div>
        <div>
          <Heading className={styles.label}>{t("study.did")}</Heading>
          <Paragraphs text={project.approach} />
          <ol>
            {project.decisions.map((decision) => (
              <li key={decision}>{decision}</li>
            ))}
          </ol>
        </div>
      </div>

      {(project.proof.figure || project.proof.caption) && (
        <div className={styles.proof}>
          {project.proof.figure && <b>{project.proof.figure}</b>}
          {project.proof.caption && <p>{project.proof.caption}</p>}
        </div>
      )}

      <div className={styles.block}>
        <Heading className={styles.label}>{t("study.outcomes")}</Heading>
        <ul>
          {project.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
      </div>

      {lead && (
        <div className={styles.block}>
          <Heading className={styles.label}>{t("study.notes")}</Heading>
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
        <Heading className={styles.label}>{t("study.next")}</Heading>
        <Paragraphs text={project.next} />
      </div>

      <div className={styles.ends}>
        {visit && (
          <a className={styles.visit} {...visit}>
            {visitWords}
          </a>
        )}
        {isSponsored(project.id) && (
          // Straight to GitHub Sponsors, the mark it wears
          <a
            className={styles.sponsor}
            href={sponsorUrl}
            target="_blank"
            rel="noopener"
            aria-label={t("study.sponsor.label")}
            data-support="githubsponsors"
            data-support-project={project.id}
          >
            <SocialIcon name="githubsponsors" />
            {t("study.sponsor")} ↗
          </a>
        )}
        {involvedUrl && isInvolved(project.id) && (
          // A project that runs on people joining in: its own page for it
          <a
            className={styles.sponsor}
            href={involvedUrl}
            target="_blank"
            rel="noopener"
            aria-label={fillIn(t("support.ui.newTab"), { label: t(`support.involved.${project.id}`) })}
            data-support="involved"
            data-support-project={project.id}
          >
            {t(`support.involved.${project.id}`)} ↗
          </a>
        )}
        {next && surface === "panel" && (
          // The next study replaces this one, so Back still closes the panel.
          <Link
            className={styles.next}
            href={workUrl(next)}
            replace
            scroll={false}
          >
            {nextStudy}
          </Link>
        )}
        {next && surface === "page" && (
          // A full page load on purpose: a link within the site would open the
          // next study as a panel over this page (src/app/@modal).
          <a className={styles.next} href={workUrl(next)}>
            {nextStudy}
          </a>
        )}
        {!next && surface === "page" && (
          <Link className={styles.next} href="/#work">
            {t("study.back")}
          </Link>
        )}
      </div>
    </article>
  );
}
