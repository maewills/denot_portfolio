// @vitest-environment node
/**
 * A Field Note's drawn share card: 1200 by 630, Field Notes and the site in
 * capitals, the note's title, who wrote it, its date and the site's address,
 * for live notes only.
 */
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { FieldNote, Person } from "@/lib/notion/rows";

const drawn = vi.hoisted(() => ({ element: undefined as unknown, options: undefined as unknown }));
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(element: unknown, options: unknown) {
      super("png");
      drawn.element = element;
      drawn.options = options;
    }
  },
}));
const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

import { headlineSizeFor } from "@/components/ShareCard";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { GET, dynamicParams, generateStaticParams, revalidate } from "./route";

const note = (slug: string, over: Partial<FieldNote> = {}): FieldNote => ({
  id: `id-${slug}`,
  title: `Title of ${slug}`,
  slug,
  description: "",
  date: "2026-03-14",
  created: "2026-01-01T00:00:00.000Z",
  lastEdited: "2026-01-01T00:00:00.000Z",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});

function given(notes: FieldNote[], over: Partial<SiteContent> = {}) {
  content.current = { notes, people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, filed: {}, workPictures: {}, artPictures: {}, artOff: [], ...over };
}

const ask = (slug: string) => GET(new Request(`https://denot.app/field-notes/${slug}/share-card`), { params: Promise.resolve({ slug }) });

async function card(slug: string) {
  drawn.element = undefined;
  const response = await ask(slug);
  const html = drawn.element ? renderToStaticMarkup(drawn.element as ReactElement) : "";
  return { response, html, text: html.replace(/<[^>]+>/g, "\n").split("\n").map((s) => s.trim()).filter(Boolean) };
}

describe("GET /field-notes/<slug>/share-card", () => {
  it("draws a 1200 by 630 card for each live note, again within the minute, and one for a note published after the build", async () => {
    given([note("live"), note("later", { date: "2999-01-01" })]);
    expect(await generateStaticParams()).toEqual([{ slug: "live" }]);
    const { response } = await card("live");
    expect(response.status).toBe(200);
    expect(drawn.options).toEqual({ width: 1200, height: 630 });
    expect(revalidate).toBe(60);
    expect(dynamicParams).toBe(true);
  });

  it("names Field Notes and the site in capitals, the note, its author, its date and the site's address", async () => {
    given([note("on-leaves", { title: "On leaves" })]);
    const { text } = await card("on-leaves");
    expect(text).toEqual([
      `${DEFAULT_COPY["field-notes.name"]} · ${DEFAULT_COPY["meta.site.name"]}`.toUpperCase(),
      "On leaves",
      DEFAULT_COPY["field-notes.note.author"],
      "14 March 2026",
      DEFAULT_COPY["links.ui.home"],
    ]);
  });

  it("credits a guest by the name their Person row gives", async () => {
    const guest: Person = { name: "Ada Lovelace", role: "", bio: "" };
    given([note("guest", { author: "ada lovelace" })], { people: [guest] });
    const { text } = await card("guest");
    expect(text[2]).toBe("Ada Lovelace");
    given([note("stranger", { author: "Someone Else" })]);
    expect((await card("stranger")).text[2]).toBe("Someone Else");
  });

  it("sets a long title smaller, so it still fits", async () => {
    const long = "Reclaiming Attention: Mobile Free Mondays as a Public Digital-Wellbeing Intervention";
    given([note("long", { title: long })]);
    const { html } = await card("long");
    expect(html).toContain(`font-size:${headlineSizeFor(long)}px`);
    expect(headlineSizeFor(long)).toBeLessThan(headlineSizeFor("On leaves"));
  });

  it("answers 404 for a note not yet published, or none at all, so no title is out before its note", async () => {
    given([note("later", { date: "2999-01-01" })]);
    expect((await card("later")).response.status).toBe(404);
    expect((await card("nothing")).response.status).toBe(404);
    expect(drawn.element).toBeUndefined();
  });

  it("uses Notion's words for each slot it has", async () => {
    given([note("n")], { copy: { "field-notes.name": "Notebook", "meta.site.name": "Studio", "links.ui.home": "studio.example" } });
    const { text } = await card("n");
    expect(text[0]).toBe("NOTEBOOK · STUDIO");
    expect(text.at(-1)).toBe("studio.example");
  });
});
