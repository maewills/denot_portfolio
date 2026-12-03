"use client";

import { makeT, type Words } from "@/lib/copy/words";
import { SEASONS, type Season } from "@/lib/season/season";
import { setFestive, setSeason, useFestive, useSeason } from "@/lib/season/store";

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

/**
 * The season picker and the Festive switch. `id` keeps the radio group of
 * the nav's copy apart from the mobile menu's.
 */
export function SeasonControls({ id, words }: { id: string; words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  return (
    <div className="season-controls" data-season-controls={id}>
      <fieldset className="season-picker" aria-label={t("nav.season.label")}>
        {SEASONS.map((option) => (
          <label key={option} title={t(`nav.season.${option}`)}>
            <input
              type="radio"
              name={`season-${id}`}
              value={option}
              checked={season === option}
              onChange={() => setSeason(option, "picker")}
              aria-label={t(`nav.season.${option}`)}
            />
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true">{GLYPH[option]}</svg>
            </span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        role="switch"
        aria-checked={festive}
        className="season-switch season-festive"
        title={t(`nav.season.festive.${season}`)}
        onClick={() => setFestive(!festive, "picker")}
      >
        <i aria-hidden="true" />
        <b>{t("nav.season.festive")}</b>
      </button>
    </div>
  );
}
