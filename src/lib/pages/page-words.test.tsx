/**
 * A Page row's body on the site (./page-words.ts): it wins over Site Copy,
 * which wins over the code; a list of words alone is the body's whole, while
 * a list whose entries link somewhere is never blanked; and the CV, About and
 * Links pages draw what it says, a CV with more jobs than the code has
 * included.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import { bioLinksWithWords, cvWithWords, cvWorkWithWords, personWithWords, profilesWithWords, type PageKey } from "@/lib/copy/profile";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { copyText, resolveCopy, type SiteCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import type { ReadBlock } from "@/lib/notion/blocks";
import { pageBodyBlocks, readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-outline";
import { CV } from "@/lib/site/cv";
import { cvJsonLd } from "@/lib/seo/jsonld";
import { BIO_LINKS } from "@/lib/site/links";
import { llmsText } from "@/lib/seo/llms";
import { drawnPicture } from "@/lib/seo/metadata";
import { pageCopy, withPageBodies } from "./page-words";
import { ART_PATH, CV_PATH, PERSON, PROFILES } from "@/lib/site/person";
import { CV_WORK } from "@/lib/site/portfolio";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer), the Follow block and the Links page's moving
// landscape are drawn and tested on their own
vi.mock("@/components/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/FollowBlock", () => ({ FollowBlock: () => null }));
vi.mock("@/components/links/BioScene", () => ({ BioScene: () => null }));
vi.mock("@/components/links/BioMotion", () => ({ BioMotion: () => null }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const h2 = (text: string) => block("heading_2", text);
const h3 = (text: string) => block("heading_3", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** Every slot as a page reads it, from these words. */
const reader = (copy: SiteCopy) => makeT(resolveCopy(copy, ["cv.", "profile.", "links."]));

/** `count` jobs, each with an organisation, its years and a line. */
const jobs = (count: number, client: Record<number, string> = {}) =>
  Array.from({ length: count }, (_, i) => [
    h3(`Job ${i + 1}`),
    p(`Organisation: Org ${i + 1}`),
    ...(client[i + 1] ? [p(`Client: ${client[i + 1]}`)] : []),
    p(`Dates: ${2000 + i} to ${2001 + i}`),
    li(`Line of job ${i + 1}.`),
  ]).flat();

describe("a Page row's body", () => {
  it("wins over the slot's Site Copy row, which wins over the code", () => {
    const t = reader(withPageBodies({ "cv.range": "From Site Copy", "cv.earlier": "Earlier, from Site Copy" }, { cv: body(h2("What I do"), p("From the body.")) }));
    expect(t("cv.range")).toBe("From the body.");
    expect(t("cv.earlier")).toBe("Earlier, from Site Copy");
    expect(t("cv.closing.body")).toBe(DEFAULT_COPY["cv.closing.body"]);
  });

  it("gives a list of words alone whole: the code's items past its last are blanked, and more are added", () => {
    const copy = withPageBodies(
      { "cv.do.12": "A Site Copy row's twelfth item" },
      {
        cv: body(h2("Profile"), p("Paragraph one."), p("And two."), h2("What I do"), li("One"), li("Two"), h2("Experience"), h3("Founder and Director"), li("One line.")),
        about: body(p("Roles: Maker, Writer"), h2("Founder, builder, designer, artist"), h3("Builder"), p("A single paragraph.")),
      },
    );
    const t = reader(copy);
    expect(cvWithWords(t).intro).toEqual(["Paragraph one.", "And two."]);
    expect(cvWithWords(t).whatIDo).toEqual(["One", "Two"]);
    expect(cvWithWords(t).experience[0].summary).toEqual(["One line."]);
    expect(personWithWords(t).roles).toEqual(["Maker", "Writer"]);
    expect(personWithWords(t).facets[1].body).toEqual(["A single paragraph."]);
    expect(copy["cv.do.12"]).toBe("");
    // longer than the code's
    const longer = withPageBodies({}, { cv: body(h2("What I do"), ...Array.from({ length: 13 }, (_, i) => li(`Item ${i + 1}`))) });
    expect(cvWithWords(reader(longer)).whatIDo).toEqual(Array.from({ length: 13 }, (_, i) => `Item ${i + 1}`));
  });

  it("never blanks a list whose entries link somewhere: the entries it leaves out keep their words, each on its own link", () => {
    const bodies = {
      cv: body(h2("Selected work"), h3("Sea-Buddies"), p("Only this one.")),
      links: body(li("Say hello: Write to me")),
      about: body(h2("Elsewhere"), li("Bluesky (@someone): Short notes"), h2("Founder, builder, designer, artist"), h3("Artist"), p("Heading: Moving pictures")),
    };
    expect(Object.values(pageCopy(bodies))).not.toContain("");
    const t = reader(withPageBodies({}, bodies));
    const works = cvWorkWithWords(t);
    expect(works.find((work) => work.ref === "sea-buddies")?.summary).toBe("Only this one.");
    expect(works.filter((work) => work.ref !== "sea-buddies")).toEqual(CV_WORK.filter((work) => work.ref !== "sea-buddies"));
    const links = bioLinksWithWords(t);
    expect(links.find((link) => link.href.startsWith("mailto:"))?.note).toBe("Write to me");
    expect(links.filter((link) => !link.href.startsWith("mailto:"))).toEqual(BIO_LINKS.filter((link) => !link.href.startsWith("mailto:")));
    expect(profilesWithWords(t).find((profile) => profile.id === "bluesky")).toMatchObject({ label: "Bluesky", handle: "@someone", note: "Short notes" });
    expect(personWithWords(t).facets[3]).toMatchObject({ role: "Artist", heading: "Moving pictures", href: ART_PATH, body: PERSON.facets[3].body });
  });

  it("gives the CV's jobs whole: fewer than the code's, or more, each with only the client the body names", () => {
    const fewer = cvWithWords(reader(withPageBodies({}, { cv: body(h2("Experience"), ...jobs(2)) })));
    expect(fewer.experience.map((job) => job.title)).toEqual(["Job 1", "Job 2"]);
    expect(fewer.experience[1]).toMatchObject({ title: "Job 2", organisation: "Org 2", from: "2001", to: "2002", summary: ["Line of job 2."] });

    const copy = withPageBodies({}, { cv: body(h2("Experience"), ...jobs(7, { 2: "A client" })) });
    const more = cvWithWords(reader(copy));
    expect(more.experience.map((job) => job.title)).toEqual(["Job 1", "Job 2", "Job 3", "Job 4", "Job 5", "Job 6", "Job 7"]);
    expect(more.experience[6]).toEqual({ title: "Job 7", organisation: "Org 7", from: "2006", to: "2007", summary: ["Line of job 7."] });
    expect(more.experience[1].client).toBe("A client");
    // the code's client for its third job never moves onto the body's third
    expect(more.experience[2]).not.toHaveProperty("client");
    // structured data and llms.txt read the same jobs
    expect(llmsText({ copy })).toContain("- Job 7, Org 7, 2006 to 2007.");
    expect(JSON.stringify(cvJsonLd(copy))).toContain('"roleName":"Job 7"');
  });

  it("is read as long by structured data and the share card as by the page", () => {
    const copy = withPageBodies({}, { about: body(p("Roles: Maker, Writer, Dancer, Painter, Teacher")), cv: body(h2("Experience"), ...jobs(7)) });
    // a plain reader over Site Copy, as structured data and the share card read the words
    const plain = (key: PageKey) => copyText(copy, key);
    expect(personWithWords(plain).roles).toEqual(["Maker", "Writer", "Dancer", "Painter", "Teacher"]);
    expect(drawnPicture(copy).alt).toContain("Maker, Writer, Dancer, Painter, Teacher");
    expect(cvWithWords(plain).experience[6].summary).toEqual(["Line of job 7."]);
  });

  it("written from today's words, changes nothing", () => {
    const t0 = makeT(DEFAULT_COPY);
    const bodies = { cv: readPageBody(pageBodyBlocks("cv", t0)), about: readPageBody(pageBodyBlocks("about", t0)), links: readPageBody(pageBodyBlocks("links", t0)) };
    const t = reader(withPageBodies({}, bodies));
    expect(cvWithWords(t)).toEqual(CV);
    expect(cvWorkWithWords(t)).toEqual(CV_WORK);
    expect(personWithWords(t)).toEqual({
      roles: PERSON.roles,
      jobTitle: PERSON.jobTitle,
      description: PERSON.description,
      tagline: PERSON.tagline,
      knowsAbout: PERSON.knowsAbout,
      facets: PERSON.facets,
      questions: PERSON.questions,
    });
    expect(profilesWithWords(t)).toEqual(PROFILES);
    expect(bioLinksWithWords(t)).toEqual(BIO_LINKS);
  });

  it("passes over a row for a page the site does not have", () => {
    expect(pageCopy({ pricing: body(p("Words for a page with no row of its own")) })).toEqual({});
  });
});

/** A page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(page: "cv" | "about" | "links", bodies: Record<string, PageBody>, copy: SiteCopy = {}) {
  content.current = { notes: [], people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = page === "cv" ? await import("@/app/cv/page") : page === "about" ? await import("@/app/about/page") : await import("@/app/links/page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the CV page", () => {
  it("draws more jobs than the code has, each with its own organisation, client and years", async () => {
    await draw("cv", { cv: body(h2("Experience"), ...jobs(6, { 2: "A client" }), h3("Earlier"), p("Before all that.")) });
    const items = [...document.querySelectorAll(".pg-cv-jobs > li")];
    expect(items.map((item) => item.querySelector("h3")?.textContent)).toEqual(["Job 1, Org 1", "Job 2, Org 2", "Job 3, Org 3", "Job 4, Org 4", "Job 5, Org 5", "Job 6, Org 6"]);
    expect(texts(".pg-cv-dates")).toEqual(["2000 to 2001", "Client: A client · 2001 to 2002", "2002 to 2003", "2003 to 2004", "2004 to 2005", "2005 to 2006"]);
    expect(texts(".pg-body", items[5])).toEqual(["Line of job 6."]);
    expect(document.body.textContent).toContain("Before all that.");
    // the code's client for its third job never moves onto the body's third
    expect(document.querySelector(".pg-cv-jobs")?.textContent).not.toContain(DEFAULT_COPY["cv.job.3.client"]);
  });

  it("draws fewer jobs than the code has; one left without a field keeps that place's, one past the code's goes without", async () => {
    await draw("cv", { cv: body(h2("Experience"), h3("Only job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3")).toEqual([`Only job, ${DEFAULT_COPY["cv.job.1.organisation"]}`]);
    expect(texts(".pg-cv-dates")).toEqual([`2020 to ${DEFAULT_COPY["cv.job.1.to"]}`]);
    await draw("cv", { cv: body(h2("Experience"), ...jobs(5), h3("Sixth job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3").at(-1)).toBe("Sixth job");
    expect(texts(".pg-cv-dates").at(-1)).toBe("2020");
  });

  it("draws the body's words in each part, under the CV's own headings, each piece of work on its own link", async () => {
    await draw(
      "cv",
      {
        cv: body(
          h2("profile"),
          p("First, introducing her."),
          p("The lede."),
          p("More."),
          h2("What I do"),
          li("Chip"),
          p("Range."),
          h2("Selected work"),
          h3("Sea-Buddies"),
          p("New summary."),
          h3("google retail training"),
          h2("Skills"),
          li("Area: Detail"),
          h2("Education"),
          h3("An award"),
          p("School: A school"),
          h2("Write to me"),
          p("Closing words."),
        ),
      },
      { "cv.ui.heading.what": "Services" },
    );
    expect(document.querySelector(".pg-lede")?.textContent).toBe("The lede.");
    expect(texts("#cv-profile ~ div .pg-body")).toEqual(["More."]);
    expect(document.querySelector("#cv-what")?.textContent).toBe("Services");
    expect(texts(".pg-chips li")).toEqual(["Chip"]);
    expect(texts("#cv-what ~ div > .pg-body")).toEqual(["Range."]);
    const sea = [...document.querySelectorAll(".pg-cv-work li")].find((item) => item.querySelector("h3")?.textContent === "Sea-Buddies")!;
    expect(sea.querySelector("a")?.getAttribute("href")).toBe("/work/sea-buddies");
    expect(sea.querySelector(".pg-body")?.textContent).toBe("New summary.");
    expect(texts(".pg-cv-work h3")).toHaveLength(CV_WORK.length);
    expect(texts(".pg-cv-skills dt")).toEqual(["Area"]);
    expect(texts(".pg-cv-skills dd")).toEqual(["Detail"]);
    expect(texts(".pg-cv-education li")).toEqual(["An awardA school"]);
    expect(document.querySelector("#cv-closing")?.textContent).toBe("Write to me");
    expect(texts(".pg-cv-closing .pg-body")).toEqual(["Closing words."]);
  });

  it("shows a single opening paragraph", async () => {
    await draw("cv", { cv: body(p("Only one paragraph.")) });
    expect(document.querySelector(".pg-lede")?.textContent).toBe("Only one paragraph.");
  });
});

describe("the About page", () => {
  it("draws the body's words, each facet on its own link whatever order the body tells them in", async () => {
    await draw("about", {
      about: body(
        p("Job title: Maker of things"),
        p("Roles: Maker, Writer"),
        p("A tagline."),
        h2("In short"),
        p("One sentence about her."),
        h2("Founder, builder, designer, artist"),
        h3("Artist"),
        p("Heading: Pictures and dance"),
        p("She draws."),
        p("Link: See the art"),
        h3("Founder"),
        p("Heading: Studios"),
        h2("Questions"),
        h3("Who?"),
        p("Her."),
        h2("Elsewhere"),
        li("GitHub (octo): Code"),
      ),
    });
    expect(document.querySelector(".pg-title-sub")?.textContent).toBe("Maker of things");
    expect(texts(".pg-title-head .pg-roles span")).toEqual(["Maker", "Writer"]);
    expect(document.querySelector(".pg-title-foot .fn-intro")?.textContent).toBe("A tagline.");
    expect(document.querySelector(".pg-bio .pg-lede")?.textContent).toBe("One sentence about her.");
    const facets = [...document.querySelectorAll(".pg-facet")];
    // the page keeps its own order; the body's words go to their own facet
    expect(facets.map((facet) => facet.querySelector(".pg-facet-role")?.textContent)).toEqual(["Founder", "Builder", "Designer", "Artist"]);
    expect(facets[3].querySelector(".pg-facet-heading")?.textContent).toBe("Pictures and dance");
    expect(texts(".pg-body", facets[3])).toEqual(["She draws."]);
    expect(facets[3].querySelector("a")?.getAttribute("href")).toBe(ART_PATH);
    expect(facets[3].querySelector("a")?.textContent).toBe("See the art");
    expect(facets[0].querySelector(".pg-facet-heading")?.textContent).toBe("Studios");
    expect(texts(".pg-body", facets[0])).toEqual(PERSON.facets[0].body);
    expect(texts(".pg-questions dt")).toEqual(["Who?"]);
    expect(texts(".pg-questions dd")).toEqual(["Her."]);
    const github = document.querySelector('#elsewhere ~ ul a[data-social="github"]');
    expect(github?.getAttribute("href")).toBe(PROFILES[0].href);
    expect(texts(".pg-list-note", github!)).toEqual(["octo · Code"]);
  });
});

describe("the Links page", () => {
  it("draws each button's words on its own address, whatever order the body tells them in", async () => {
    await draw("links", {
      links: body(li("Say hello: Write any time"), li("A new button: with nowhere to go"), li("my cv: Read it all")),
      about: body(p("Roles: Maker, Writer")),
    });
    const buttons = [...document.querySelectorAll(".bio-links a")];
    expect(buttons.map((a) => a.getAttribute("href"))).toEqual(BIO_LINKS.map((link) => link.href));
    const cv = buttons.find((a) => a.getAttribute("href") === CV_PATH)!;
    expect(cv.querySelector(".bio-link-label")?.textContent).toBe("my cv");
    expect(cv.querySelector(".bio-link-note")?.textContent).toBe("Read it all");
    expect(buttons.find((a) => a.getAttribute("href")?.startsWith("mailto:"))?.querySelector(".bio-link-note")?.textContent).toBe("Write any time");
    expect(document.body.textContent).not.toContain("A new button");
    // the rest as the code has them
    expect(texts(".bio-link-label")).toEqual(BIO_LINKS.map((link) => (link.href === CV_PATH ? "my cv" : link.label)));
    // and the roles under her name are the About row's
    expect(document.querySelector(".bio-roles")?.textContent).toBe("Maker · Writer");
  });
});
