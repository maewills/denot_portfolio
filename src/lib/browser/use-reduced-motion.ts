"use client";

import { useSyncExternalStore } from "react";

import { REDUCED_MOTION, prefersReducedMotion } from "./reduced-motion";

const subscribe = (changed: () => void) => {
  const query = window.matchMedia?.(REDUCED_MOTION);
  query?.addEventListener("change", changed);
  return () => query?.removeEventListener("change", changed);
};

/**
 * Whether the visitor has asked for less motion, kept up as they change it.
 * False on the server and on the first paint, which then follow the browser.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
