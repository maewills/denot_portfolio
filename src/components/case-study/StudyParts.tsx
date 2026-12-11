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
      {/* one box for the words, so they wrap as one paragraph inside the button's flex */}
      <span>{visitWords(fillIn(t("study.visit"), { site: site.label }))}</span>
    </a>
  );
}

/** Where an address may break: before a dot or a slash that leads on to more of it, never inside `://`. */
const ADDRESS_BREAK = /(?<![/:])(?=[./][\p{L}\p{N}])/u;

/**
 * The visit button's words, set so a long address wraps as an address does:
 * "VISIT SEA-BUDDIES / .DEADGOODCLUB.COM ↗", not at its hyphen and never off
 * the screen. Words that fit stay one line ("Visit the repo on GitHub ↗").
 * An address's pieces, cut before each dot (and slash), are each one
 * unbreakable box (CaseStudy.module.css, .piece) unless a piece alone is
 * wider than the line; and the arrow is held to the last word, so it never
 * sits on a line by itself. The words are the slot's, unchanged: the boxes
 * hold them as written.
 */
export function visitWords(words: string): ReactNode[] {
  const out: ReactNode[] = [];
  const tokens = words.split(/(\s+)/).filter(Boolean);
  const last = tokens.findLastIndex((token) => /\S/.test(token));
  tokens.forEach((token, i) => {
    const pieces = /\s/.test(token) ? [token] : token.split(ADDRESS_BREAK);
    if (i === last) pieces[pieces.length - 1] += " ↗";
    if (pieces.length === 1 && i !== last) {
      out.push(token);
      return;
    }
    pieces.forEach((piece, j) => {
      if (j) out.push(<wbr key={`${i}-${j}-wbr`} />);
      out.push(
        <span key={`${i}-${j}`} className={styles.piece}>
          {piece}
        </span>,
      );
    });
  });
  if (last < 0) out.push("↗");
  return out;
}

/**
 * The work on a computer and on a phone; a link to its site where it has one.
 * On a case study's own page (`lead`) they are on the first screen, the
 * computer's the largest thing there: both load at once, the computer's first.
 */
export function StudyShots({ shots, soon, visit, lead = false }: { shots: Partial<Record<"desktop" | "phone", ProjectShot>> | undefined; soon: string; visit: Visit; lead?: boolean }) {
  const pictures = (
    <>
      <ProductShot shots={shots} soon={soon} device="desktop" lead={lead} sizes="(min-width: 920px) 760px, 90vw" />
      <ProductShot shots={shots} soon={soon} device="phone" eager={lead} sizes="(min-width: 920px) 220px, 28vw" />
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
