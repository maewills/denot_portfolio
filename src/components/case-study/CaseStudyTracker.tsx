"use client";

import { useEffect } from "react";

import { EVENTS, track } from "@/lib/analytics";

/**
 * Records that a case study was opened, once per study shown: a Selected
 * Work study (`kind` "study", its place in the book) or another piece of
 * work's (`kind` "entry", its place on the Work page).
 */
export function CaseStudyTracker({
  project,
  index,
  surface,
  kind = "study",
}: {
  project: string;
  index: number;
  surface: "panel" | "page";
  kind?: "study" | "entry";
}) {
  useEffect(() => {
    track(EVENTS.caseStudyOpened, { project, project_index: index, surface, kind });
  }, [project, index, surface, kind]);
  return null;
}
