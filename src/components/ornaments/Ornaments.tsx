import { createElement, useId } from "react";

import { BOOKPLATE_ARCS, BOOKPLATE_ART, BOOKPLATE_RINGS, BOOKPLATE_VIEW, INK_FILTER, type Shape } from "@/lib/brand/bookplate";

/**
 * The drawn parts of the site's old-library-book look that CSS alone can't
 * carry: the ink filters stamps are pressed through, and the bookplate seal.
 * Everything else (the swash, the leaf block, its bullet, the sprig, corners, pencil) is a mask or a
 * background in globals.css, under "Ex Libris ornaments".
 */

/** Shapes (src/lib/brand/bookplate.ts) as elements. */
function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return shapes.map(({ tag, attrs, children }, i) => createElement(tag, { key: i, ...attrs }, children ? <Shapes shapes={children} /> : null));
}

/** Rubber-stamp ink (src/lib/brand/bookplate.ts), mounted once per page (layout.tsx). */
export function OrnamentDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <Shapes shapes={[INK_FILTER]} />
      </defs>
    </svg>
  );
}

const QUARTERS = [0, 90, 180, 270];

/** The bookplate seal: flowers growing from an open book, ringed by whose
 *  library this is. Its words are Site Copy (`ex.bookplate.*`). Decorative, so
 *  hidden from screen readers. */
export function Bookplate({ top, bottom, className = "bookplate" }: { top: string; bottom: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox={`0 0 ${BOOKPLATE_VIEW} ${BOOKPLATE_VIEW}`} aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}t`} d={BOOKPLATE_ARCS.top} />
        <path id={`${id}b`} d={BOOKPLATE_ARCS.bottom} />
      </defs>
      <Shapes shapes={BOOKPLATE_RINGS} />
      <g fill="currentColor" textAnchor="middle">
        <text>
          <textPath href={`#${id}t`} startOffset="50%">
            {top}
          </textPath>
        </text>
        <text>
          <textPath href={`#${id}b`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
      </g>
      <Shapes shapes={BOOKPLATE_ART} />
    </svg>
  );
}

/** A round postmark: words round the ring, and a date in the middle or, with
 *  no date, the leaf block. It marks the top corner of Field Notes and the
 *  pages that share its frame. Decorative, so hidden from screen readers. */
export function Postmark({ top, bottom, date, className = "postmark" }: { top: string; bottom: string; date?: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}t`} d="M18 62A42 42 0 0 1 102 62" />
        <path id={`${id}b`} d="M14 60A46 46 0 0 0 106 60" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <g fill="currentColor" textAnchor="middle">
        <text>
          <textPath href={`#${id}t`} startOffset="50%">
            {top}
          </textPath>
        </text>
        <text>
          <textPath href={`#${id}b`} startOffset="50%">
            {bottom}
          </textPath>
        </text>
        {date ? (
          <text x="60" y="65" className="postmark-date">
            {date}
          </text>
        ) : null}
      </g>
      {date ? null : (
        <g transform="translate(40.8 40.8) scale(0.8)" fill="currentColor">
          {QUARTERS.map((turn) => (
            <g key={turn} transform={`rotate(${turn} 24 24)`}>
              <path d="M26.5 21.5C27 13 32 6.5 42.5 5.5C41.5 16 35 21 26.5 21.5Z" />
              <path d="M24 17.2C27.4 13 27.2 8 24 3.2C20.8 8 20.6 13 24 17.2Z" />
            </g>
          ))}
          <circle cx="24" cy="24" r="3.4" />
        </g>
      )}
    </svg>
  );
}
