"use client";

import { useEffect } from "react";

import { EVENTS, track } from "@/lib/analytics";

/** Records that a case study was opened, once per study shown. */
export function CaseStudyTracker({ project, index, surface }: { project: string; index: number; surface: "panel" | "page" }) {
  useEffect(() => {
    track(EVENTS.caseStudyOpened, { project, project_index: index, surface });
  }, [project, index, surface]);
  return null;
}
