import Link from "next/link";

import { roman } from "@/components/work-parts/roman";
import { SocialIcon } from "@/components/SocialIcon";
import { GITHUB_SPONSORS, isInvolved, isSponsored } from "@/lib/site/sponsor";
import { fillIn } from "@/lib/copy/reader";
import { makeT, type Words } from "@/lib/copy/words";
import { workWithWords, type Filing } from "@/lib/copy/portfolio";
import type { WorkEntry } from "@/lib/site/portfolio";
import { itemUrl, nextAfter, studiesInOrder } from "@/lib/site/reading-order";
import type { WorkShots } from "@/lib/site/shots";
import { CaseStudyTracker } from "./CaseStudyTracker";
import { Paragraphs } from "@/components/work-parts/Paragraphs";
import { NextStudy, OnwardWords, SlipRow, StudyCard, StudyShots, VisitLink, visitProps } from "./StudyParts";
import styles from "./CaseStudy.module.css";

type CaseStudyContentProps = {
  /** Which project, by its id in src/lib/site/projects.ts. */
  id: string;
  /** The study's words: Site Copy slots under `study.` and `book.project.`,
   *  and the Work page's (`portfolio.entry.`, `portfolio.theme.`), for the
   *  work it leads on to (STUDY_SLOTS, src/lib/copy/surfaces.ts). */
  words: Words;
  /** "panel" over the book, or a "page" of its own. */
  surface: "panel" | "page";
  /** The id the title carries, for the dialog that labels itself with it. */
  titleId?: string;
  /** Every case study's id in the order set in Notion (src/lib/site/book.ts),
   *  which orders them within each chapter of the Work page. */
  sequence?: readonly string[];
  /** The chapter each Work row in Notion files its work under
   *  (src/lib/pages/work-words.ts). With `sequence`, the Work page's order
   *  (src/lib/site/reading-order.ts): its place ("II of VI") and what
   *  "Next study" leads on to, which may be other work. */
  filed?: Filing;
  /** The work that is in Notion alone (src/lib/pages/new-rows.ts): it has
   *  its place in the Work page's order, so Next may lead on to it. */
  extra?: readonly WorkEntry[];
  /** The pictures of the work set in Notion (src/lib/site/shots.ts). */
  shots?: WorkShots;
  /** The GitHub Sponsors page (githubSponsorsUrl): where "Sponsor this
   *  project" goes. GITHUB_SPONSORS when not given. */
  sponsorUrl?: string;
  /** Where to get involved with this project (involvedUrl), for the ones
   *  that run on people joining in. */
  involvedUrl?: string;
};

/** The body of a case study. The same content serves the panel and the page. */
export function CaseStudyContent({
  id,
  words,
  surface,
  titleId,
  sequence,
  filed,
  extra,
  shots,
  sponsorUrl = GITHUB_SPONSORS,
  involvedUrl,
}: CaseStudyContentProps) {
  const t = makeT(words);
  // the Work page's order: the studies' numbers count through it, and Next walks it
  const { order } = workWithWords(t, { sequence, shots, filed, extra });
  const projects = studiesInOrder(order);
  const index = projects.findIndex((p) => p.id === id);
  const project = projects[index];
  if (!project) return null;
  const next = nextAfter(order, id);
  const [lead, ...notes] = project.fieldNotes;
  const Title = surface === "page" ? "h1" : "h2";
  const Heading = surface === "page" ? "h2" : "h3";
  const soon = t("study.shot.soon");
  const site = project.site;
  const visit = visitProps(t, site);
  // the arrow is drawn in pencil (CaseStudy.module.css, .next::after)
  const nextStudy = next ? fillIn(t("study.nextStudy"), { name: next.name }) : "";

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
      <VisitLink t={t} site={site} visit={visit} />
      {/* The facts as a library card */}
      <StudyCard name={project.name}>
        <SlipRow term={t("study.kind")}>{project.tagline}</SlipRow>
        <SlipRow term={t("study.year")}>
          <span className="stamp stamp-date stamp-tilt">{project.year}</span>
        </SlipRow>
        <SlipRow term={t("study.role")}>{project.role}</SlipRow>
        <SlipRow term={t("study.stack")}>{project.stack.join(" · ")}</SlipRow>
      </StudyCard>

      <StudyShots shots={project.shots} soon={soon} visit={visit} lead={surface === "page"} />

      <Paragraphs text={project.description} />

      {/* The problem, and under it what she did: one column, read down.
          The proof (a figure and its caption) is the book's alone
          (src/components/folio/FolioPages.tsx). */}
      <div className={styles.block}>
        <Heading className={styles.label}>{t("study.problem")}</Heading>
        <Paragraphs text={project.problem} />
      </div>

      <div className={styles.block}>
        <Heading className={styles.label}>{t("study.did")}</Heading>
        <Paragraphs text={project.approach} />
        <ol>
          {project.decisions.map((decision) => (
            <li key={decision}>{decision}</li>
          ))}
        </ol>
      </div>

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
          <blockquote className={`${styles.quote} sprig-quote`}>{lead}</blockquote>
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
        <VisitLink t={t} site={site} visit={visit} />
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
        {next && (
          <NextStudy href={itemUrl(next)} surface={surface}>
            {nextStudy}
          </NextStudy>
        )}
        {!next && surface === "page" && (
          <Link className={styles.next} href="/#work">
            <OnwardWords>{t("study.back")}</OnwardWords>
          </Link>
        )}
      </div>
    </article>
  );
}
