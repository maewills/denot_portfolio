// @vitest-environment node
/**
 * The style sample: a note that is not in Notion, drawn as a real note is,
 * kept away from search engines.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("@/components/field-notes/FieldNotesFrame", () => ({
  FieldNotesFrame: ({ children, date }: { children: ReactNode; date?: string }) => <div data-frame-date={date}>{children}</div>,
}));
// React cannot render an async component to static markup: the code block is drawn by its synchronous half
vi.mock("@/components/field-notes/blocks/CodeBlock", async () => {
  const actual = await vi.importActual<typeof import("@/components/field-notes/blocks/CodeBlock")>("@/components/field-notes/blocks/CodeBlock");
  return { ...actual, CodeBlock: (props: Parameters<typeof actual.CodeFigure>[0]) => actual.CodeFigure({ ...props, html: null }) };
});

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { SAMPLE } from "@/lib/field-notes/style-sample";
import StyleSamplePage, { metadata } from "./page";

async function draw(copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workWords: {}, workPictures: {}, artPictures: {}, artOff: [] };
  return renderToStaticMarkup(await StyleSamplePage());
}

describe("the style sample", () => {
  it("is kept out of search engines entirely", () => {
    expect(metadata).toEqual({ robots: { index: false, follow: false } });
  });

  it("heads the sample with its title, category, standfirst and date, the frame dated dd·mm·yy", async () => {
    const html = await draw();
    expect(html).toMatch(new RegExp(`<h1[^>]*>${SAMPLE.title}</h1>`));
    expect(html).toContain(`>${SAMPLE.category}</p>`);
    expect(html).toContain(`>${SAMPLE.description}</p>`);
    expect(html).toContain('<time dateTime="2026-11-30');
    expect(html).toContain(">30 November 2026</time>");
    expect(html).toContain('data-frame-date="30·11·26"');
  });

  it("shows its tags as plain labels, not links to tag pages", async () => {
    const html = await draw();
    for (const tag of SAMPLE.tags) expect(html).toMatch(new RegExp(`<span class="fn-tag [^"]*">${tag.name}</span>`));
    expect(html).not.toContain("/field-notes/tag/");
  });

  it("draws the body through the note renderer, with a reading time from its words", async () => {
    const html = await draw();
    expect(html).toMatch(/<span>\d+ min read<\/span>/);
    expect(html).not.toContain("<span>0 min read</span>");
    expect(html).toContain("<pre");
  });

  it("uses Notion's words for the page's own slots", async () => {
    const html = await draw({ "field-notes.back": "Back to the notes" });
    expect(html).toContain("← Back to the notes");
    expect(html).not.toContain(`← ${DEFAULT_COPY["field-notes.back"]}`);
  });
});
