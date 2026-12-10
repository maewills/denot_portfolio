// @vitest-environment node
/**
 * A case study's place in the Work page's order (src/lib/site/reading-order.ts:
 * its chapters, the case studies in each in the order set in Notion,
 * src/lib/site/book.ts, then the other work): "Case study II of VI", and the
 * piece of work that follows. And what a study shows and leaves out.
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

import { projects } from "@/lib/site/projects";
import { resolveCopy } from "@/lib/copy/slots";
import { STUDY_SLOTS } from "@/lib/copy/surfaces";
import { studyOrder } from "@/lib/site/book";
import { CaseStudyContent } from "./CaseStudyContent";

const WORDS = resolveCopy({}, STUDY_SLOTS);
const TODAY = { starboard: 1, repothem: 2, "sea-buddies": 3, "how-to-puzzle-out-ai-writing": 4, mobilefreemondays: 5, deadgoodclub: 6 };

const html = (id: string, surface: "panel" | "page", sequence?: readonly string[], sponsorUrl?: string, involvedUrl?: string, filed?: Record<string, string>) =>
  renderToStaticMarkup(<CaseStudyContent id={id} words={WORDS} surface={surface} sequence={sequence} sponsorUrl={sponsorUrl} involvedUrl={involvedUrl} filed={filed} />);

describe("a case study's Sponsor this project", () => {
  const GITHUB = "https://github.com/sponsors/maewills";

  it("goes straight to GitHub Sponsors, the mark it wears, in a new tab", () => {
    const page = html("repothem", "page", undefined, GITHUB);
    expect(page).toContain(`href="${GITHUB}"`);
    expect(page).toMatch(/href="https:\/\/github\.com\/sponsors\/maewills" target="_blank" rel="noopener" aria-label="Sponsor this project on GitHub Sponsors \(opens in a new tab\)" data-support="githubsponsors" data-support-project="repothem"/);
    expect(page).not.toContain('href="/sponsor#repothem"');
  });

  it("goes to Megan's GitHub Sponsors page when no other is given, never to an email", () => {
    const page = html("repothem", "page");
    expect(page).toContain(`href="${GITHUB}" target="_blank"`);
    expect(page).not.toContain("mailto:");
    expect(page).not.toContain('href="/sponsor#repothem"');
  });

  it("is offered on REPO THEM alone", () => {
    for (const id of ["starboard", "sea-buddies", "deadgoodclub", "mobilefreemondays", "how-to-puzzle-out-ai-writing"]) {
      expect(html(id, "page", undefined, GITHUB), id).not.toContain("Sponsor this project");
    }
  });
});

describe("a case study's way to get involved", () => {
  it("joins The Dead Good Club, or takes the Mobile Free Mondays pledge, on its own site", () => {
    const club = html("deadgoodclub", "page", undefined, undefined, "https://deadgoodclub.com/memberships");
    expect(club).toContain('href="https://deadgoodclub.com/memberships" target="_blank" rel="noopener" aria-label="Become a member, or donate (opens in a new tab)" data-support="involved" data-support-project="deadgoodclub"');
    expect(club).toContain("Become a member, or donate ↗");
    const pledge = html("mobilefreemondays", "page", undefined, undefined, "https://www.mobilefreemondays.com/pledge");
    expect(pledge).toContain("Take the pledge ↗");
  });

  it("is only for the projects that run on people joining in", () => {
    expect(html("repothem", "page", undefined, undefined, "https://example.com/")).not.toContain('data-support="involved"');
    expect(html("deadgoodclub", "page")).not.toContain('data-support="involved"');
  });
});

describe("a case study's place", () => {
  const sequence = studyOrder(TODAY).map((study) => study.id);

  it("follows the Work page: its number, and the piece of work after it", () => {
    // Indie builds: Starboard, REPO THEM, Mobile Free Mondays, The Dead Good Club
    const repo = html("repothem", "page", sequence);
    expect(repo).toContain("Case study II of VI");
    expect(repo).toContain('href="/work/mobilefreemondays"');
    expect(repo).toContain("Next study: Mobile Free Mondays<");
    expect(html("mobilefreemondays", "page", sequence)).toContain("Case study III of VI");
    // the end of a chapter leads into the next chapter's first piece, other work included
    const club = html("deadgoodclub", "page", sequence);
    expect(club).toContain("Case study IV of VI");
    expect(club).toContain('href="/work/google-retail-training"');
    // and other work leads back into the studies: Small worlds and play
    expect(html("sea-buddies", "page", sequence)).toContain("Case study V of VI");
    const ai = html("how-to-puzzle-out-ai-writing", "page", sequence);
    expect(ai).toContain("Case study VI of VI");
    expect(ai).toContain('href="/work/oracle-cards"');
  });

  it("draws its arrow once: in pencil, not written beside it", () => {
    expect(html("repothem", "page", sequence)).not.toContain("Mobile Free Mondays →");
  });

  it("moves with the chapter its Work row files it under", () => {
    // filed under Small worlds and play, Starboard is read after The Dead Good Club's chapter-mates
    const filed = { starboard: "small-worlds" };
    expect(html("deadgoodclub", "page", sequence, undefined, undefined, filed)).toContain("Case study III of VI");
    expect(html("starboard", "page", sequence, undefined, undefined, filed)).toContain("Case study IV of VI");
    expect(html("starboard", "page", sequence, undefined, undefined, filed)).toContain('href="/work/sea-buddies"');
  });

  it("filed under no chapter, comes last and leads back to the book", () => {
    const last = html("deadgoodclub", "page", sequence, undefined, undefined, { deadgoodclub: "no-such-chapter" });
    expect(last).toContain("Case study VI of VI");
    expect(last).not.toContain("Next study");
    expect(last).toContain('href="/#work"');
  });

  it("is the data file's order within each chapter with no order given", () => {
    // Indie builds, as the data file has them: Starboard, The Dead Good Club, Mobile Free Mondays, REPO THEM
    expect(projects.map((p) => p.id).slice(0, 2)).toEqual(["starboard", "deadgoodclub"]);
    expect(html("deadgoodclub", "page")).toContain("Case study II of VI");
    expect(html("deadgoodclub", "page")).toContain('href="/work/mobilefreemondays"');
  });
});

describe("what a case study shows", () => {
  it("reads the problem, then what she did, in one column", () => {
    const page = html("starboard", "page");
    const problem = page.indexOf("The problem");
    const did = page.indexOf("What I did");
    expect(problem).toBeGreaterThan(0);
    expect(did).toBeGreaterThan(problem);
    // no side-by-side grid around them: each is a block of its own
    expect(page).not.toMatch(/class="[^"]*columns/);
  });

  it("leaves the proof to the book", () => {
    for (const project of projects) {
      const page = html(project.id, "page");
      expect(page, project.id).not.toContain(project.proof.caption);
    }
  });

  it("sets its field notes' first line in the site's sprig quote", () => {
    expect(html("starboard", "page")).toMatch(/<blockquote class="[^"]*sprig-quote/);
  });
});
