/**
 * When the nav comes in (Nav.tsx), in seconds. Shared with the opening
 * bookmark (SeasonPrompt.tsx), which, when a change of season has started the
 * home page again with it out, comes back with its clasp, the season picker.
 */

/** The nav starts to come in: on the home page after the hero's intro has played for two seconds. */
export const navEntranceDelay = (home: boolean): number => (home ? 2.0 : 0.1);

/** The season picker fades in this long after the nav starts to, over `duration`. */
export const PICKER_IN = { after: 0.4, duration: 0.7 } as const;
