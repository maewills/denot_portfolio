import { useId } from "react";

/**
 * The drawn parts of the site's old-library-book look that CSS alone can't
 * carry: the ink filters stamps are pressed through, and the bookplate seal.
 * Everything else (the swash, sprigs, leaves, corners, pencil) is a mask or a
 * background in globals.css, under "Ex Libris ornaments".
 */

/** Rubber-stamp ink, mounted once per page (layout.tsx). `orn-ink` wanders at
 *  the edges and runs dry in patches. */
export function OrnamentDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="orn-ink" x="-8%" y="-15%" width="116%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="pressed" />
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.2 3.05" result="holes" />
          <feComposite in="pressed" in2="holes" operator="in" result="dry" />
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="1" seed="2" result="blot" />
          <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.75" result="pressure" />
          <feComposite in="dry" in2="pressure" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

const PETALS = [0, 72, 144, 216, 288];

function Bloom({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="0.9">
        {PETALS.map((turn) => (
          <ellipse key={turn} cy="-5.2" rx="2.9" ry="4.6" transform={`rotate(${turn})`} />
        ))}
      </g>
      <circle r="2" fill="currentColor" />
    </g>
  );
}

function Leaf({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d="M0 0C5 -6 15 -6 20 0C15 6 5 6 0 0Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1" />
      <path d="M1 0H15" fill="none" stroke="currentColor" strokeWidth="0.8" />
    </g>
  );
}

/** The bookplate seal: flowers growing from an open book, ringed by whose
 *  library this is. Its words are Site Copy (`ex.bookplate.*`). Decorative, so
 *  hidden from screen readers. */
export function Bookplate({ top, bottom, className = "bookplate" }: { top: string; bottom: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}t`} d="M30 104A70 70 0 0 1 170 104" />
        <path id={`${id}b`} d="M22 104A78 78 0 0 0 178 104" />
      </defs>
      <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="0.9" />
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
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M100 122C86 112 68 111 54 117V134C68 128 86 129 100 139C114 129 132 128 146 134V117C132 111 114 112 100 122Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M100 122V139M60 126c12 -3 24 -2 34 4M140 126c-12 -3 -24 -2 -34 4" />
        <path d="M100 121C100 100 99 84 100 70M100 112C92 100 86 92 80 84M100 108C108 98 114 90 121 82" />
      </g>
      <Bloom x={100} y={62} scale={1.7} />
      <Bloom x={77} y={79} scale={1.2} />
      <Bloom x={124} y={77} scale={1.2} />
      <Leaf transform="translate(99 96) rotate(-150) scale(0.75)" />
      <Leaf transform="translate(101 90) rotate(-30) scale(0.75)" />
      <g fill="currentColor">
        <circle cx="62" cy="92" r="1.4" />
        <circle cx="140" cy="96" r="1.4" />
        <circle cx="70" cy="66" r="1.1" />
        <circle cx="132" cy="60" r="1.1" />
        <path d="M146 76l1.2 3.4l3.4 1.2l-3.4 1.2l-1.2 3.4l-1.2 -3.4l-3.4 -1.2l3.4 -1.2zM55 76l0.9 2.6l2.6 0.9l-2.6 0.9l-0.9 2.6l-0.9 -2.6l-2.6 -0.9l2.6 -0.9z" />
      </g>
    </svg>
  );
}

/** A round postmark: words round the ring, and a date in the middle or, with
 *  no date, a small sunburst. It marks the top corner of Field Notes and the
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
        <g transform="translate(43.8 43.8) scale(1.35)">
          <circle cx="12" cy="12" r="4.1" fill="currentColor" />
          <path d="M18.40 12.00L23.00 12.00M17.54 15.20L21.53 17.50M15.20 17.54L17.50 21.53M12.00 18.40L12.00 23.00M8.80 17.54L6.50 21.53M6.46 15.20L2.47 17.50M5.60 12.00L1.00 12.00M6.46 8.80L2.47 6.50M8.80 6.46L6.50 2.47M12.00 5.60L12.00 1.00M15.20 6.46L17.50 2.47M17.54 8.80L21.53 6.50" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
