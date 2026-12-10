import Link from "next/link";

import { entriesWithWords, themesWithWords, type Filing } from "@/lib/copy/portfolio";
import { fillIn } from "@/lib/copy/reader";
import { makeT, type Words } from "@/lib/copy/words";
import { entryUrl, type WorkEntry } from "@/lib/site/portfolio";
import type { WorkShots } from "@/lib/site/shots";
import { CaseStudyTracker } from "./CaseStudyTracker";
import { Paragraphs } from "@/components/work-parts/Paragraphs";
import { NextStudy, SlipRow, StudyCard, StudyShots, VisitLink, visitProps } from "./StudyParts";
import styles from "./CaseStudy.module.css";

type EntryStudyContentProps = {
  /** Which piece of work, by its slug in ENTRIES (src/lib/site/portfolio.ts). */
  slug: string;
  /** Its words: Site Copy slots under `study.`, `portfolio.entry.` and
   *  `portfolio.theme.` (ENTRY_STUDY_SLOTS, src/lib/copy/surfaces.ts). */
  words: Words;
  /** "panel" over the page it was opened from, or a "page" of its own. */
  surface: "panel" | "page";
  /** The id the title carries, for the dialog that labels itself with it. */
  titleId?: string;
  /** The pictures of the work set in Notion (src/lib/site/shots.ts). */
  shots?: WorkShots;
  /** The chapter each Work row in Notion files its work under
   *  (src/lib/pages/work-words.ts): the kicker, and the reading order. */
  filed?: Filing;
  /** The work that is in Notion alone (src/lib/pages/new-rows.ts): this one
   *  may be among it, and so may the next. */
  extra?: readonly WorkEntry[];
};

/**
 * The work in the order the Work page shows it: chapter by chapter, in the
 * chapters' order. A case study's "Next" follows it.
 */
export function entryOrder(entries: WorkEntry[], themes: { id: string }[]): WorkEntry[] {
  return themes.flatMap((theme) => entries.filter((entry) => entry.theme === theme.id));
}

/**
 * The case study of a piece of work outside the Selected Work book: what it
 * is, the facts, its pictures, what she did and what came of it. Shorter than
 * a Selected Work study (CaseStudyContent), and made only of what is known:
 * no figures for client work, nothing invented to fill a section.
 */
export function EntryStudyContent({ slug, words, surface, titleId, shots, filed, extra }: EntryStudyContentProps) {
  const t = makeT(words);
  const themes = themesWithWords(t, filed);
  const order = entryOrder(entriesWithWords(t, { shots, filed, extra }), themes);
  const index = order.findIndex((entry) => entry.slug === slug);
  const entry = order[index];
  if (!entry) return null;
  const next = order[index + 1];
  const chapter = themes.find((theme) => theme.id === entry.theme);
  const Title = surface === "page" ? "h1" : "h2";
  const Heading = surface === "page" ? "h2" : "h3";
  const soon = t("study.shot.soon");
  const site = entry.site;
  const visit = visitProps(t, site);
  const nextStudy = next ? `${fillIn(t("study.nextStudy"), { name: next.name })} →` : "";

  return (
    <article className={styles.content} data-entry={entry.slug}>
      <CaseStudyTracker project={entry.name} index={index} surface={surface} kind="entry" />
      <p className={styles.kicker}>{chapter ? fillIn(t("study.entry.kicker"), { chapter: chapter.title }) : null}</p>
      <Title id={titleId} className={styles.title}>
        {entry.name}
      </Title>
      <p className={styles.hook}>{entry.tagline}</p>
      <VisitLink t={t} site={site} visit={visit} />
      {/* The facts as a library card, as a Selected Work study has them */}
      <StudyCard name={entry.name}>
        {entry.kind ? <SlipRow term={t("study.kind")}>{entry.kind}</SlipRow> : null}
        {entry.role ? <SlipRow term={t("study.role")}>{entry.role}</SlipRow> : null}
        {entry.client ? <SlipRow term={t("study.client")}>{entry.client}</SlipRow> : null}
      </StudyCard>

      <figure className={styles.figure}>
        <StudyShots shots={entry.shots} soon={soon} visit={visit} />
        {entry.credit ? <figcaption className={styles.credit}>{entry.credit}</figcaption> : null}
      </figure>

      {entry.summary ? <Paragraphs text={entry.summary} /> : null}

      {/* a part with nothing in it (new work whose row's page does not have it yet) is left out */}
      {entry.did.length ? (
        <div className={styles.block}>
          <Heading className={styles.label}>{t("study.did")}</Heading>
          <ul>
            {entry.did.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {entry.outcomes.length ? (
        <div className={styles.block}>
          <Heading className={styles.label}>{t("study.outcomes")}</Heading>
          <ul>
            {entry.outcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className={styles.ends}>
        <VisitLink t={t} site={site} visit={visit} />
        {next && (
          <NextStudy href={entryUrl(next)} surface={surface}>
            {nextStudy}
          </NextStudy>
        )}
        {!next && surface === "page" && (
          <Link className={styles.next} href={`/work#${entry.slug}`}>
            {t("study.back")}
          </Link>
        )}
      </div>
    </article>
  );
}
