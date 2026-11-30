// @vitest-environment node
/**
 * The pages about Megan: that they say one consistent thing, and keep the
 * two promises made about them. Only hello@denot.app is ever shown, and
 * client work carries no figures.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import robots, { AI_CRAWLERS } from "@/app/robots";
import { projects } from "@/data/projects";
import { EDUCATION, EXPERIENCE, cvJsonLd } from "./cv";
import { BIO_LINKS } from "./links";
import { llmsText } from "./llms";
import {
  ORGANIZATION_ID,
  PERSON,
  PERSON_ID,
  PROFILES,
  QUESTIONS,
  SAME_AS,
  profilePageJsonLd,
  siteJsonLd,
} from "./person";
import { artJsonLd, SECTIONS } from "./art";
import {
  BOOK_STUDIES,
  CASE_STUDIES,
  THEMES,
  caseStudy,
  caseStudyJsonLd,
  neighbours,
  pageTitle,
  studiesIn,
  summaryLine,
  workUrl,
} from "./work";

const root = process.cwd();
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    return statSync(file).isDirectory() ? walk(file) : [file];
  });

/** A figure that would be a claim: a percentage, a score, a head-count. Years are not. */
const FIGURE = /\d+\s*%|\bNPS\b|\b\d{1,3}(,\d{3})+\b|\b\d+\+|\b\d+k\b|\bWAU\b|\bMAU\b/i;

describe("who the site says Megan is", () => {
  const graph = siteJsonLd()["@graph"];
  const person = graph.find((node) => node["@type"] === "Person") as Record<string, unknown>;

  it("names her in full, with her other names beside it", () => {
    expect(person.name).toBe("Megan Aileen Williams");
    expect(person.alternateName).toEqual(["Megan Williams", "Mae Wills"]);
    expect(person.givenName).toBe("Megan");
    expect(person.additionalName).toBe("Aileen");
    expect(person.familyName).toBe("Williams");
    expect(person.url).toBe("https://denot.app/about");
  });

  it("keeps the ids Field Notes' authorship points at", () => {
    expect(PERSON_ID).toBe("https://denot.app/#megan-williams");
    expect(ORGANIZATION_ID).toBe("https://denot.app/#organization");
    expect(person["@id"]).toBe(PERSON_ID);
    const studio = graph.find((node) => node["@type"] === "Organization") as Record<string, unknown>;
    expect(studio.founder).toEqual({ "@id": PERSON_ID });
  });

  it("leads with LinkedIn, Threads and Bluesky, everywhere", () => {
    expect(PROFILES.slice(0, 3).map((p) => p.id)).toEqual(["linkedin", "threads", "bluesky"]);
    expect(PROFILES.filter((p) => p.primary).map((p) => p.id)).toEqual(["linkedin", "threads", "bluesky"]);
    expect((person.sameAs as string[]).slice(0, 3)).toEqual([
      "https://www.linkedin.com/in/maewills/",
      "https://www.threads.com/@maewills",
      "https://bsky.app/profile/maewills.bsky.social",
    ]);
    expect(SAME_AS.every((url) => url.startsWith("https://"))).toBe(true);
  });

  it("answers the plain questions in sentences that stand alone", () => {
    expect(QUESTIONS[0]).toEqual({ q: "Who is Megan Aileen Williams?", a: PERSON.description });
    for (const { a } of QUESTIONS) expect(a).toMatch(/Megan Aileen Williams|hello@denot\.app/);
    const [profile, faq] = profilePageJsonLd() as Record<string, unknown>[];
    expect(profile.mainEntity).toEqual({ "@id": PERSON_ID });
    expect((faq.mainEntity as unknown[]).length).toBe(QUESTIONS.length);
  });

  it("attaches employers and education to the same person on the CV", () => {
    const subject = (cvJsonLd()[0] as Record<string, unknown>).mainEntity as Record<string, unknown>;
    expect(subject["@id"]).toBe(PERSON_ID);
    expect((subject.alumniOf as { name: string }[]).map((s) => s.name)).toContain("Cornish College of the Arts");
    expect((subject.hasOccupation as unknown[]).length).toBe(EXPERIENCE.length);
  });
});

describe("privacy", () => {
  // Spelled in two halves so this file does not trip its own check.
  const personalMail = new RegExp(`@g${"mail"}\\.`, "i");

  it("shows hello@denot.app and no other address, anywhere in the source or docs", () => {
    expect(PERSON.email).toBe("hello@denot.app");
    const files = [...walk(path.join(root, "src")), ...walk(path.join(root, "docs")), path.join(root, "README.md")];
    const offenders = files
      .filter((file) => /\.(tsx?|mts|css|md|json|txt)$/.test(file))
      .filter((file) => personalMail.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("puts no personal address in what search engines and assistants read", () => {
    const published = JSON.stringify([siteJsonLd(), profilePageJsonLd(), cvJsonLd(), artJsonLd()]) + llmsText();
    expect(published).not.toMatch(personalMail);
    const addresses = published.match(/[\w.+-]+@[\w-]+(\.[a-z]+)+/gi) ?? [];
    expect([...new Set(addresses)]).toEqual(["hello@denot.app"]);
  });

  it("gives no years for education, and no phone or street address", () => {
    for (const q of EDUCATION) expect(q.year).toBeUndefined();
    const published = JSON.stringify([siteJsonLd(), cvJsonLd()]);
    expect(published).not.toMatch(/telephone|streetAddress|postalCode|birthDate/);
  });
});

describe("client work is low key", () => {
  const clientStudies = CASE_STUDIES.filter((s) => s.clientWork);

  it("covers the Google, Waymo and Chromebook work", () => {
    expect(clientStudies.map((s) => s.slug)).toEqual(["google-retail-training", "waymo-learning-journeys", "learn-chromebook"]);
  });

  it("carries no figures, on the pages or in structured data", () => {
    for (const study of clientStudies) {
      const words = [study.tagline, study.summary, study.brief ?? "", ...study.did, ...study.outcomes].join(" ");
      expect(words, study.slug).not.toMatch(FIGURE);
      expect(JSON.stringify(caseStudyJsonLd(study)), study.slug).not.toMatch(FIGURE);
    }
  });

  it("keeps the client's name out of titles, which travel furthest", () => {
    for (const study of clientStudies) {
      expect(pageTitle(study)).not.toMatch(/Google|Waymo|Chromebook|Quadmark/);
    }
    expect(pageTitle(caseStudy("starboard")!)).toContain("Starboard");
  });

  it("carries no figures in the CV's jobs for employers and clients", () => {
    for (const job of EXPERIENCE.filter((j) => !j.founded)) {
      expect(job.summary.join(" "), job.organisation).not.toMatch(FIGURE);
    }
    expect(llmsText()).not.toMatch(FIGURE);
  });
});

describe("the portfolio", () => {
  it("has nine case studies, each in a theme, each with its own address", () => {
    expect(CASE_STUDIES).toHaveLength(9);
    expect(new Set(CASE_STUDIES.map((s) => s.slug)).size).toBe(9);
    for (const study of CASE_STUDIES) {
      expect(THEMES.some((t) => t.id === study.theme), study.slug).toBe(true);
      expect(study.slug).toMatch(/^[a-z0-9-]+$/);
      expect(workUrl(study)).toBe(`/work/${study.slug}`);
      expect(summaryLine(study).length).toBeLessThanOrEqual(158);
      expect(study.did.length).toBeGreaterThan(0);
      expect(study.outcomes.length).toBeGreaterThan(0);
    }
    expect(THEMES.flatMap((t) => studiesIn(t.id))).toHaveLength(9);
  });

  it("walks round the case studies, wrapping at both ends", () => {
    const first = CASE_STUDIES[0];
    const last = CASE_STUDIES[CASE_STUDIES.length - 1];
    expect(neighbours(first.slug)!.previous.slug).toBe(last.slug);
    expect(neighbours(last.slug)!.next.slug).toBe(first.slug);
    expect(neighbours("no-such-thing")).toBeUndefined();
  });

  it("fills the home page's book from the same case studies", () => {
    expect(BOOK_STUDIES.map((s) => s.slug)).toEqual([
      "starboard",
      "the-dead-good-club",
      "google-retail-training",
      "world-zombie-day-london",
    ]);
    expect(projects.map((p) => p.name)).toEqual(BOOK_STUDIES.map((s) => s.name));
    for (const project of projects) {
      expect(project.outcomes.length).toBeGreaterThan(0);
      expect(project.problem.length).toBeGreaterThan(0);
    }
  });

  it("credits each case study to her", () => {
    const [work, trail] = caseStudyJsonLd(caseStudy("starboard")!) as Record<string, unknown>[];
    expect(work.creator).toEqual({ "@id": PERSON_ID });
    expect(work.url).toBe("https://denot.app/work/starboard");
    expect((trail.itemListElement as { name: string }[]).map((s) => s.name)).toEqual(["Denot", "Work", "Starboard Daily Vision Board"]);
  });
});

describe("the art page", () => {
  it("credits the drawings as made with AI tools, and marks nothing else as an artwork", () => {
    const [collection] = artJsonLd() as Record<string, unknown>[];
    const parts = collection.hasPart as { artMedium: string; creator: unknown }[];
    expect(parts.length).toBeGreaterThan(0);
    for (const part of parts) {
      expect(part.artMedium).toBe("AI-assisted image-making");
      expect(part.creator).toEqual({ "@id": PERSON_ID });
    }
    // The drawn plates are ornament: a section with no pictures claims none.
    for (const section of SECTIONS) expect(section.pictures).toEqual([]);
  });
});

describe("AI search", () => {
  it("lets the assistants' crawlers in by name, and keeps them out of the private paths", () => {
    const rules = robots().rules as { userAgent: string | string[]; allow: string; disallow: string[] }[];
    const named = rules.find((rule) => Array.isArray(rule.userAgent))!;
    expect(named.userAgent).toEqual([...AI_CRAWLERS]);
    expect(named.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot"]));
    for (const rule of rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toEqual(["/ingest/", "/api/"]);
    }
  });

  it("describes her and links every page in llms.txt", () => {
    const text = llmsText([{ title: "A note", path: "/field-notes/a-note", description: "About something" }]);
    expect(text.startsWith("# Megan Aileen Williams\n\n> Megan Aileen Williams is")).toBe(true);
    for (const page of ["/about", "/cv", "/work", "/art", "/links", "/field-notes/a-note"]) {
      expect(text).toContain(`(https://denot.app${page})`);
    }
    for (const study of CASE_STUDIES) expect(text).toContain(`(https://denot.app/work/${study.slug})`);
    expect(text).toContain("### Who is Megan Aileen Williams?");
    expect(text).not.toContain("/merge");
  });
});

describe("the link-in-bio page", () => {
  it("features the work first and ends on hello", () => {
    expect(BIO_LINKS[0]).toMatchObject({ href: "/work", featured: true });
    expect(BIO_LINKS.at(-1)!.href).toBe("mailto:hello@denot.app");
    expect(BIO_LINKS.filter((link) => link.featured)).toHaveLength(1);
    expect(BIO_LINKS.some((link) => link.href.includes("merge"))).toBe(false);
  });
});
