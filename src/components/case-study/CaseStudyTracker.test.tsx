/**
 * `case_study_opened`, once per study shown (src/components/case-study/CaseStudyTracker.tsx).
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/analytics", () => ({ EVENTS: { caseStudyOpened: "case_study_opened" }, track }));

import { CaseStudyTracker } from "./CaseStudyTracker";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  track.mockReset();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

describe("CaseStudyTracker", () => {
  it("records a Selected Work study by default, with its place and surface, and draws nothing", () => {
    act(() => root.render(<CaseStudyTracker project="Starboard" index={2} surface="panel" />));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("case_study_opened", { project: "Starboard", project_index: 2, surface: "panel", kind: "study" });
    expect(host.innerHTML).toBe("");
  });

  it("records another piece of work's study as an entry", () => {
    act(() => root.render(<CaseStudyTracker project="Midori Note" index={0} surface="page" kind="entry" />));
    expect(track).toHaveBeenCalledWith("case_study_opened", { project: "Midori Note", project_index: 0, surface: "page", kind: "entry" });
  });

  it("records once while the same study stays shown, and again for another", () => {
    act(() => root.render(<CaseStudyTracker project="Starboard" index={2} surface="panel" />));
    act(() => root.render(<CaseStudyTracker project="Starboard" index={2} surface="panel" />));
    expect(track).toHaveBeenCalledTimes(1);
    act(() => root.render(<CaseStudyTracker project="Starboard" index={2} surface="page" />));
    act(() => root.render(<CaseStudyTracker project="Lumen" index={3} surface="page" />));
    expect(track).toHaveBeenCalledTimes(3);
  });
});
