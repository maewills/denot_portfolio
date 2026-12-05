"use client";

import { useEffect } from "react";

import { EVENTS, track } from "@/lib/analytics";

/** `field_note_opened`, once per note page shown (nothing without the reader's consent). */
export function FieldNoteTracker({ slug, tags }: { slug: string; tags: string[] }) {
  const joined = tags.join(",");
  useEffect(() => {
    track(EVENTS.fieldNoteOpened, { slug, tags: joined });
  }, [slug, joined]);
  return null;
}
