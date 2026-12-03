import type { ArtSection } from "@/lib/site/art";

/**
 * Drawn plates for the Art page's sections that have no real pictures yet: a
 * stage, a route map and a sea chart, in the site's ink-and-paper line. They
 * are ornament, hidden from screen readers, and are replaced as soon as a
 * section has `pictures` (src/lib/site/art.ts).
 */
const INK = "var(--k-2c1d0a)";
const PUMPKIN = "var(--k-c4520a)";
const RULE = "var(--k-c8a868)";

function Stage() {
  return (
    <>
      <path d="M40 60 Q200 20 360 60" fill="none" stroke={PUMPKIN} strokeWidth="2" />
      <path d="M40 60 C60 120 50 180 44 232 M360 60 C340 120 350 180 356 232" fill="none" stroke={PUMPKIN} strokeWidth="2" />
      <path d="M70 62 C84 120 78 176 72 226 M330 62 C316 120 322 176 328 226" fill="none" stroke={RULE} strokeWidth="1.5" />
      <ellipse cx="200" cy="236" rx="150" ry="16" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M118 236 C150 190 250 190 282 236" fill="none" stroke={RULE} strokeWidth="1" strokeDasharray="3 5" />
      {/* a dancer, in five strokes */}
      <circle cx="200" cy="118" r="8" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M200 126 C198 146 204 160 200 176" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M200 138 C180 126 168 112 158 96 M200 138 C222 134 240 124 254 108" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M200 176 C196 196 198 214 196 232 M200 176 C220 180 240 176 262 166" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M150 40 L200 118 M250 40 L200 118" stroke={RULE} strokeWidth="1" strokeDasharray="2 6" />
    </>
  );
}

function Route() {
  return (
    <>
      <path d="M20 170 C80 150 120 190 180 172 C240 154 300 196 380 168" fill="none" stroke={RULE} strokeWidth="14" strokeLinecap="round" opacity="0.45" />
      <path d="M60 40 L60 250 M140 30 L140 250 M230 30 L230 250 M310 40 L310 250 M30 90 L370 90 M30 220 L370 220" stroke={RULE} strokeWidth="1" />
      <path d="M70 232 C90 200 132 214 146 176 C160 138 214 150 228 112 C242 78 292 92 318 56" fill="none" stroke={PUMPKIN} strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      <circle cx="70" cy="232" r="7" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M318 56 L318 28 L342 36 L318 44" fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {/* footprints */}
      {[
        [104, 208],
        [160, 160],
        [196, 138],
        [252, 96],
        [290, 76],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="4" ry="7" fill={INK} opacity="0.55" transform={`rotate(${i % 2 ? 28 : -18} ${x} ${y})`} />
      ))}
      <path d="M344 214 l8 -22 l8 22 l-8 -5 z" fill="none" stroke={INK} strokeWidth="1.5" />
    </>
  );
}

function Chart() {
  return (
    <>
      <circle cx="200" cy="140" r="96" fill="none" stroke={RULE} strokeWidth="1" />
      <circle cx="200" cy="140" r="62" fill="none" stroke={RULE} strokeWidth="1" strokeDasharray="2 5" />
      <path d="M200 30 L212 128 L310 140 L212 152 L200 250 L188 152 L90 140 L188 128 Z" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M200 30 L200 140 L212 128 Z M200 250 L200 140 L188 152 Z" fill={PUMPKIN} opacity="0.75" />
      <path d="M132 72 L196 136 M268 72 L204 136 M132 208 L196 144 M268 208 L204 144" stroke={INK} strokeWidth="1" />
      <path d="M30 236 q14 -10 28 0 t28 0 t28 0 M286 236 q14 -10 28 0 t28 0 t28 0" fill="none" stroke={PUMPKIN} strokeWidth="1.5" />
      {/* a small ship */}
      <path d="M56 86 l44 0 l-8 12 l-28 0 z M78 86 l0 -34 l20 26 z M78 60 l-14 20" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

const PLATES = { stage: Stage, route: Route, chart: Chart } as const;

export function ArtPlate({ plate }: { plate: ArtSection["plate"] }) {
  const Drawing = PLATES[plate];
  return (
    <div className="pg-plate" aria-hidden="true">
      <svg viewBox="0 0 400 280" role="presentation" focusable="false">
        <rect x="8" y="8" width="384" height="264" fill="none" stroke={RULE} strokeWidth="1" />
        <Drawing />
      </svg>
    </div>
  );
}
