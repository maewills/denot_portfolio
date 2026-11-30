"use client";

import { useEffect } from "react";

import { EVENTS, startAnalytics, track } from "@/lib/analytics";

/**
 * `field_note_opened`, once per note page shown. Analytics is started first:
 * on a reader's first page, this effect runs before AnalyticsProvider's, and
 * an event sent before then would be dropped. Both calls do nothing without
 * the reader's consent.
 */
export function FieldNoteTracker({ slug, tags }: { slug: string; tags: string[] }) {
  const joined = tags.join(",");
  useEffect(() => {
    startAnalytics();
    track(EVENTS.fieldNoteOpened, { slug, tags: joined });
  }, [slug, joined]);
  return null;
}
