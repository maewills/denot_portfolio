import { existsSync } from "node:fs";
import { join } from "node:path";
// @vitest-environment node
/**
 * The pages about Megan: that they say one consistent thing, and keep the
 * promises made about them. Only hello@denot.app is ever shown, client work
 * carries no figures, and every word is a Site Copy slot Notion can replace.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import robots, { AI_CRAWLERS } from "@/app/robots";
import { hasIcon } from "@/components/SocialIcon";
import { projects } from "@/data/projects";
import { entryMetadata, personJsonLd, sitePageMetadata, structuredData } from "@/lib/copy/metadata";
import {
  artSectionsWithWords,
  bioLinksWithWords,
  cvWithWords,
  cvWorkWithWords,
  drawingsWithWords,
  entriesWithWords,
  pagesCopyDefaults,
  shotAlt,
  personWithWords,
  profilesWithWords,
  themesWithWords,
  type PageKey,
} from "@/lib/copy/pages";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { copyText } from "@/lib/copy/slots";
import { DRAWINGS, SECTIONS } from "./art";
import { CV } from "./cv";
import { artJsonLd, cvJsonLd, profilePageJsonLd, workIndexJsonLd } from "./jsonld";
import { BIO_LINKS } from "./links";
import { llmsText } from "./llms";
import { ORGANIZATION_ID, PERSON, PERSON_ID, PROFILES, SAME_AS } from "./person";
import type { FieldNote } from "@/lib/notion/posts";
import { CV_WORK, ENTRIES, THEMES, caseStudyUrl, entryUrl } from "./portfolio";

const root = process.cwd();
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    return statSync(file).isDirectory() ? walk(file) : [file];
  });

/** The code's own words, as a reader with nothing in Notion. */
const defaults = (key: PageKey) => pagesCopyDefaults()[key];
const NO_NOTION = {};
const EMPTY = { copy: NO_NOTION, pictures: {} };

/** A figure that would be a claim: a percentage, a score, a head-count. Years are not. */
const FIGURE = /\d+\s*%|\bNPS\b|\b\d{1,3}(,\d{3})+\b|\b\d+\+|\b\d+k\b|\bWAU\b|\bMAU\b/i;

describe("who the site says Megan is", () => {
  const graph = structuredData(NO_NOTION)["@graph"] as Record<string, unknown>[];
  const person = graph.find((node) => node["@type"] === "Person")!;

  it("names her in full, with her other names beside it", () => {
    expect(person.name).toBe("Megan Aileen Williams");
    expect(person.alternateName).toEqual(["Megan Williams"]);
    expect(person.givenName).toBe("Megan");
    expect(person.additionalName).toBe("Aileen");
    expect(person.familyName).toBe("Williams");
    expect(person.jobTitle).toBe("Product, UX and Web Designer");
    expect(person.url).toBe("https://denot.app/about");
  });

  it("keeps the ids Field Notes' authorship points at", () => {
    expect(PERSON_ID).toBe("https://denot.app/#megan-williams");
    expect(ORGANIZATION_ID).toBe("https://denot.app/#organization");
    expect(person["@id"]).toBe(PERSON_ID);
    const studio = graph.find((node) => node["@type"] === "Organization")!;
    expect(studio.founder).toEqual({ "@id": PERSON_ID });
  });

  it("leads with GitHub, then LinkedIn and Threads, everywhere", () => {
    expect(PROFILES.map((p) => p.id)).toEqual(["github", "linkedin", "threads", "bluesky"]);
    expect(PROFILES.filter((p) => p.primary).map((p) => p.id)).toEqual(["github", "linkedin", "threads"]);
    expect((person.sameAs as string[]).slice(0, 4)).toEqual([
      "https://github.com/maewills",
      "https://www.linkedin.com/in/maewills/",
      "https://www.threads.com/@maewills",
      "https://bsky.app/profile/maewills.bsky.social",
    ]);
    expect(SAME_AS.every((url) => url.startsWith("https://"))).toBe(true);
  });

  it("has a mark for every profile, for the footer and the link-in-bio page", () => {
    for (const profile of PROFILES) expect(hasIcon(profile.id), profile.id).toBe(true);
  });

  it("answers the plain questions in sentences that stand alone", () => {
    expect(PERSON.questions[0]).toEqual({ q: "Who is Megan Aileen Williams?", a: PERSON.description });
    for (const { a } of PERSON.questions) expect(a).toMatch(/Megan Aileen Williams|hello@denot\.app/);
    const [profile, faq] = profilePageJsonLd(NO_NOTION) as Record<string, unknown>[];
    expect(profile.mainEntity).toEqual({ "@id": PERSON_ID });
    expect((faq.mainEntity as unknown[]).length).toBe(PERSON.questions.length);
  });

  it("attaches employers and education to the same person on the CV", () => {
    const subject = (cvJsonLd(NO_NOTION)[0] as Record<string, unknown>).mainEntity as Record<string, unknown>;
    expect(subject["@id"]).toBe(PERSON_ID);
    expect((subject.alumniOf as { name: string }[]).map((s) => s.name)).toContain("Cornish College of the Arts");
    const roles = subject.hasOccupation as { startDate: string; endDate?: string }[];
    expect(roles).toHaveLength(CV.experience.length);
    // a job still held has no end date
    expect(roles[0].endDate).toBeUndefined();
    expect(roles[2]).toMatchObject({ startDate: "2021", endDate: "2026" });
  });

  it("gives each page its own title, her bio on About, and a share picture whatever Notion holds", () => {
    const about = sitePageMetadata(EMPTY, "about", "/about", "profile");
    expect(about.title).toBe("Megan Aileen Williams · Founder, Builder, Designer & Artist");
    expect(about.description).toBe(PERSON.description);
    expect(about.alternates).toEqual({ canonical: "/about" });
    expect(about.openGraph).toMatchObject({ type: "profile", url: "/about", images: [{ url: "https://denot.app/opengraph-image" }] });
    for (const page of ["cv", "portfolio", "art", "links"] as const) {
      const meta = sitePageMetadata(EMPTY, page, `/${page}`);
      expect(String(meta.title)).toContain("Megan Aileen Williams");
      expect((meta.twitter as { images: unknown[] }).images).toHaveLength(1);
    }
  });
});

describe("the words made from the pages' data files", () => {
  it("rebuild the data files exactly, so moving them into slots changed nothing", () => {
    expect(personWithWords(defaults)).toEqual({
      roles: PERSON.roles,
      jobTitle: PERSON.jobTitle,
      description: PERSON.description,
      tagline: PERSON.tagline,
      knowsAbout: PERSON.knowsAbout,
      facets: PERSON.facets,
      questions: PERSON.questions,
    });
    expect(profilesWithWords(defaults)).toEqual(PROFILES);
    expect(cvWithWords(defaults)).toEqual(CV);
    expect(cvWorkWithWords(defaults)).toEqual(CV_WORK);
    expect(themesWithWords(defaults)).toEqual(THEMES);
    expect(entriesWithWords(defaults)).toEqual(ENTRIES);
    expect(drawingsWithWords(defaults)).toEqual(DRAWINGS);
    expect(artSectionsWithWords(defaults)).toEqual(SECTIONS);
    expect(bioLinksWithWords(defaults)).toEqual(BIO_LINKS);
  });

  it("are all in the registry, none of them empty", () => {
    for (const [key, words] of Object.entries(pagesCopyDefaults())) {
      expect(DEFAULT_COPY[key as PageKey], key).toBe(words);
      expect(words.trim(), key).not.toBe("");
    }
  });

  it("follow Notion's words, on the page and in structured data alike", () => {
    const copy = { "profile.jobTitle": "Designer, from Notion", "profile.role.2": "", "cv.job.3.title": "Lead, from Notion" };
    const t = (key: PageKey) => copyText(copy, key);
    expect(personWithWords(t).jobTitle).toBe("Designer, from Notion");
    // a ticked row left blank drops a role, as a list item may
    expect(personWithWords(t).roles).toEqual(["Founder", "Designer", "Artist"]);
    expect(cvWithWords(t).experience[2].title).toBe("Lead, from Notion");
    expect(personJsonLd(copy).jobTitle).toBe("Designer, from Notion");
  });
});

describe("privacy", () => {
  // Spelled in two halves so this file does not trip its own check.
  const personalMail = new RegExp(`@g${"mail"}\\.`, "i");
  const published = () =>
    JSON.stringify([structuredData(NO_NOTION), profilePageJsonLd(NO_NOTION), cvJsonLd(NO_NOTION), artJsonLd(NO_NOTION), workIndexJsonLd(NO_NOTION)]) +
    llmsText(NO_NOTION) +
    JSON.stringify(DEFAULT_COPY);

  it("shows hello@denot.app and no other address, anywhere in the source or docs", () => {
    expect(PERSON.email).toBe("hello@denot.app");
    const files = [...walk(path.join(root, "src")), ...walk(path.join(root, "docs")), path.join(root, "README.md")];
    const offenders = files
      .filter((file) => /\.(tsx?|mts|css|md|json|txt)$/.test(file))
      .filter((file) => personalMail.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("puts no personal address in what search engines, assistants and Notion's seed read", () => {
    expect(published()).not.toMatch(personalMail);
    const addresses = (text: string) => [...new Set(text.match(/[\w.+-]+@[\w-]+(\.[a-z]+)+/gi) ?? [])];
    // the whole site only ever names addresses at denot.app (the legal pages have their own)…
    for (const address of addresses(published())) expect(address).toMatch(/@denot\.app$/);
    // …and the pages about Megan name one
    const pages = Object.entries(pagesCopyDefaults()).map(([, words]) => words).join(" ") + llmsText(NO_NOTION) + JSON.stringify([structuredData(NO_NOTION), cvJsonLd(NO_NOTION)]);
    expect(addresses(pages)).toEqual(["hello@denot.app"]);
  });

  it("gives no years for education, and no phone or street address", () => {
    for (const q of CV.education) expect(JSON.stringify(q)).not.toMatch(/\d{4}/);
    expect(published()).not.toMatch(/telephone|streetAddress|postalCode|birthDate/);
  });
});

describe("client work is low key", () => {
  const client = ENTRIES.filter((entry) => entry.clientWork);

  it("covers the Google, Waymo and Chromebook work", () => {
    expect(client.map((entry) => entry.slug)).toEqual(["google-retail-training", "waymo-learning-journeys", "learn-chromebook"]);
    for (const entry of client) expect(entry.client).toMatch(/via Quadmark$/);
  });

  it("shows each piece of work on a computer and a phone, from real files", () => {
    for (const entry of ENTRIES) {
      expect(existsSync(join(process.cwd(), "public", entry.image)), entry.slug).toBe(true);
      for (const shot of Object.values(entry.shots ?? {})) {
        expect(existsSync(join(process.cwd(), "public", shot!.src)), shot!.src).toBe(true);
        expect(shot!.width).toBeGreaterThan(0);
        expect(shot!.height).toBeGreaterThan(0);
        expect(shot!.alt.length).toBeGreaterThan(12);
        expect(shot!.alt).not.toMatch(FIGURE);
      }
    }
    // every piece has both screens, and client work says whose pictures they are
    for (const entry of ENTRIES) {
      expect(entry.shots?.desktop, entry.slug).toBeTruthy();
      expect(entry.shots?.phone, entry.slug).toBeTruthy();
    }
    expect(Object.fromEntries(client.map((entry) => [entry.slug, entry.credit]))).toEqual({
      "google-retail-training": "Images: Google",
      "waymo-learning-journeys": "Images: Waymo",
      "learn-chromebook": "Images: Google",
    });
    for (const project of projects) {
      expect(project.shots?.desktop, project.id).toBeTruthy();
      expect(project.shots?.phone, project.id).toBeTruthy();
      for (const shot of Object.values(project.shots ?? {})) expect(existsSync(join(process.cwd(), "public", shot!.src)), shot!.src).toBe(true);
    }
  });

  it("gives each picture its file's real size, so the page saves it room without a jump", async () => {
    const shots = [...ENTRIES, ...projects].flatMap((item) => Object.values(item.shots ?? {}));
    expect(shots.length).toBeGreaterThan(20);
    for (const shot of shots) {
      const { width, height } = await sharp(join(process.cwd(), "public", shot!.src)).metadata();
      expect({ width, height }, shot!.src).toEqual({ width: shot!.width, height: shot!.height });
    }
  });

  it("gives every piece of work a row for each screen's picture, so one can be added from Notion", () => {
    const defaults = pagesCopyDefaults();
    for (const entry of ENTRIES)
      for (const device of ["desktop", "phone"]) expect(defaults[`portfolio.entry.${entry.slug}.shot.${device}` as PageKey], `${entry.slug} ${device}`).toBeTruthy();
    // a frame with a file carries its words; one without, words to fill when a picture is added
    expect(defaults["portfolio.entry.google-retail-training.shot.phone" as PageKey]).toMatch(/^A Google Home Highlights lesson/);
    expect(shotAlt("Google Retail Training", "phone")).toBe("Google Retail Training, on a phone");
    expect(shotAlt("Compute with Google", "desktop")).toBe("Compute with Google, on a computer");
  });

  it("links each piece of client work to its case study in Field Notes", () => {
    expect(Object.fromEntries(client.map((entry) => [entry.slug, entry.caseStudy]))).toEqual({
      "google-retail-training": "made-by-google-learning-ideas-working-experiences",
      "waymo-learning-journeys": "waymou-connected-learning-journey",
      "learn-chromebook": "awareness-to-ambassadorship-connected-learning-journey",
    });
    // each a note's address as Notion's Slug makes one, and no two alike
    const studies = ENTRIES.flatMap((entry) => (entry.caseStudy ? [entry.caseStudy] : []));
    for (const slug of studies) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(new Set(studies).size).toBe(studies.length);
  });

  it("links to a case study only while its note is live, so a plate never leads to a missing page", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    const note = (slug: string, over: Partial<FieldNote> = {}): FieldNote => ({
      id: `id-${slug}`,
      title: slug,
      slug,
      description: "",
      created: "2026-09-01T09:00:00.000Z",
      lastEdited: "2026-09-01T09:00:00.000Z",
      tags: [],
      featured: false,
      font: "default",
      fullWidth: false,
      ...over,
    });
    const waymo = ENTRIES.find((entry) => entry.slug === "waymo-learning-journeys")!;
    const oracle = ENTRIES.find((entry) => entry.slug === "oracle-cards")!;
    expect(caseStudyUrl(waymo, [note("small-spells"), note("waymou-connected-learning-journey")], now)).toBe("/field-notes/waymou-connected-learning-journey");
    // published today, it links; dated ahead, not until that day
    expect(caseStudyUrl(waymo, [note("waymou-connected-learning-journey", { date: "2026-12-04" })], now)).toBe("/field-notes/waymou-connected-learning-journey");
    expect(caseStudyUrl(waymo, [note("waymou-connected-learning-journey", { date: "2026-12-05" })], now)).toBeUndefined();
    // no note at that address (unticked, renamed, or Notion unreachable): no link
    expect(caseStudyUrl(waymo, [note("waymo")], now)).toBeUndefined();
    expect(caseStudyUrl(waymo, [], now)).toBeUndefined();
    // work with no case study links nowhere, whatever the notes
    expect(caseStudyUrl(oracle, [note("oracle-cards")], now)).toBeUndefined();
  });

  it("links an entry only to a live https address", () => {
    for (const entry of ENTRIES.filter((e) => e.site)) expect(entry.site!.url, entry.slug).toMatch(/^https:\/\//);
    expect(ENTRIES.find((entry) => entry.slug === "oracle-cards")?.site?.url).toBe("https://oracle.starboardmanifest.com/");
  });

  it("carries no figures", () => {
    for (const entry of client) {
      const words = [entry.tagline, entry.summary, ...entry.did, ...entry.outcomes].join(" ");
      expect(words, entry.slug).not.toMatch(FIGURE);
    }
    for (const work of CV_WORK.filter((w) => client.some((entry) => entry.slug === w.ref))) expect(work.summary, work.ref).not.toMatch(FIGURE);
  });

  it("has a case study of its own, kept low key: no title or share card names a client, and search engines leave it out", () => {
    const ids = projects.map((project) => project.id);
    for (const entry of client) expect(ids).not.toContain(entry.slug);
    for (const entry of entriesWithWords(defaults).filter((e) => e.clientWork)) {
      const meta = entryMetadata(EMPTY, entry, entryUrl(entry));
      const shown = JSON.stringify({ title: meta.title, description: meta.description, openGraph: meta.openGraph, twitter: meta.twitter });
      expect(shown, entry.slug).not.toMatch(/Google|Waymo|Chromebook|Quadmark/);
      expect(meta.title, entry.slug).toBe(`${entry.kind}: case study - Denot`);
      expect(meta.robots, entry.slug).toEqual({ index: false, follow: true, googleBot: { index: false, follow: true } });
    }
    // the rest of the work's case studies are found like any other
    const oracle = entriesWithWords(defaults).find((entry) => entry.slug === "oracle-cards")!;
    const meta = entryMetadata(EMPTY, oracle, entryUrl(oracle));
    expect(meta.title).toBe("The Sailor's Oracle: case study - Denot");
    expect(meta.description).toBe("Sixteen cards from sailor tattoo lore");
    expect(meta.alternates).toEqual({ canonical: "/work/oracle-cards" });
    expect(meta.robots).toBeUndefined();
    for (const page of ["about", "cv", "portfolio", "art", "links"] as const) {
      expect(String(sitePageMetadata(EMPTY, page, "/").title)).not.toMatch(/Google|Waymo|Chromebook|Quadmark/);
    }
  });

  it("carries no figures in the CV's jobs for employers and clients", () => {
    for (const job of CV.experience.filter((j) => !j.founded)) {
      expect(job.summary.join(" "), job.organisation).not.toMatch(FIGURE);
    }
  });
});

describe("the Work page", () => {
  it("files every case study and every entry under one theme", () => {
    const filed = THEMES.flatMap((theme) => theme.projects);
    expect([...filed].sort()).toEqual(projects.map((project) => project.id).sort());
    expect(new Set(filed).size).toBe(filed.length);
    for (const entry of ENTRIES) expect(THEMES.some((theme) => theme.id === entry.theme), entry.slug).toBe(true);
    // an entry's case study shares the case studies' address (/work/<id>): its slug must never be one of theirs
    const ids = new Set(projects.map((project) => project.id));
    for (const entry of ENTRIES) {
      expect(entry.slug).toMatch(/^[a-z0-9-]+$/);
      expect(ids.has(entry.slug), entry.slug).toBe(false);
    }
  });

  it("points each line of the CV's selected work at a case study or an entry", () => {
    expect(CV_WORK).toHaveLength(9);
    for (const work of CV_WORK) {
      const known = projects.some((project) => project.id === work.ref) || ENTRIES.some((entry) => entry.slug === work.ref);
      expect(known, work.ref).toBe(true);
    }
  });

  it("lists the case studies, then the other work, as hers", () => {
    const [collection] = workIndexJsonLd(NO_NOTION) as Record<string, unknown>[];
    expect(collection.author).toEqual({ "@id": PERSON_ID });
    const items = (collection.mainEntity as { itemListElement: { url: string }[] }).itemListElement.map((item) => item.url);
    expect(items).toHaveLength(projects.length + ENTRIES.length);
    expect(items).toContain("https://denot.app/work/starboard");
    expect(items).toContain("https://denot.app/work/google-retail-training");
  });
});

describe("the art page", () => {
  it("credits the drawings as made with AI tools, and marks nothing else as an artwork", () => {
    const [collection] = artJsonLd(NO_NOTION) as Record<string, unknown>[];
    const parts = collection.hasPart as { artMedium: string; creator: unknown }[];
    expect(parts).toHaveLength(DRAWINGS.length);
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

  it("describes her and links every page in llms.txt, in Notion's words where it has them", () => {
    const text = llmsText(NO_NOTION, [{ title: "A note", path: "/field-notes/a-note", description: "About something" }]);
    expect(text.startsWith("# Megan Aileen Williams\n\n> Megan Aileen Williams is")).toBe(true);
    for (const page of ["/about", "/cv", "/work", "/art", "/links", "/field-notes/a-note"]) {
      expect(text).toContain(`(https://denot.app${page})`);
    }
    for (const project of projects) expect(text).toContain(`(https://denot.app/work/${project.id})`);
    for (const entry of ENTRIES) expect(text).toContain(`(https://denot.app/work/${entry.slug})`);
    expect(text).toContain("### Who is Megan Aileen Williams?");
    expect(text).not.toContain("/merge");
    expect(llmsText({ "profile.description": "A bio, from Notion." })).toContain("> A bio, from Notion.");
  });
});

describe("the link-in-bio page", () => {
  it("features the work first and ends on hello, then the sponsor page", () => {
    expect(BIO_LINKS[0]).toMatchObject({ href: "/work", featured: true });
    expect(BIO_LINKS.at(-2)!.href).toBe("mailto:hello@denot.app");
    expect(BIO_LINKS.at(-1)!.href).toBe("/sponsor");
    expect(BIO_LINKS.filter((link) => link.featured)).toHaveLength(1);
    expect(BIO_LINKS.some((link) => link.href.includes("merge"))).toBe(false);
  });
});
