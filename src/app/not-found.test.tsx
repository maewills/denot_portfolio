// @vitest-environment node
/**
 * The 404 page (not-found.tsx): the site's words, Notion's where it has them,
 * a way on to Field Notes, and kept out of search.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const content = vi.hoisted(() => ({ copy: {} as Record<string, string> }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ copy: content.copy }) }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import NotFound, { generateMetadata } from "./not-found";

describe("the 404 page", () => {
  it("says there is no page here, and leads on to Field Notes", async () => {
    content.copy = {};
    const html = renderToStaticMarkup(await NotFound());
    expect(html).toMatch(new RegExp(`<h1[^>]*>${DEFAULT_COPY["notfound.title"]}</h1>`));
    expect(html).toContain(DEFAULT_COPY["notfound.body"]);
    const onward = [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].find((m) => m[1].includes('data-track-location="not_found"'));
    expect(onward?.[1]).toContain('href="/field-notes"');
    expect(onward?.[2]).toBe(DEFAULT_COPY["notfound.notes"]);
  });

  it("speaks in Notion's words where it has them", async () => {
    content.copy = { "notfound.title": "Lost in the leaves", "notfound.notes": "Try the notes" };
    const html = renderToStaticMarkup(await NotFound());
    expect(html).toMatch(/<h1[^>]*>Lost in the leaves<\/h1>/);
    expect(html).toContain("Try the notes");
    expect(html).not.toContain(DEFAULT_COPY["notfound.title"]);
  });

  it("is titled in its own words and kept out of search", async () => {
    content.copy = {};
    expect(await generateMetadata()).toEqual({ title: DEFAULT_COPY["meta.notfound.title"], robots: { index: false } });
    content.copy = { "meta.notfound.title": "Nothing here" };
    expect((await generateMetadata()).title).toBe("Nothing here");
  });
});
