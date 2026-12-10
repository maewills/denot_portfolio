/** The visitor's ask for less motion, as a media query. */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Whether the visitor has asked for less motion, read now (browser only). */
export const prefersReducedMotion = (): boolean => window.matchMedia?.(REDUCED_MOTION).matches ?? false;
