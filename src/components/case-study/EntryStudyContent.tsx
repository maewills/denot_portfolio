import Link from "next/link";

import { ProductShot } from "@/components/folio/ProductShot";
import { entriesWithWords, themesWithWords, type Filing } from "@/lib/copy/pages";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { entryUrl, type WorkEntry } from "@/lib/site/portfolio";
import type { WorkShots } from "@/lib/site/shots";
import { CaseStudyTracker } from "./CaseStudyTracker";
import { Paragraphs } from "./Paragraphs";
import styles from "./CaseStudy.module.css";

interface EntryStudyContentProps {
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
   *  (src/lib/site/work-words.ts): the kicker, and the reading order. */
  filed?: Filing;
}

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
export function EntryStudyContent({ slug, words, surface, titleId, shots, filed }: EntryStudyContentProps) {
  const t = makeT(words);
  const themes = themesWithWords(t, filed);
  const order = entryOrder(entriesWithWords(t, shots, filed), themes);
  const index = order.findIndex((entry) => entry.slug === slug);
  const entry = order[index];
  if (!entry) return null;
  const next = order[index + 1];
  const chapter = themes.find((theme) => theme.id === entry.theme);
  const Title = surface === "page" ? "h1" : "h2";
  const Heading = surface === "page" ? "h2" : "h3";
  const soon = t("study.shot.soon");
  const site = entry.site;
  const visit = site && {
    href: site.url,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": fillIn(t("study.visit.label"), { site: site.label }),
  };
  const visitWords = site ? `${fillIn(t("study.visit"), { site: site.label })} ↗` : "";
  const nextStudy = next ? `${fillIn(t("study.nextStudy"), { name: next.name })} →` : "";
  const pictures = (
    <>
      <ProductShot shots={entry.shots} soon={soon} device="desktop" sizes="(min-width: 920px) 760px, 90vw" />
      <ProductShot shots={entry.shots} soon={soon} device="phone" sizes="(min-width: 920px) 220px, 28vw" />
    </>
  );

  return (
    <article className={styles.content} data-entry={entry.slug}>
      <CaseStudyTracker project={entry.name} index={index} surface={surface} kind="entry" />
      <p className={styles.kicker}>{chapter ? fillIn(t("study.entry.kicker"), { chapter: chapter.title }) : null}</p>
      <Title id={titleId} className={styles.title}>
        {entry.name}
      </Title>
      <p className={styles.hook}>{entry.tagline}</p>
      {visit && (
        <a className={styles.visit} {...visit}>
          {visitWords}
        </a>
      )}
      {/* The facts as a library card, as a Selected Work study has them */}
      <div className={`pocket ${styles.card}`}>
        <dl className={`slip ${styles.ledger}`}>
          <div className="slip-row">
            <dt>{t("study.kind")}</dt>
            <dd>{entry.kind}</dd>
          </div>
          <div className="slip-row">
            <dt>{t("study.role")}</dt>
            <dd>{entry.role}</dd>
          </div>
          {entry.client ? (
            <div className="slip-row">
              <dt>{t("study.client")}</dt>
              <dd>{entry.client}</dd>
            </div>
          ) : null}
        </dl>
        <div className="pocket-front" aria-hidden="true">
          <div className="pocket-label">
            <p>{entry.name}</p>
          </div>
        </div>
      </div>

      <figure className={styles.figure}>
        {visit ? (
          <a className={styles.shots} {...visit}>
            {pictures}
          </a>
        ) : (
          <div className={styles.shots}>{pictures}</div>
        )}
        {entry.credit ? <figcaption className={styles.credit}>{entry.credit}</figcaption> : null}
      </figure>

      <Paragraphs text={entry.summary} />

      <div className={styles.block}>
        <Heading className={styles.label}>{t("study.did")}</Heading>
        <ul>
          {entry.did.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className={styles.block}>
        <Heading className={styles.label}>{t("study.outcomes")}</Heading>
        <ul>
          {entry.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
      </div>

      <div className={styles.ends}>
        {visit && (
          <a className={styles.visit} {...visit}>
            {visitWords}
          </a>
        )}
        {next && surface === "panel" && (
          // The next study replaces this one, so Back still closes the panel.
          <Link className={styles.next} href={entryUrl(next)} replace scroll={false}>
            {nextStudy}
          </Link>
        )}
        {next && surface === "page" && (
          // A full page load on purpose: a link within the site would open the
          // next study as a panel over this page (src/app/@modal).
          <a className={styles.next} href={entryUrl(next)}>
            {nextStudy}
          </a>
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
