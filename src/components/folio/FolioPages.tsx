import Image from "next/image";
import Link from "next/link";
import { useId } from "react";

import { illustrationFor } from "@/lib/site/illustrations";
import { useSeason } from "@/lib/season/store";
import { workUrl } from "@/lib/site/projects";
import { fillIn } from "@/lib/copy/reader";
import { type T } from "@/lib/copy/words";
import type { Project } from "@/lib/site/project-types";
import { roman } from "@/components/work-parts/roman";
import { Paragraphs } from "@/components/work-parts/Paragraphs";
import { ProductShot } from "@/components/work-parts/ProductShot";
import styles from "./Folio.module.css";

export type PageProps = {
  project: Project;
  /** Position in the book, from 0. */
  index: number;
  count: number;
  /** The book's words (Site Copy slots under `book.`). */
  t: T;
  /** The work after this one, named at the foot of the page. */
  next?: Project;
  /**
   * False for the copies drawn on a turning page: they are pictures of the
   * page, so their link and button are plain text and their images load at once.
   */
  interactive?: boolean;
  onNext?: () => void;
};

const plate = (t: T, index: number, count: number) => fillIn(t("book.plate"), { n: roman(index + 1), count: roman(count) });

function Mascot({ project, eager }: { project: Project; eager: boolean }) {
  // dressed for the season when an approved outfit exists (src/lib/site/illustrations.ts)
  const art = illustrationFor(project, useSeason());
  return (
    <Image
      className={styles.mascot}
      src={art.src}
      width={art.width}
      height={art.height}
      alt=""
      sizes="(min-width: 900px) 22vw, 48vw"
      loading={eager ? "eager" : "lazy"}
      draggable={false}
    />
  );
}

/** Desktop and phone shots with the project's character standing in front. */
function Stagebox({ project, eager, t }: { project: Project; eager: boolean; t: T }) {
  const soon = t("book.shot.soon");
  return (
    <div className={styles.stagebox}>
      <ProductShot shots={project.shots} device="desktop" eager={eager} soon={soon} />
      <ProductShot shots={project.shots} device="phone" eager={eager} soon={soon} />
      <Mascot project={project} eager={eager} />
    </div>
  );
}

/**
 * The way out to the live work. On a turning page's copy it is plain text,
 * like every other control there.
 */
function Visit({ project, interactive, t }: Pick<PageProps, "project" | "interactive" | "t">) {
  if (!project.site) return null;
  // the arrow is drawn in pencil (Folio.module.css, .visit::after)
  const words = fillIn(t("book.visit"), { site: project.site.label });
  return interactive ? (
    <a
      className={styles.visit}
      href={project.site.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={fillIn(t("book.visit.label"), { site: project.site.label })}
    >
      {words}
    </a>
  ) : (
    <span className={styles.visit}>{words}</span>
  );
}

/**
 * The foot of a page: the way into the case study, and the way on to the
 * next work. Each is named by its own visible words alone, so a voice
 * command for what is on the screen finds it (WCAG 2.5.3); the case study
 * link is described by the work's name (`named`, the page's heading), and
 * the next work's name is part of its button.
 */
function Foot({ project, next, interactive, onNext, t, named }: Pick<PageProps, "project" | "next" | "interactive" | "onNext" | "t"> & { named: string }) {
  return (
    <div className={styles.foot}>
      {interactive ? (
        <Link className={styles.read} href={workUrl(project)} scroll={false} aria-describedby={named}>
          {t("book.read")}
        </Link>
      ) : (
        <span className={styles.read}>{t("book.read")}</span>
      )}
      {/* The space parts "Next" from the name for a screen reader; on the
          page they are stacked, and it takes no room. */}
      {next && interactive ? (
        <button type="button" className={styles.catch} onClick={onNext}>
          <small>{t("book.catch.next")}</small> {next.name}
        </button>
      ) : (
        <span className={`${styles.catch} ${styles.catchEnd}`}>
          <small>{next ? t("book.catch.next") : t("book.catch.end")}</small> {next ? next.name : t("book.catch.finis")}
        </span>
      )}
    </div>
  );
}

/** Left page of a spread: the product, presented by its character. */
export function ShotPage({ project, index, count, t, interactive = true }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.verso}`}>
      <div className={styles.pad}>
        <p className={styles.eyebrow}>{plate(t, index, count)}</p>
        <Stagebox project={project} eager={!interactive} t={t} />
        <div className={styles.under}>
          <Visit project={project} interactive={interactive} t={t} />
          <p className={styles.cap}>
            {/* A caption names the screen shown; with none to show yet, it names the work alone. */}
            {fillIn(t(project.shots ? "book.figure" : "book.figure.soon"), { n: roman(index + 1), name: project.name, caption: project.shotCaption })}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Right page of a spread: what it is, why it exists, and one proof. */
export function StoryPage({ project, index, next, t, interactive = true, onNext }: PageProps) {
  const named = useId();
  return (
    <div className={`${styles.page} ${styles.recto}`}>
      <div className={`${styles.pad} ${styles.spread}`}>
        <p className={styles.running}>
          <span>{t("book.running")}</span>
          <span>{roman(index + 1)}</span>
        </p>
        <div>
          <h3 id={named} className={styles.name}>
            {project.name}
          </h3>
          <p className={styles.meta}>{`${project.tagline} · ${project.year} · ${project.role}`}</p>
        </div>
        <p className={styles.hook}>{project.hook}</p>
        <div>
          <p className={styles.lbl}>{t("book.problem.label")}</p>
          <Paragraphs className={styles.body} text={project.problem} />
        </div>
        {(project.proof.figure || project.proof.caption) && (
          <div className={styles.proof}>
            {project.proof.figure && <b>{project.proof.figure}</b>}
            {project.proof.caption && <span>{project.proof.caption}</span>}
          </div>
        )}
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} t={t} named={named} />
      </div>
    </div>
  );
}

/** The whole work on one page, for phones. */
export function PhonePage({ project, index, count, next, t, interactive = true, onNext }: PageProps) {
  const named = useId();
  return (
    <div className={`${styles.page} ${styles.single}`}>
      <div className={styles.pad}>
        <p className={styles.running}>
          <span>{plate(t, index, count)}</span>
          <span>{project.year}</span>
        </p>
        <Stagebox project={project} eager={!interactive} t={t} />
        <div>
          <h3 id={named} className={styles.name}>
            {project.name}
          </h3>
          <p className={styles.hook}>{project.hook}</p>
          <Visit project={project} interactive={interactive} t={t} />
        </div>
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} t={t} named={named} />
      </div>
    </div>
  );
}

/** The back of a phone page, which has nothing printed on it. */
export function BlankPage() {
  return <div className={`${styles.page} ${styles.blank}`} />;
}
