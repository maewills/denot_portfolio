"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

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

/**
 * Whether something shown while `open` is still drawn: from when it opens
 * until `leaveMs` after it closes, so it can fade away (its CSS reads
 * `data-leaving`) before it is taken out. With no time to leave in, at once.
 */
export function useLeaving(open: boolean, leaveMs: number): { drawn: boolean; leaving: boolean } {
  const [leaving, setLeaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    setLeaving(!open && leaveMs > 0);
  }
  useEffect(() => {
    if (!leaving) return;
    const done = window.setTimeout(() => setLeaving(false), leaveMs);
    return () => window.clearTimeout(done);
  }, [leaving, leaveMs]);
  return { drawn: open || leaving, leaving: !open && leaving };
}
