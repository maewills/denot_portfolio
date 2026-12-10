/** The pieces a Selected Work's study and another work's study both draw. */
import Link from "next/link";
import type { ReactNode } from "react";

import { ProductShot } from "@/components/work-parts/ProductShot";
import { fillIn } from "@/lib/copy/reader";
import { type T } from "@/lib/copy/words";
import type { ProjectShot } from "@/lib/site/project-types";
import styles from "./CaseStudy.module.css";

/** What a link out to the work's own site carries: it opens in a new tab,
 *  and is named for a screen reader. Undefined for work with no site. */
export function visitProps(t: T, site: { url: string; label: string } | undefined) {
  return (
    site && {
      href: site.url,
      target: "_blank",
      rel: "noopener noreferrer",
      "aria-label": fillIn(t("study.visit.label"), { site: site.label }),
    }
  );
}

export type Visit = ReturnType<typeof visitProps>;

/** "Visit <site> ↗", where the work has a site. */
export function VisitLink({ t, site, visit }: { t: T; site: { label: string } | undefined; visit: Visit }) {
  if (!visit || !site) return null;
  return (
    <a className={styles.visit} {...visit}>
      {`${fillIn(t("study.visit"), { site: site.label })} ↗`}
    </a>
  );
}

/** The work on a computer and on a phone; a link to its site where it has one. */
export function StudyShots({ shots, soon, visit }: { shots: Partial<Record<"desktop" | "phone", ProjectShot>> | undefined; soon: string; visit: Visit }) {
  const pictures = (
    <>
      <ProductShot shots={shots} soon={soon} device="desktop" sizes="(min-width: 920px) 760px, 90vw" />
      <ProductShot shots={shots} soon={soon} device="phone" sizes="(min-width: 920px) 220px, 28vw" />
    </>
  );
  return visit ? (
    <a className={styles.shots} {...visit}>
      {pictures}
    </a>
  ) : (
    <div className={styles.shots}>{pictures}</div>
  );
}

/**
 * The facts as a library card: a date-due slip of rows (SlipRow) in its
 * pocket, the work's name on the pocket's front (globals.css, "Ex Libris
 * ornaments").
 */
export function StudyCard({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={`pocket ${styles.card}`}>
      <dl className={`slip ${styles.ledger}`}>{children}</dl>
      <div className="pocket-front" aria-hidden="true">
        <div className="pocket-label">
          <p>{name}</p>
        </div>
      </div>
    </div>
  );
}

/** One line of the card's slip: what it is, then what it says. */
export function SlipRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="slip-row">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** On to the next study. */
export function NextStudy({ href, surface, children }: { href: string; surface: "page" | "panel"; children: ReactNode }) {
  return surface === "panel" ? (
    // The next study replaces this one, so Back still closes the panel.
    <Link className={styles.next} href={href} replace scroll={false}>
      <OnwardWords>{children}</OnwardWords>
    </Link>
  ) : (
    // A full page load on purpose: a link within the site would open the
    // next study as a panel over this page (src/app/@modal).
    <a className={styles.next} href={href}>
      <OnwardWords>{children}</OnwardWords>
    </a>
  );
}

/** An onward link's words, underlined in pencil line by line, under their descenders (globals.css, .pencil-underline). */
export function OnwardWords({ children }: { children: ReactNode }) {
  return <span className="pencil-underline">{children}</span>;
}
