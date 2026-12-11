/**
 * The CV page as a Page row's body has it (src/lib/pages/page-words.ts): more
 * jobs than the code has, each with its own organisation, client and years.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import type { SiteCopy } from "@/lib/copy/slots";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { withPageBodies } from "@/lib/pages/page-words";
import { CV_WORK } from "@/lib/site/portfolio";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) is drawn and tested on its own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const h2 = (text: string) => block("heading_2", text);
const h3 = (text: string) => block("heading_3", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** `count` jobs, each with an organisation, its years and a line. */
const jobs = (count: number, client: Record<number, string> = {}) =>
  Array.from({ length: count }, (_, i) => [
    h3(`Job ${i + 1}`),
    p(`Organisation: Org ${i + 1}`),
    ...(client[i + 1] ? [p(`Client: ${client[i + 1]}`)] : []),
    p(`Dates: ${2000 + i} to ${2001 + i}`),
    li(`Line of job ${i + 1}.`),
  ]).flat();

/** The page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(bodies: Record<string, PageBody>, copy: SiteCopy = {}) {
  content.current = { notes: [], people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the CV page", () => {
  it("links her LinkedIn and her GitHub, each once: its mark and handle on screen, its address for paper", async () => {
    await draw({});
    const contact = document.querySelector(".pg-cv-contact")!;
    const links = [...contact.querySelectorAll<HTMLAnchorElement>("a[data-social]")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://www.linkedin.com/in/maewills/", "https://github.com/maewills"]);
    expect(links.map((a) => a.dataset.social)).toEqual(["linkedin", "github"]);
    expect(texts(".pg-cv-handle", contact)).toEqual([DEFAULT_COPY["profile.social.linkedin.handle"], DEFAULT_COPY["profile.social.github.handle"]]);
    expect(texts(".pg-cv-address", contact)).toEqual(["linkedin.com/in/maewills", "github.com/maewills"]);
    expect(links.map((a) => a.querySelector("svg")?.getAttribute("data-icon"))).toEqual(["linkedin", "github"]);
    // named for a screen reader by the place and the whole address, the handle shown within it
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual(["LinkedIn: linkedin.com/in/maewills", "GitHub: github.com/maewills"]);
    for (const a of links) expect(a.getAttribute("rel")).toBe("me noopener");
  });

  it("names each profile with her words for it in Notion", async () => {
    await draw({}, { "profile.social.linkedin.label": "LinkedIn profile", "profile.social.linkedin.handle": "Megan on LinkedIn" });
    const linkedin = document.querySelector<HTMLAnchorElement>('.pg-cv-contact a[data-social="linkedin"]')!;
    expect(linkedin.querySelector(".pg-cv-handle")?.textContent).toBe("Megan on LinkedIn");
    expect(linkedin.getAttribute("aria-label")).toBe("LinkedIn profile: linkedin.com/in/maewills");
  });

  it("draws more jobs than the code has, each with its own organisation, client and years", async () => {
    await draw({ cv: body(h2("Experience"), ...jobs(6, { 2: "A client" }), h3("Earlier"), p("Before all that.")) });
    const items = [...document.querySelectorAll(".pg-cv-jobs > li")];
    expect(items.map((item) => item.querySelector("h3")?.textContent)).toEqual(["Job 1, Org 1", "Job 2, Org 2", "Job 3, Org 3", "Job 4, Org 4", "Job 5, Org 5", "Job 6, Org 6"]);
    expect(texts(".pg-cv-dates")).toEqual(["2000 to 2001", "Client: A client · 2001 to 2002", "2002 to 2003", "2003 to 2004", "2004 to 2005", "2005 to 2006"]);
    expect(texts(".pg-body", items[5])).toEqual(["Line of job 6."]);
    expect(document.body.textContent).toContain("Before all that.");
    // the code's client for its third job never moves onto the body's third
    expect(document.querySelector(".pg-cv-jobs")?.textContent).not.toContain(DEFAULT_COPY["cv.job.3.client"]);
  });

  it("draws fewer jobs than the code has; one left without a field keeps that place's, one past the code's goes without", async () => {
    await draw({ cv: body(h2("Experience"), h3("Only job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3")).toEqual([`Only job, ${DEFAULT_COPY["cv.job.1.organisation"]}`]);
    expect(texts(".pg-cv-dates")).toEqual([`2020 to ${DEFAULT_COPY["cv.job.1.to"]}`]);
    await draw({ cv: body(h2("Experience"), ...jobs(5), h3("Sixth job"), p("Dates: 2020")) });
    expect(texts(".pg-cv-jobs > li h3").at(-1)).toBe("Sixth job");
    expect(texts(".pg-cv-dates").at(-1)).toBe("2020");
  });

  it("draws the body's words in each part, under the CV's own headings, each piece of work on its own link", async () => {
    await draw(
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
    await draw({ cv: body(p("Only one paragraph.")) });
    expect(document.querySelector(".pg-lede")?.textContent).toBe("Only one paragraph.");
  });
});
