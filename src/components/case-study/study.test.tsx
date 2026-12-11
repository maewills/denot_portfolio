// @vitest-environment node
/**
 * A case study loaded for its page and its panel alike (study.tsx), and the
 * pieces a Selected Work's study and another work's both draw (StudyParts.tsx).
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, className, replace, scroll }: { href: string; children: ReactNode; className?: string; replace?: boolean; scroll?: boolean }) => (
    <a href={href} className={className} data-link="" data-replace={replace ? "" : undefined} data-scroll={scroll === false ? "false" : undefined}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/analytics", () => ({ EVENTS: { caseStudyOpened: "case_study_opened" }, track: () => {} }));
const content = vi.hoisted(() => ({
  current: { notes: [], people: [], copy: {} as Record<string, string>, pictures: {}, links: {}, workOrder: {} as Record<string, number>, workPictures: {}, filed: {}, artPictures: {} },
}));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

import { projects } from "@/lib/site/projects";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS, STUDY_SLOTS } from "@/lib/copy/surfaces";
import { entriesWithWords } from "@/lib/copy/portfolio";
import { entryMetadata, workMetadata } from "@/lib/seo/metadata";
import { makeT } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { ENTRIES } from "@/lib/site/portfolio";
import { NextStudy, SlipRow, StudyCard, StudyShots, VisitLink, visitProps, visitWords } from "./StudyParts";
import { loadStudy } from "./study";

const t = makeT(resolveCopy({}, STUDY_SLOTS));
const site = { url: "https://example.com/", label: "example.com" };

describe("loadStudy", () => {
  it("has no study for an id that is no piece of work", async () => {
    expect(await loadStudy("not-a-piece-of-work")).toBeUndefined();
  });

  it("loads a Selected Work's study: its name, the book it is listed in, and the study for either surface", async () => {
    const project = projects[0];
    const study = (await loadStudy(project.id))!;
    expect(study.name).toBe(DEFAULT_COPY[`book.project.${project.id}.name` as keyof typeof DEFAULT_COPY]);
    expect(study.listedAt).toBe("/#work");
    expect(study.t("study.all")).toBe(DEFAULT_COPY["study.all"]);
    expect(study.t("study.back")).toBe(DEFAULT_COPY["study.back"]);
    // a page's title is the page's heading; a panel's sits under the page it is over, and names its dialog
    expect(renderToStaticMarkup(study.content("page"))).toMatch(new RegExp(`<h1[^>]*>${study.name}</h1>`));
    expect(renderToStaticMarkup(study.content("panel", "the-title"))).toMatch(new RegExp(`<h2 id="the-title"[^>]*>${study.name}</h2>`));
  });

  it("loads another piece of work's study, listed at its place on the Work page", async () => {
    const entry = ENTRIES[0];
    const study = (await loadStudy(entry.slug))!;
    expect(study.name).toBe(DEFAULT_COPY[`portfolio.entry.${entry.slug}.name` as keyof typeof DEFAULT_COPY]);
    expect(study.listedAt).toBe(`/work#${entry.slug}`);
    const page = renderToStaticMarkup(study.content("page"));
    expect(page).toContain(`data-entry="${entry.slug}"`);
    expect(page).toMatch(new RegExp(`<h1[^>]*>${study.name}</h1>`));
  });

  it("gives each study its page's metadata, from the same words: a Selected Work's, and another piece of work's", async () => {
    const project = projects[0];
    const work = (await loadStudy(project.id))!;
    expect(work.metadata).toEqual(workMetadata(content.current, project, `/work/${project.id}`));
    expect(String(work.metadata.title)).toContain(work.name);

    const entry = ENTRIES[0];
    const other = (await loadStudy(entry.slug))!;
    expect(other.metadata).toEqual(entryMetadata(content.current, entriesWithWords(makeT(resolveCopy({}, ENTRY_STUDY_SLOTS)))[0], `/work/${entry.slug}`));
  });

  it("names a client's work by its kind only, and asks search engines to leave it out", async () => {
    const entry = ENTRIES.find((e) => e.clientWork)!;
    const study = (await loadStudy(entry.slug))!;
    expect(String(study.metadata.title)).not.toContain(study.name);
    expect(study.metadata.robots).toMatchObject({ index: false, follow: true });
  });

  it("says in structured data which work its page is about, and that it is hers, with the trail from the Work page", async () => {
    const starboard = (await loadStudy("starboard"))!;
    const [work, trail] = starboard.jsonLd as [Record<string, unknown>, { itemListElement: { name: string; item: string }[] }];
    expect(work).toMatchObject({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": "https://denot.app/work/starboard#work",
      name: DEFAULT_COPY["book.project.starboard.name"],
      description: DEFAULT_COPY["book.project.starboard.hook"],
      url: "https://denot.app/work/starboard",
      mainEntityOfPage: "https://denot.app/work/starboard",
      creator: { "@id": "https://denot.app/#megan-williams" },
      author: { "@id": "https://denot.app/#megan-williams" },
      genre: DEFAULT_COPY["book.project.starboard.tagline"],
      dateCreated: "2026",
      // the work's own site names it as nothing else does
      sameAs: [projects.find((p) => p.id === "starboard")!.site!.url],
    });
    // its pictures, as the study frames them, at their full addresses
    expect((work.image as string[]).every((url) => url.startsWith("https://denot.app/"))).toBe(true);
    expect(trail.itemListElement.map((step) => [step.name, step.item])).toEqual([
      [DEFAULT_COPY["meta.site.name"], "https://denot.app/"],
      [DEFAULT_COPY["jsonld.crumb.work"], "https://denot.app/work"],
      [DEFAULT_COPY["book.project.starboard.name"], "https://denot.app/work/starboard"],
    ]);

    // another piece of work's, from its line and its kind
    const oracle = ENTRIES.find((entry) => entry.slug === "oracle-cards")!;
    const [entryWork] = (await loadStudy(oracle.slug))!.jsonLd as [Record<string, unknown>];
    expect(entryWork).toMatchObject({
      "@type": "CreativeWork",
      name: DEFAULT_COPY["portfolio.entry.oracle-cards.name"],
      description: DEFAULT_COPY["portfolio.entry.oracle-cards.tagline"],
      genre: DEFAULT_COPY["portfolio.entry.oracle-cards.kind"],
      creator: { "@id": "https://denot.app/#megan-williams" },
    });
    // a piece of work with no year on its card claims none
    expect(entryWork).not.toHaveProperty("dateCreated");
  });

  it("gives client work no structured data: its page is kept out of search, and its client named on the page alone", async () => {
    for (const entry of ENTRIES.filter((e) => e.clientWork)) expect((await loadStudy(entry.slug))!.jsonLd, entry.slug).toBeUndefined();
  });

  it("follows Notion's words in its structured data, as on the page", async () => {
    content.current = { ...content.current, copy: { "book.project.starboard.name": "Starboard, from Notion", "book.project.starboard.hook": "A hook from Notion." } };
    try {
      const [work] = (await loadStudy("starboard"))!.jsonLd as [Record<string, unknown>];
      expect(work).toMatchObject({ name: "Starboard, from Notion", description: "A hook from Notion." });
    } finally {
      content.current = { ...content.current, copy: {} };
    }
  });

  it("reads Notion's words and Notion's order", async () => {
    const [first, second] = studyOrder({}).map((study) => study.id);
    content.current = { ...content.current, copy: { [`book.project.${first}.name`]: "Renamed in Notion" }, workOrder: { [second]: 1, [first]: 2 } };
    try {
      const study = (await loadStudy(second))!;
      expect((await loadStudy(first))!.name).toBe("Renamed in Notion");
      // with the two swapped (both in the same chapter), the second is followed by the first
      expect(renderToStaticMarkup(study.content("page"))).toContain("Next study: Renamed in Notion<");
    } finally {
      content.current = { ...content.current, copy: {}, workOrder: {} };
    }
  });
});

describe("a study's shared pieces", () => {
  it("links out to the work's site in a new tab, named for a screen reader", () => {
    expect(visitProps(t, undefined)).toBeUndefined();
    const visit = visitProps(t, site)!;
    expect(visit).toMatchObject({ href: "https://example.com/", target: "_blank", rel: "noopener noreferrer" });
    expect(visit["aria-label"]).toContain("example.com");
    const link = renderToStaticMarkup(<VisitLink t={t} site={site} visit={visit} />);
    expect(link).toMatch(/^<a class="[^"]*" href="https:\/\/example\.com\/" target="_blank"[^>]*><span>Visit <span class="[^"]*">example<\/span><wbr\/><span class="[^"]*">\.com\u00a0↗<\/span><\/span><\/a>$/);
    expect(renderToStaticMarkup(<VisitLink t={t} site={undefined} visit={undefined} />)).toBe("");
  });

  describe("the visit button's words", () => {
    /** The words as drawn: each unbreakable piece in [brackets], a place an address may break as |. */
    const drawn = (words: string) =>
      renderToStaticMarkup(<>{visitWords(words)}</>)
        .replace(/<wbr\/>/g, "|")
        .replace(/<span class="[^"]*">([^<]*)<\/span>/g, "[$1]")
        .replace(/ /g, "_");

    it("breaks a long address only before its dots, never at its hyphen, the arrow held to the end", () => {
      expect(drawn("Visit sea-buddies.deadgoodclub.com")).toBe("Visit [sea-buddies]|[.deadgoodclub]|[.com_↗]");
      expect(drawn("Visit oracle.starboardmanifest.com")).toBe("Visit [oracle]|[.starboardmanifest]|[.com_↗]");
    });

    it("leaves words that are no address as they are, only the last one held to the arrow", () => {
      expect(drawn("Visit the repo on GitHub")).toBe("Visit the repo on [GitHub_↗]");
    });

    it("keeps the words of the slot as written, an address in the middle of them and a path too", () => {
      expect(drawn("See github.com/maewills/repo-them-cms now")).toBe("See [github]|[.com]|[/maewills]|[/repo-them-cms] [now_↗]");
      expect(drawn("Go to https://x.example.org")).toBe("Go to [https://x]|[.example]|[.org_↗]");
      expect(drawn("Visit site.com.")).toBe("Visit [site]|[.com._↗]");
      const text = renderToStaticMarkup(<>{visitWords("Visit sea-buddies.deadgoodclub.com")}</>).replace(/<[^>]+>/g, "");
      expect(text).toBe("Visit sea-buddies.deadgoodclub.com ↗");
    });

    it("draws the arrow alone for empty words", () => {
      expect(drawn("")).toBe("↗");
    });
  });

  it("frames the work on a computer and a phone, as a link where it has a site", () => {
    const linked = renderToStaticMarkup(<StudyShots shots={undefined} soon="Coming soon" visit={visitProps(t, site)} />);
    const plain = renderToStaticMarkup(<StudyShots shots={undefined} soon="Coming soon" visit={undefined} />);
    expect(linked).toMatch(/^<a class="[^"]*" href="https:\/\/example\.com\/"/);
    expect(plain).toMatch(/^<div class="[^"]*"><div/);
    for (const html of [linked, plain]) {
      expect(html.match(/data-device="(\w+)"/g)).toEqual(['data-device="desktop"', 'data-device="phone"']);
      expect(html.split("Coming soon").length - 1).toBe(2);
    }
  });

  it("sets the facts on a library card: the slip's rows in its pocket, the name on its front for the eye only", () => {
    const card = renderToStaticMarkup(
      <StudyCard name="Oracle">
        <SlipRow term="Kind">An app</SlipRow>
        <SlipRow term="Year">2025</SlipRow>
      </StudyCard>,
    );
    expect(card).toMatch(
      /^<div class="pocket [^"]*"><dl class="slip [^"]*"><div class="slip-row"><dt>Kind<\/dt><dd>An app<\/dd><\/div><div class="slip-row"><dt>Year<\/dt><dd>2025<\/dd><\/div><\/dl><div class="pocket-front" aria-hidden="true"><div class="pocket-label"><p>Oracle<\/p><\/div><\/div><\/div>$/,
    );
  });

  it("goes on to the next study in the panel's place, or by a full load from a page", () => {
    const panel = renderToStaticMarkup(<NextStudy href="/work/next" surface="panel">Next</NextStudy>);
    const page = renderToStaticMarkup(<NextStudy href="/work/next" surface="page">Next</NextStudy>);
    // Link, replacing the open study and keeping the page where it is scrolled to;
    // the words in a span of their own, which wears the pencil line on every line they take
    expect(panel).toMatch(/^<a href="\/work\/next" class="[^"]*" data-link="" data-replace="" data-scroll="false"><span class="pencil-underline">Next<\/span><\/a>$/);
    // a plain anchor, so the next study is its own page and not a panel over this one
    expect(page).toMatch(/^<a class="[^"]*" href="\/work\/next"><span class="pencil-underline">Next<\/span><\/a>$/);
  });
});
