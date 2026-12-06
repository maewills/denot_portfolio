/**
 * A case study opened from inside the site: the study as a panel over the
 * page, its dialog named by the study's title and its way back in the
 * study's words, and a 404 for an id that is no piece of work.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("@/lib/analytics", () => ({ EVENTS: { caseStudyOpened: "case_study_opened" }, track: () => {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
// the panel's own focus and motion are tested with it; here, what it is handed
vi.mock("@/components/case-study/CaseStudyOverlay", () => ({
  CaseStudyOverlay: ({ name, titleId, backLabel, children }: { name: string; titleId: string; backLabel: string; children: ReactNode }) => (
    <div data-overlay={name} data-title-id={titleId} data-back={backLabel}>
      {children}
    </div>
  ),
}));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { projects } from "@/lib/site/projects";
import { ENTRIES } from "@/lib/site/portfolio";
import WorkPanel from "./page";

function given(copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workWords: {}, workPictures: {}, artPictures: {}, artOff: [] };
}

const props = (id: string) => ({ params: Promise.resolve({ id }) });

async function draw(id: string) {
  document.body.innerHTML = renderToStaticMarkup(await WorkPanel(props(id)));
  return document.querySelector("[data-overlay]")!;
}

describe("a case study's panel", () => {
  it("opens a Selected Work's study, its title the one the dialog is named by", async () => {
    given();
    const project = projects[0];
    const name = DEFAULT_COPY[`book.project.${project.id}.name` as keyof typeof DEFAULT_COPY];
    const overlay = await draw(project.id);
    expect(overlay.getAttribute("data-overlay")).toBe(name);
    expect(overlay.getAttribute("data-back")).toBe(DEFAULT_COPY["study.back"]);
    const titleId = overlay.getAttribute("data-title-id")!;
    expect(document.getElementById(titleId)?.textContent).toBe(name);
    // a panel's title sits under the page it is over
    expect(document.querySelector("h1")).toBeNull();
  });

  it("opens another piece of work's study the same way", async () => {
    given();
    const entry = ENTRIES[0];
    const overlay = await draw(entry.slug);
    expect(overlay.querySelector(`[data-entry="${entry.slug}"]`)).not.toBeNull();
    expect(document.getElementById(overlay.getAttribute("data-title-id")!)?.textContent).toBe(overlay.getAttribute("data-overlay"));
  });

  it("labels its way back in Notion's words when it has them", async () => {
    given({ "study.back": "Close the study" });
    expect((await draw(projects[0].id)).getAttribute("data-back")).toBe("Close the study");
  });

  it("is a 404 for an id that is no piece of work", async () => {
    given();
    await expect(WorkPanel(props("not-a-piece-of-work"))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
