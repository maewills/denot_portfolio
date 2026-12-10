import type { ArtSection } from "@/lib/site/art";

/**
 * Drawn plates for the Art page's sections that have no real pictures yet: a
 * stage, a route map, a sea chart, an old television set, a record player, a little shop and an easel,
 * in the site's ink-and-paper line. They are ornament, hidden from screen
 * readers, and are replaced as soon as a section has `pictures` or a `video`
 * (src/lib/site/art.ts).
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

/** An old television set on its legs, a film playing: Midori Note's, until its film is in the frame. */
function Screen() {
  return (
    <>
      <path d="M52 248 L348 248" stroke={RULE} strokeWidth="1" />
      <ellipse cx="200" cy="248" rx="104" ry="8" fill={PUMPKIN} opacity="0.12" />
      {/* a crescent moon, and stars */}
      <path d="M78 44 a24 24 0 1 0 26 34 a19 19 0 1 1 -26 -34 z" fill="none" stroke={PUMPKIN} strokeWidth="1.5" strokeLinejoin="round" />
      {[
        [56, 104],
        [112, 30],
        [330, 46],
        [352, 108],
      ].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 5} L${x} ${y + 5} M${x - 5} ${y} L${x + 5} ${y}`} stroke={RULE} strokeWidth="1.5" strokeLinecap="round" />
      ))}
      {/* the aerial */}
      <path d="M184 76 Q200 60 216 76" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M196 66 L162 26 M204 66 L244 22" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="162" cy="26" r="3" fill={INK} />
      <circle cx="244" cy="22" r="3" fill={INK} />
      {/* the set, on its legs */}
      <rect x="106" y="76" width="188" height="144" rx="18" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M138 220 L128 246 M262 220 L272 246" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {/* the screen, its lines, and the film */}
      <rect x="122" y="92" width="124" height="112" rx="16" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M136 112 L232 112 M130 130 L238 130 M130 148 L238 148 M130 166 L238 166 M136 184 L232 184" stroke={RULE} strokeWidth="1" strokeDasharray="2 5" />
      <path d="M172 126 L172 170 L208 148 Z" fill={PUMPKIN} opacity="0.85" />
      {/* the dials and the speaker */}
      <circle cx="270" cy="110" r="9" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M270 110 L270 102" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="270" cy="138" r="9" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M270 138 L276 132" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M260 162 L280 162 M260 170 L280 170 M260 178 L280 178 M260 186 L280 186 M260 194 L280 194" stroke={RULE} strokeWidth="1.5" />
      {/* a tune drifting off */}
      <path d="M318 98 a6 4.5 -20 1 1 -1 -1 M323 96 L323 70 L337 75 L337 90 a6 4.5 -20 1 1 -1 -1" fill="none" stroke={PUMPKIN} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

/** A record on its turntable, the arm set down and the sound going out in
 *  rings: Birdie Jung's, until a picture is set in Notion. */
function Turntable() {
  return (
    <>
      <path d="M40 250 L360 250" stroke={RULE} strokeWidth="1" />
      {/* the player's case, on two feet */}
      <rect x="70" y="78" width="260" height="160" rx="6" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M96 238 L96 250 M304 238 L304 250" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {/* the record: its edge, its grooves, its label and the spindle */}
      <circle cx="176" cy="158" r="66" fill="none" stroke={INK} strokeWidth="2" />
      <circle cx="176" cy="158" r="54" fill="none" stroke={RULE} strokeWidth="1" />
      <circle cx="176" cy="158" r="44" fill="none" stroke={RULE} strokeWidth="1" strokeDasharray="14 6" />
      <circle cx="176" cy="158" r="34" fill="none" stroke={RULE} strokeWidth="1" />
      <circle cx="176" cy="158" r="20" fill={PUMPKIN} fillOpacity="0.8" stroke={PUMPKIN} strokeWidth="1.5" />
      <circle cx="176" cy="158" r="3" fill={INK} />
      {/* the arm, from its pivot to the needle in the groove */}
      <circle cx="292" cy="106" r="11" fill="none" stroke={INK} strokeWidth="1.5" />
      <circle cx="292" cy="106" r="3" fill={INK} />
      <path d="M292 106 L262 178 L230 190" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="216" y="184" width="18" height="10" rx="2" transform="rotate(-20 225 189)" fill="none" stroke={INK} strokeWidth="1.5" />
      {/* a dial and a slider */}
      <circle cx="296" cy="210" r="8" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M296 210 L301 205" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M262 214 L278 214" stroke={RULE} strokeWidth="2" strokeLinecap="round" />
      {/* the sound, going out in rings */}
      <path d="M118 62 Q176 30 234 62 M138 52 Q176 32 214 52 M158 42 Q176 34 194 42" fill="none" stroke={PUMPKIN} strokeWidth="1.5" strokeLinecap="round" />
      {/* a tune drifting off */}
      <path d="M352 62 a6 4.5 -20 1 1 -1 -1 M357 60 L357 36 L371 41 L371 54 a6 4.5 -20 1 1 -1 -1" fill="none" stroke={PUMPKIN} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

/** An easel with a canvas on it, a first few strokes and a pot of brushes:
 *  a chapter added in Notion, until a picture is set on its row. */
function Easel() {
  return (
    <>
      <path d="M40 250 L360 250" stroke={RULE} strokeWidth="1" />
      {/* the easel: two legs in front, one behind, and the shelf */}
      <path d="M150 56 L112 250 M250 56 L288 250 M200 48 L200 240" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M118 196 L282 196" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      {/* the canvas */}
      <rect x="128" y="70" width="144" height="124" fill="none" stroke={INK} strokeWidth="1.5" />
      {/* the first strokes: a hill, a moon and a path */}
      <path d="M140 168 Q176 126 212 160 T260 150" fill="none" stroke={PUMPKIN} strokeWidth="2" strokeLinecap="round" />
      <circle cx="238" cy="100" r="11" fill="none" stroke={PUMPKIN} strokeWidth="1.5" />
      <path d="M146 182 C170 176 190 184 214 178" fill="none" stroke={RULE} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M150 98 L186 98 M150 110 L172 110" stroke={RULE} strokeWidth="1.5" strokeLinecap="round" />
      {/* a pot of brushes on the floor */}
      <path d="M312 250 L308 218 L340 218 L336 250 Z" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M316 218 L310 186 M324 218 L326 180 M332 218 L342 190" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M308 180 L312 188 M324 174 L328 182 M341 184 L345 192" stroke={PUMPKIN} strokeWidth="3" strokeLinecap="round" />
      {/* a palette, leaning */}
      <path d="M60 250 C52 226 70 210 92 216 C108 220 110 240 98 250 Z" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="72" cy="232" r="3" fill={PUMPKIN} />
      <circle cx="84" cy="226" r="3" fill="none" stroke={RULE} strokeWidth="1.5" />
      <circle cx="92" cy="238" r="3" fill="none" stroke={INK} strokeWidth="1.5" />
    </>
  );
}

/** A little shop under a striped awning, art in its window and a parcel at
 *  the door: the Etsy shop's, until a picture of it is set in Notion. */
function Shop() {
  return (
    <>
      <path d="M40 250 L360 250" stroke={RULE} strokeWidth="1" />
      {/* the sign over the door */}
      <rect x="136" y="42" width="128" height="30" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M156 57 L244 57" stroke={RULE} strokeWidth="2" strokeDasharray="10 5" />
      {/* the front */}
      <path d="M100 250 L100 82 L300 82 L300 250" fill="none" stroke={INK} strokeWidth="2" />
      {/* the awning, striped and scalloped */}
      {[88, 116, 144, 172, 200, 228, 256, 284].map((x, i) => (
        <path
          key={x}
          d={`M${x} 82 L${x + 28} 82 L${x + 28} 106 Q${x + 14} 120 ${x} 106 Z`}
          fill={i % 2 ? "none" : PUMPKIN}
          fillOpacity={i % 2 ? undefined : 0.8}
          stroke={PUMPKIN}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ))}
      <path d="M86 82 L314 82" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {/* the window: a framed picture, and a vase of stems, on its shelf */}
      <rect x="118" y="136" width="104" height="84" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M118 206 L222 206" stroke={INK} strokeWidth="1" />
      <rect x="132" y="150" width="36" height="46" fill="none" stroke={RULE} strokeWidth="1.5" />
      <path d="M136 190 Q150 172 164 190" fill="none" stroke={PUMPKIN} strokeWidth="1.5" />
      <circle cx="156" cy="162" r="4" fill="none" stroke={PUMPKIN} strokeWidth="1.5" />
      <path d="M190 206 C182 196 184 186 194 182 L194 174 L202 174 L202 182 C212 186 214 196 206 206 Z" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M198 174 C196 164 190 156 184 150 M198 174 C202 162 208 156 214 152 M198 174 L198 146" fill="none" stroke={RULE} strokeWidth="1.5" strokeLinecap="round" />
      {/* the door */}
      <rect x="240" y="136" width="44" height="114" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M248 178 L248 154 Q262 140 276 154 L276 178 Z" fill="none" stroke={RULE} strokeWidth="1.5" />
      <circle cx="276" cy="202" r="2.5" fill={INK} />
      {/* the sign hung by the door */}
      <path d="M300 124 L334 124 M312 124 L312 132 M326 124 L326 132" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="306" y="132" width="26" height="18" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M312 141 L326 141" stroke={PUMPKIN} strokeWidth="2" strokeLinecap="round" />
      {/* a parcel on the step, tied with string */}
      <rect x="52" y="222" width="36" height="28" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M70 222 L70 250 M52 236 L88 236" stroke={PUMPKIN} strokeWidth="1.5" />
      <path d="M70 222 C62 210 58 216 66 222 M70 222 C78 210 82 216 74 222" fill="none" stroke={PUMPKIN} strokeWidth="1.5" />
    </>
  );
}

const PLATES = { stage: Stage, route: Route, chart: Chart, screen: Screen, record: Turntable, shop: Shop, easel: Easel } as const;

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
