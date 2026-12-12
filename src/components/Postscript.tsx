import Link from "next/link";
import type { ReactNode } from "react";

import { Handwritten } from "@/components/ornaments/Handwritten";

/** The mark is only four strokes, so the pencil takes them slowly enough to
 *  be seen, once the flourish above has come in. */
export const PS_PACE = 3;
export const PS_WAIT = 400;

/**
 * The postscript that ends a page and leads on to one other (site-pages.css,
 * ".pg-ps"): a flourish, the mark pencilled in her hand, letter by letter, as
 * it scrolls into view, one line in italic (the part's name for a screen
 * reader, which the mark is hidden from), a note under it, and the way there.
 * The note is the other page's own words, so the two never disagree. The
 * About page's leads to Field Notes, the Work page's to About.
 */
export function Postscript({
  id,
  mark,
  line,
  note,
  href,
  link,
  children,
}: {
  /** the line's id, which names the part */
  id: string;
  mark: string;
  line: string;
  note: string;
  href: string;
  link: string;
  /** anything after the way there: the About page's date */
  children?: ReactNode;
}) {
  return (
    <section className="container pg-section pg-ps" aria-labelledby={id}>
      <span className="orn-flourish" aria-hidden="true" data-enter="" />
      <p className="pg-ps-mark" aria-hidden="true">
        <Handwritten text={mark} className="pg-ps-hand" pace={PS_PACE} delay={PS_WAIT} />
      </p>
      <h2 id={id} className="pg-ps-line" data-enter="">
        {line}
      </h2>
      <p className="pg-ps-note" data-enter="">
        {note}
      </p>
      <p data-enter="">
        <Link href={href} className="pg-ps-link">
          <span className="pencil-underline">{link}</span>
          <span className="pencil-arrow" aria-hidden="true" />
        </Link>
      </p>
      {children}
    </section>
  );
}
