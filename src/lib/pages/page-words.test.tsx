/**
 * A Page row's body on the site (./page-words.ts): it wins over Site Copy,
 * which wins over the code; a list of words alone is the body's whole, while
 * a list whose entries link somewhere is never blanked; and a CV may have
 * more jobs than the code has. The pages that draw it are tested beside them
 * (src/app/cv, about and links, page.test.tsx).
 */
import { describe, expect, it } from "vitest";

import { cvWithWords, cvWorkWithWords } from "@/lib/copy/cv";
import { type PageKey } from "@/lib/copy/entry-words";
import { bioLinksWithWords } from "@/lib/copy/links";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { copyText, resolveCopy, type SiteCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import type { ReadBlock } from "@/lib/notion/blocks";
import { pageBodyBlocks, readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { CV } from "@/lib/site/cv";
import { cvJsonLd } from "@/lib/seo/jsonld";
import { BIO_LINKS } from "@/lib/site/links";
import { llmsText } from "@/lib/seo/llms";
import { drawnPicture } from "@/lib/seo/metadata";
import { withPageBodies } from "./page-words";
import { ART_PATH, PERSON, PROFILES } from "@/lib/site/person";
import { CV_WORK } from "@/lib/site/portfolio";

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
    expect(Object.values(withPageBodies({}, bodies))).not.toContain("");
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
    expect(withPageBodies({}, { pricing: body(p("Words for a page with no row of its own")) })).toEqual({});
  });
});
