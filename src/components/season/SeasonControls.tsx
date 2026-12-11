"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fillIn } from "@/lib/copy/reader";
import { makeT, type Words } from "@/lib/copy/words";
import { nextSeason, riffleAt, TURN_HOLD_MS } from "@/lib/season/picker";
import { SEASONS, type Season } from "@/lib/season/season";
import { setSeason, useSeason } from "@/lib/season/store";
import { useSeasonInvite } from "./use-season-invite";

/** One glyph per season: a maple leaf, a snowflake, a blossom, a sun. */
const GLYPH: Record<Season, React.ReactNode> = {
  autumn: (
    <>
      <path
        fill="currentColor"
        strokeWidth=".9"
        d="M12 17.2 7.4 18.2 8.3 15.6 3 13 5 11.8 3.8 8 7 9 8 7.2 10.3 9.8 9.5 4.5 11 5.3 12 2 13 5.3 14.5 4.5 13.7 9.8 16 7.2 17 9 20.2 8 19 11.8 21 13 15.7 15.6 16.6 18.2Z"
      />
      <path d="M12 17v5" />
    </>
  ),
  winter: <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2" />,
  spring: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c-2-2-2-5 0-7 2 2 2 5 0 7zM14 12c2-2 5-2 7 0-2 2-5 2-7 0zM12 14c2 2 2 5 0 7-2-2-2-5 0-7zM10 12c-2 2-5 2-7 0 2-2 5-2 7 0z" />
    </>
  ),
  summer: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
};

/** The switch itself, shared with the opening bookmark. */
export function Switch({ on, label, onChange, className = "" }: { on: boolean; label: string; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`season-switch ${className}`}
      onClick={() => onChange(!on)}
    >
      <i aria-hidden="true" />
    </button>
  );
}

/** A season's glyph, drawn in the colour of the text round it. */
function Glyph({ season }: { season: Season }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {GLYPH[season]}
    </svg>
  );
}

/** Where a phone's one glyph has been turned to, and by which tap; null while it shows the season in place. */
type Turned = { to: Season; tap: number } | null;

/**
 * On a phone, the one glyph's turning: each tap turns it on to the next
 * season, and once it has waited TURN_HOLD_MS for another tap its season is
 * chosen. Turned all the way round, back to the season in place, there is
 * nothing to choose. A change of season, by this picker or anything else,
 * settles it there.
 */
function useTurn(season: Season) {
  const [turned, setTurned] = useState<Turned>(null);
  const [settledOn, setSettledOn] = useState(season);
  const hold = useRef(0);
  if (settledOn !== season) {
    setSettledOn(season);
    setTurned(null);
  }
  useEffect(() => () => window.clearTimeout(hold.current), [season]);

  const turn = () => {
    window.clearTimeout(hold.current);
    const to = nextSeason(turned?.to ?? season);
    if (to === season) return setTurned(null);
    setTurned({ to, tap: (turned?.tap ?? 0) + 1 });
    hold.current = window.setTimeout(() => setSeason(to, "picker"), TURN_HOLD_MS);
  };
  return { turned, turn };
}

/**
 * The season showing in a phone's one glyph, and the one it has just turned
 * from (`gone`), which turns away as the new one turns in: null until it
 * has first turned, so nothing turns as the page loads.
 */
function useShown(shown: Season) {
  const [glyphs, setGlyphs] = useState<{ on: Season; gone: Season | null }>({ on: shown, gone: null });
  if (glyphs.on !== shown) setGlyphs({ on: shown, gone: glyphs.on });
  return glyphs;
}

const HOLD_STYLE = { "--hold": `${TURN_HOLD_MS}ms` } as CSSProperties;

/**
 * The season picker, in the nav's bar at every width (docs/seasons.md,
 * "What a visitor sees"). On a desktop, the four glyphs, bare: the season
 * shown in its own deep colour, a dot under it, the others quiet; each says
 * its name under it to a pointer or the keyboard, and is a radio, `id`
 * naming their group. On a phone, one glyph, the season shown, a 44 px
 * target: each tap turns it on to the next, four dots under it saying which
 * of the four it is, and a ring closes round it as it waits for another tap
 * before its season is chosen (`useTurn`). Both invite a visitor who has
 * never used it to try it (`useSeasonInvite`): the desktop's glyphs lift in
 * turn, the dot running under them; the phone's glyph turns through the
 * seasons and home again.
 *
 * Marked `data-season-controls={id}` for the opening bookmark, which hangs
 * from it, its clasp (SeasonPrompt.tsx); `bookmark` says whether that can
 * drop on this page, when it, and not the invite, shows the picker off.
 * (Festive is the lightbulb in the bottom right-hand corner: FestiveButton.tsx.)
 */
export function SeasonControls({ id, words, bookmark = false }: { id: string; words: Words; bookmark?: boolean }) {
  const t = makeT(words);
  const name = (season: Season) => t(`nav.season.${season}`);
  const season = useSeason();
  const pickerRef = useRef<HTMLDivElement>(null);
  const step = useSeasonInvite(pickerRef, bookmark);
  const { turned, turn } = useTurn(season);
  const showing = turned?.to ?? season;
  const glyphs = useShown(step === null ? showing : riffleAt(season, step));
  const at = { "--at": step ?? SEASONS.indexOf(season) } as CSSProperties;

  return (
    <div className="season-controls" data-season-controls={id}>
      <div ref={pickerRef} className="season-picker" data-inviting={step === null ? undefined : ""}>
        <fieldset className="season-glyphs" aria-label={t("nav.season.label")} style={at}>
          {SEASONS.map((option, n) => (
            <label key={option} data-lit={step === n ? "" : undefined}>
              <input
                type="radio"
                name={`season-${id}`}
                value={option}
                checked={season === option}
                onChange={() => setSeason(option, "picker")}
                aria-label={name(option)}
              />
              <span className="season-glyph">
                <Glyph season={option} />
              </span>
              <span className="season-tip" aria-hidden="true">
                {name(option)}
              </span>
            </label>
          ))}
          <i className="season-dot" aria-hidden="true" />
        </fieldset>

        <button
          type="button"
          className="season-turn"
          aria-label={fillIn(t("nav.season.turn"), { season: name(showing), next: name(nextSeason(showing)) })}
          data-turning={glyphs.gone === null ? undefined : ""}
          onClick={turn}
        >
          <span className="season-turn-glyphs" aria-hidden="true">
            {SEASONS.map((option) => (
              <span key={option} data-on={glyphs.on === option ? "" : undefined} data-gone={glyphs.gone === option ? "" : undefined}>
                <Glyph season={option} />
              </span>
            ))}
          </span>
          {turned && (
            <svg key={turned.tap} className="season-ring" viewBox="0 0 44 44" style={HOLD_STYLE} aria-hidden="true">
              <circle cx="22" cy="22" r="20" pathLength="100" />
            </svg>
          )}
          <span className="season-dots" aria-hidden="true">
            {SEASONS.map((option) => (
              <i key={option} data-on={glyphs.on === option ? "" : undefined} />
            ))}
          </span>
        </button>
        {/* A tap's new season, said aloud: the button's own name may not be read again */}
        <span className="sr-only" aria-live="polite">
          {turned ? name(turned.to) : ""}
        </span>
      </div>
    </div>
  );
}
