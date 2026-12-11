/**
 * When the opening bookmark (SeasonPrompt.tsx) comes, how long it stays out while the
 * visitor goes on browsing without answering it, and what counts as going
 * on browsing. Escape and changing season put it away at once; these are
 * only for rolling it up as the visitor browses on. Kept apart from the
 * component so the end-to-end tests can read them too. docs/seasons.md
 * gives the reasons for each number.
 */

/** It comes once the hero's night-to-day opening has finished (Hero.tsx: 5.5 s). */
export const PROMPT_AFTER_MS = 5600;

/** With reduced motion there is no opening to wait for, only a moment. */
export const REDUCED_AFTER_MS = 1200;

/** After the cookie banner is answered, a breath before the leaf flies. */
export const AFTER_BANNER_MS = 400;

/** After the leaf lands, the picker pulses this long before the bookmark comes. */
export const PING_BEFORE_MS = 300;

/**
 * Going on browsing rolls it up only once it has been out this long (ms),
 * whatever the visitor does meanwhile. It unrolls and settles in 2.7 s,
 * which leaves over five still seconds to read its dozen words: two or
 * three times what they take.
 */
export const STAY_MS = 8000;

/**
 * And only on the visitor's third action on the page (a scroll, a click
 * elsewhere, Tab out of it): one or two can be a glance at what it covers.
 * A visitor keeping still is reading it, or taking their time: it stays.
 */
export const ROLL_UP_ON_ACTION = 3;

/**
 * What runs together, with no pause this long between (ms), is one action:
 * a wheel's notches and the smooth scroll they set going, a flick and its
 * glide, a click and the focus or the scroll it brings.
 */
export const ACTION_GAP_MS = 400;

/** A scroll counts as an action once it has gone this far, either way (px): less is a nudge. */
export const SCROLL_AWAY_PX = 48;
