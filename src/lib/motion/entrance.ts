/**
 * Entrances: whatever script brings in (the hero's opening, the nav, Reveal,
 * the home page's sections) is drawn unseen from the very first paint, by CSS
 * (globals.css, "Entrances"), and script then takes each piece over with
 * inline styles. Drawn visible and hidden only once script had loaded, each
 * piece showed, went and came back: the flash on a first load, and on the
 * home page starting again after a change of season.
 *
 * In the markup, a `data-entrance` (one of the kinds below) holds the clock
 * and says when its pieces wait; each piece inside it, Reveal's as much as
 * the home page's, is a `data-enter`. The home page's nav logo is
 * `data-enter="flight"`: the hero's title flies up and becomes it
 * (TitleFlight.tsx), so it waits until the flight has begun.
 *
 * CSS and script must agree on when an entrance plays, or a piece is hidden
 * with nothing to bring it in (or shown, then hidden after all): both read
 * these conditions, and entrance.test.ts holds the stylesheet to them.
 * See docs/entrances.md.
 */

import { madeHere, type Markup } from "@/lib/html/markup";

export const ENTRANCE = {
  /** The hero's opening and the nav: wherever motion is welcome. */
  motion: "(prefers-reduced-motion: no-preference)",
  /** Rising into place as it comes into view (Reveal, the home page's
   *  sections): with a mouse or trackpad, never on a touch screen. */
  desktop: "(prefers-reduced-motion: no-preference) and (not (pointer: coarse))",
} as const;

export type EntranceKind = keyof typeof ENTRANCE;

/** If no script has taken a piece over this long after its entrance is drawn,
 *  CSS shows it anyway (ms): the delay of `enter-anyway` in globals.css. */
export const ENTER_ANYWAY_MS = 8000;

/** How long CSS takes to bring the pieces in then (ms): the duration of
 *  `enter-anyway`, and of the hero's night and moon lifting with it. */
export const ENTER_ANYWAY_FADE_MS = 800;

/** The custom property each entrance's pieces are drawn at: 0 while they
 *  wait for script, 1 once CSS has stopped waiting. */
export const ENTER_PROPERTY = "--enter";

/**
 * With scripting off nothing waits for it (layout.tsx puts this in a
 * <noscript>): every entrance's pieces are there at once, and the home page's
 * opening finishes as script would have finished it (Hero.tsx, MoonMinimal.tsx):
 * the night holds, then lifts, and the moon shows, then sets. The night is
 * held from the first frame (`both`): without script, --enter is 1 at once, so
 * its own rule would have it already lifted. `!important`, as the stylesheet
 * may come after this, and its own animations for both must give way.
 */
export const NO_SCRIPT_CSS: Markup = madeHere(
  `[data-entrance]{${ENTER_PROPERTY}:1!important}` +
  ".hero-overlay{animation:heroOverlayFade 3s ease-in-out 1.8s both,heroNightFoot 1.2s ease-out 1.8s both!important}" +
  ".hero-moon{animation:hero-moon-set 2s cubic-bezier(0.4,0,0.6,1) 1.5s forwards!important}",
);

/**
 * Whether `entrance` (the element carrying `data-entrance`) is to play: its
 * kind's conditions hold, so its pieces are hidden and waiting, and CSS has
 * not given up on script and shown them already. When it is false the pieces
 * are on show as they are, and script must leave them be.
 */
export function entrancePlays(kind: EntranceKind, entrance: Element | null): boolean {
  if (!entrance) return false;
  try {
    if (!window.matchMedia(ENTRANCE[kind]).matches) return false;
    return getComputedStyle(entrance).getPropertyValue(ENTER_PROPERTY).trim() === "0";
  } catch {
    return false;
  }
}
