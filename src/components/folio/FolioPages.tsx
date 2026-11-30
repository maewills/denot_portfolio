import Image from "next/image";
import Link from "next/link";

import { illustrationFor } from "@/data/illustrations";
import { workUrl } from "@/data/projects";
import { fillIn, type T } from "@/lib/copy/words";
import type { Project } from "@/types";
import { roman } from "./flip-math";
import { ProductShot } from "./ProductShot";
import styles from "./Folio.module.css";

export interface PageProps {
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
}

const plate = (t: T, index: number, count: number) => fillIn(t("book.plate"), { n: roman(index + 1), count: roman(count) });

function Mascot({ project, eager }: { project: Project; eager: boolean }) {
  const art = illustrationFor(project);
  if (!art) return null;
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
function Stagebox({ project, eager }: { project: Project; eager: boolean }) {
  return (
    <div className={styles.stagebox}>
      <ProductShot project={project} device="desktop" eager={eager} />
      <ProductShot project={project} device="phone" eager={eager} />
      <Mascot project={project} eager={eager} />
    </div>
  );
}

function Foot({ project, next, interactive, onNext, t }: Pick<PageProps, "project" | "next" | "interactive" | "onNext" | "t">) {
  return (
    <div className={styles.foot}>
      {interactive ? (
        <Link className={styles.read} href={workUrl(project)} scroll={false} aria-label={fillIn(t("book.read.label"), { name: project.name })}>
          {t("book.read")}
        </Link>
      ) : (
        <span className={styles.read}>{t("book.read")}</span>
      )}
      {next && interactive ? (
        <button type="button" className={styles.catch} onClick={onNext} aria-label={fillIn(t("book.catch.label"), { name: next.name })}>
          <small>{t("book.catch.next")}</small>
          {next.name}
        </button>
      ) : (
        <span className={`${styles.catch} ${styles.catchEnd}`}>
          <small>{next ? t("book.catch.next") : t("book.catch.end")}</small>
          {next ? next.name : t("book.catch.finis")}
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
        <Stagebox project={project} eager={!interactive} />
        <p className={styles.cap}>{fillIn(t("book.figure"), { n: roman(index + 1), name: project.name, caption: project.shotCaption })}</p>
      </div>
    </div>
  );
}

/** Right page of a spread: what it is, why it exists, and one proof. */
export function StoryPage({ project, index, next, t, interactive = true, onNext }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.recto}`}>
      <div className={`${styles.pad} ${styles.spread}`}>
        <p className={styles.running}>
          <span>{t("book.running")}</span>
          <span>{roman(index + 1)}</span>
        </p>
        <div>
          <h3 className={styles.name}>{project.name}</h3>
          <p className={styles.meta}>{`${project.tagline} · ${project.year} · ${project.role}`}</p>
        </div>
        <p className={styles.hook}>{project.hook}</p>
        <div>
          <p className={styles.lbl}>{t("book.problem.label")}</p>
          <p className={styles.body}>{project.problem}</p>
        </div>
        <div className={styles.proof}>
          <b>{project.proof.figure}</b>
          <span>{project.proof.caption}</span>
        </div>
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} t={t} />
      </div>
    </div>
  );
}

/** The whole work on one page, for phones. */
export function PhonePage({ project, index, count, next, t, interactive = true, onNext }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.single}`}>
      <div className={styles.pad}>
        <p className={styles.running}>
          <span>{plate(t, index, count)}</span>
          <span>{project.year}</span>
        </p>
        <Stagebox project={project} eager={!interactive} />
        <div>
          <h3 className={styles.name}>{project.name}</h3>
          <p className={styles.hook}>{project.hook}</p>
        </div>
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} t={t} />
      </div>
    </div>
  );
}

/** The back of a phone page, which has nothing printed on it. */
export function BlankPage() {
  return <div className={`${styles.page} ${styles.blank}`} />;
}
