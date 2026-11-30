import Image from "next/image";
import Link from "next/link";

import { illustrationFor } from "@/data/illustrations";
import { workUrl } from "@/data/projects";
import type { Project } from "@/types";
import { roman } from "./flip-math";
import { ProductShot } from "./ProductShot";
import styles from "./Folio.module.css";

export interface PageProps {
  project: Project;
  /** Position in the book, from 0. */
  index: number;
  count: number;
  /** The work after this one, named at the foot of the page. */
  next?: Project;
  /**
   * False for the copies drawn on a turning page: they are pictures of the
   * page, so their link and button are plain text and their images load at once.
   */
  interactive?: boolean;
  onNext?: () => void;
}

const plate = (index: number, count: number) => `Plate ${roman(index + 1)} of ${roman(count)}`;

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

function Foot({ project, next, interactive, onNext }: Pick<PageProps, "project" | "next" | "interactive" | "onNext">) {
  return (
    <div className={styles.foot}>
      {interactive ? (
        <Link className={styles.read} href={workUrl(project)} scroll={false} aria-label={`Read the ${project.name} case study`}>
          Read the case study
        </Link>
      ) : (
        <span className={styles.read}>Read the case study</span>
      )}
      {next && interactive ? (
        <button type="button" className={styles.catch} onClick={onNext} aria-label={`Next work: ${next.name}`}>
          <small>Next</small>
          {next.name}
        </button>
      ) : (
        <span className={`${styles.catch} ${styles.catchEnd}`}>
          <small>{next ? "Next" : "End"}</small>
          {next ? next.name : "Finis"}
        </span>
      )}
    </div>
  );
}

/** Left page of a spread: the product, presented by its character. */
export function ShotPage({ project, index, count, interactive = true }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.verso}`}>
      <div className={styles.pad}>
        <p className={styles.eyebrow}>{plate(index, count)}</p>
        <Stagebox project={project} eager={!interactive} />
        <p className={styles.cap}>
          Fig. {roman(index + 1)}: {project.name}, {project.shotCaption}
        </p>
      </div>
    </div>
  );
}

/** Right page of a spread: what it is, why it exists, and one proof. */
export function StoryPage({ project, index, next, interactive = true, onNext }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.recto}`}>
      <div className={`${styles.pad} ${styles.spread}`}>
        <p className={styles.running}>
          <span>Selected Works</span>
          <span>{roman(index + 1)}</span>
        </p>
        <div>
          <h3 className={styles.name}>{project.name}</h3>
          <p className={styles.meta}>
            {project.tagline} &middot; {project.year} &middot; {project.role}
          </p>
        </div>
        <p className={styles.hook}>{project.hook}</p>
        <div>
          <p className={styles.lbl}>The problem</p>
          <p className={styles.body}>{project.problem}</p>
        </div>
        <div className={styles.proof}>
          <b>{project.proof.figure}</b>
          <span>{project.proof.caption}</span>
        </div>
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} />
      </div>
    </div>
  );
}

/** The whole work on one page, for phones. */
export function PhonePage({ project, index, count, next, interactive = true, onNext }: PageProps) {
  return (
    <div className={`${styles.page} ${styles.single}`}>
      <div className={styles.pad}>
        <p className={styles.running}>
          <span>{plate(index, count)}</span>
          <span>{project.year}</span>
        </p>
        <Stagebox project={project} eager={!interactive} />
        <div>
          <h3 className={styles.name}>{project.name}</h3>
          <p className={styles.hook}>{project.hook}</p>
        </div>
        <Foot project={project} next={next} interactive={interactive} onNext={onNext} />
      </div>
    </div>
  );
}

/** The back of a phone page, which has nothing printed on it. */
export function BlankPage() {
  return <div className={`${styles.page} ${styles.blank}`} />;
}
