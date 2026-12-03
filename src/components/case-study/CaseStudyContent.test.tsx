// @vitest-environment node
/**
 * A case study's place in the reading order set in Notion
 * (src/lib/site/book.ts): "Case study II of VI", and the study that follows.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/analytics", () => ({ EVENTS: { caseStudyOpened: "case_study_opened" }, track: () => {} }));

import { projects } from "@/data/projects";
import { resolveCopy } from "@/lib/copy/slots";
import { STUDY_SLOTS } from "@/lib/copy/surfaces";
import { studyOrder } from "@/lib/site/book";
import { CaseStudyContent } from "./CaseStudyContent";

const WORDS = resolveCopy({}, STUDY_SLOTS);
const TODAY = { starboard: 1, repothem: 2, "sea-buddies": 3, "how-to-puzzle-out-ai-writing": 4, mobilefreemondays: 5, deadgoodclub: 6 };

const html = (id: string, surface: "panel" | "page", sequence?: readonly string[]) =>
  renderToStaticMarkup(<CaseStudyContent id={id} words={WORDS} surface={surface} sequence={sequence} />);

describe("a case study's place", () => {
  it("follows the order set in Notion: its number, and the study after it", () => {
    const sequence = studyOrder(TODAY).map((study) => study.id);
    const repo = html("repothem", "page", sequence);
    expect(repo).toContain("Case study II of VI");
    expect(repo).toContain('href="/work/sea-buddies"');
    expect(repo).toContain("Next study: Sea-Buddies →");
    // the last in the order leads back to the book
    const last = html("deadgoodclub", "page", sequence);
    expect(last).toContain("Case study VI of VI");
    expect(last).not.toContain("Next study");
    expect(last).toContain('href="/#work"');
  });

  it("goes on from the book to the studies left out of it", () => {
    // Mobile Free Mondays has no number: it comes after the numbered ones
    const sequence = studyOrder({ starboard: 1, deadgoodclub: 2 }).map((study) => study.id);
    expect(html("deadgoodclub", "panel", sequence)).toContain(`Next study: ${projects.find((p) => p.id === sequence[2])!.name} →`);
    expect(html("starboard", "panel", sequence)).toContain("Case study I of VI");
  });

  it("is the data file's order with no order given", () => {
    expect(html(projects[1].id, "page")).toContain("Case study II of VI");
    expect(html(projects[1].id, "page")).toContain(`Next study: ${projects[2].name} →`);
  });
});
