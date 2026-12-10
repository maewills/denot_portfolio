// @vitest-environment node
/**
 * The case study of a piece of work outside the Selected Work book
 * (EntryStudyContent): what it shows, what it leaves out, its chapter, and
 * the study that follows it in the Work page's order.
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

import { entriesWithWords, themesWithWords } from "@/lib/copy/portfolio";
import { resolveCopy, type SiteCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { ENTRIES } from "@/lib/site/portfolio";
import { EntryStudyContent, entryOrder } from "./EntryStudyContent";

const words = (copy: SiteCopy = {}) => resolveCopy(copy, ENTRY_STUDY_SLOTS);
const html = (slug: string, surface: "panel" | "page" = "page", copy: SiteCopy = {}, filed = {}) =>
  renderToStaticMarkup(<EntryStudyContent slug={slug} words={words(copy)} surface={surface} filed={filed} />);
/** The figures client work must never show (site.test.ts keeps the same rule). */
const FIGURE = /\d+\s*%|\bNPS\b|\b\d{1,3},\d{3}\b/;

describe("another piece of work's case study", () => {
  it("tells the work: its chapter, name, line, facts, pictures, what she did and what came of it", () => {
    const page = html("google-retail-training");
    expect(page).toContain("Case study · Learning journeys at scale");
    expect(page).toMatch(/<h1[^>]*>Google Retail Training<\/h1>/);
    expect(page).toContain("A learning programme people come back to");
    // the facts card: kind, role and, for client work, the client
    for (const fact of ["Learning programme", "Digital Experience Designer and Enablement Lead", "Client", "Google, via Quadmark"]) expect(page).toContain(fact);
    // its pictures, and whose they are
    expect(page).toContain("Images: Google");
    expect(page).toContain("What I did");
    expect(page).toContain("Certification pathways");
    expect(page).toContain("What came of it");
    expect(page).toContain("The programme expanded globally after the initial launch.");
    // no figures in the words a reader sees (the markup's sizes are not words)
    expect(page.replace(/<[^>]+>/g, " ")).not.toMatch(FIGURE);
  });

  it("is made only of what is known: no year, stack, problem, proof or field notes of its own", () => {
    for (const entry of ENTRIES) {
      const page = html(entry.slug);
      for (const missing of ["Built with", "The problem", "Field notes", "What I&#x27;d do next", ">Year<"]) expect(page, `${entry.slug} ${missing}`).not.toContain(missing);
    }
    // her own work names no client
    expect(html("oracle-cards")).not.toContain(">Client<");
  });

  it("links out to work that can be visited, from its pictures and its ends", () => {
    const oracle = html("oracle-cards");
    expect(oracle.match(/href="https:\/\/oracle\.starboardmanifest\.com\/"/g)).toHaveLength(3);
    expect(oracle).toContain("Visit oracle.starboardmanifest.com (opens in a new tab)");
    // training behind a log-in links nowhere
    expect(html("waymo-learning-journeys")).not.toContain('target="_blank"');
  });

  it("leads on to the next piece of work in the Work page's order, and from the last back to the Work page", () => {
    const t = makeT(words());
    const order = entryOrder(entriesWithWords(t), themesWithWords(t)).map((entry) => entry.slug);
    expect(order).toEqual(["google-retail-training", "waymo-learning-journeys", "learn-chromebook", "oracle-cards", "world-zombie-day-london"]);
    expect(html("learn-chromebook")).toContain('href="/work/oracle-cards"');
    expect(html("learn-chromebook")).toContain("Next study: The Sailor&#x27;s Oracle →");
    const last = html("world-zombie-day-london");
    expect(last).not.toContain("Next study");
    expect(last).toContain('href="/work#world-zombie-day-london"');
    expect(last).toContain("Back to all work");
    // a panel leads on too, but never to a page of its own when it is the last
    expect(html("world-zombie-day-london", "panel")).not.toContain("Back to all work");
    expect(html("oracle-cards", "panel")).toMatch(/<h2[^>]*>The Sailor&#x27;s Oracle<\/h2>/);
  });

  it("follows Notion: its words, and the chapter its Work row files it under", () => {
    const page = html("world-zombie-day-london", "page", { "portfolio.entry.world-zombie-day-london.name": "Zombie Day London" }, { "world-zombie-day-london": "learning-journeys" });
    expect(page).toMatch(/<h1[^>]*>Zombie Day London<\/h1>/);
    expect(page).toContain("Case study · Learning journeys at scale");
    // filed under an earlier chapter, it is read sooner: The Sailor's Oracle now comes after it
    expect(page).toContain('href="/work/oracle-cards"');
  });

  it("is nothing for a slug that is not a piece of work", () => {
    expect(html("starboard")).toBe("");
    expect(html("no-such-work")).toBe("");
  });
});
