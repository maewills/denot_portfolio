/**
 * A case study at its own address: every piece of work's id built ahead of
 * time, the study drawn under a bar that leads back to where the work is
 * listed, its metadata the study's own, and a 404 for any other id.
 */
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

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { projects } from "@/lib/site/projects";
import { ENTRIES } from "@/lib/site/portfolio";
import WorkPage, { generateMetadata, generateStaticParams } from "./page";

function given(copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workWords: {}, workPictures: {}, artPictures: {}, artOff: [] };
}

const props = (id: string) => ({ params: Promise.resolve({ id }) });

async function draw(id: string) {
  document.body.innerHTML = renderToStaticMarkup(await WorkPage(props(id)));
}

describe("generateStaticParams", () => {
  it("builds every Selected Work's study and every other piece of work's, once each", () => {
    const ids = generateStaticParams().map((p) => p.id);
    expect(ids).toEqual([...projects.map((p) => p.id), ...ENTRIES.map((e) => e.slug)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("a case study's page", () => {
  it("draws a Selected Work's study, its bar leading back to the book", async () => {
    given();
    const project = projects[0];
    await draw(project.id);
    const back = document.querySelector("main a") as HTMLAnchorElement;
    expect(back.getAttribute("href")).toBe("/#work");
    expect(back.textContent).toContain(DEFAULT_COPY["study.all"]);
    const name = DEFAULT_COPY[`book.project.${project.id}.name` as keyof typeof DEFAULT_COPY];
    expect(document.querySelector("h1")?.textContent).toBe(name);
    expect(document.querySelector('[aria-hidden="true"]:not(a span)')?.textContent).toBe(name);
  });

  it("leads another piece of work's study back to its place on the Work page", async () => {
    given();
    const entry = ENTRIES[0];
    await draw(entry.slug);
    expect(document.querySelector("main a")?.getAttribute("href")).toBe(`/work#${entry.slug}`);
    expect(document.querySelector(`[data-entry="${entry.slug}"]`)).not.toBeNull();
  });

  it("names the work, and its way back, in Notion's words when it has them", async () => {
    const project = projects[0];
    given({ [`book.project.${project.id}.name`]: "Her Name For It", "study.all": "Every piece" });
    await draw(project.id);
    expect(document.querySelector("h1")?.textContent).toBe("Her Name For It");
    expect(document.querySelector("main a")?.textContent).toContain("Every piece");
  });

  it("is a 404 for an id that is no piece of work", async () => {
    given();
    await expect(WorkPage(props("not-a-piece-of-work"))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("generateMetadata", () => {
  it("gives a study its own title, and an unknown id nothing", async () => {
    given();
    const project = projects[0];
    const meta = await generateMetadata(props(project.id));
    expect(String(meta.title)).toContain(DEFAULT_COPY[`book.project.${project.id}.name` as keyof typeof DEFAULT_COPY]);
    expect(meta.alternates?.canonical).toBe(`/work/${project.id}`);
    expect(await generateMetadata(props("not-a-piece-of-work"))).toEqual({});
  });
});
