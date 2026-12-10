"use client";

import { useEffect, useState } from "react";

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
